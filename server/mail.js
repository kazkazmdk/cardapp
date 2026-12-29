import { createHmac, randomInt, randomBytes } from "node:crypto";
import { z } from "zod";

export const mailEnabled = Boolean(
  process.env.RESEND_API_KEY && process.env.MAIL_FROM,
);
export async function deliver({ email, code, purpose }) {
  const action = {
    register: "créer votre compte",
    login: "confirmer votre adresse",
    reset: "réinitialiser votre mot de passe",
  }[purpose];
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: [email],
      subject: "CardApp • Confirmation de votre adresse",
      text: `Votre code pour ${action} est ${code}. Il expire dans 10 minutes. Ne le partagez avec personne. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.`,
    }),
  });
  if (!r.ok) throw Error("Échec du service de messagerie");
}

export function mailChallenges(
  app,
  { get, run, authLimit, fail },
  send = mailEnabled ? deliver : null,
) {
  // Codes die on restart. A database copy alone cannot be used to recover them.
  const key = randomBytes(32);
  const sign = (email, purpose, code) =>
    createHmac("sha256", key)
      .update(JSON.stringify([email, purpose, code]))
      .digest("hex");
  const ttl = 600000;
  app.get("/api/auth-options", (req, res) =>
    res.json({ verification: !!send }),
  );
  app.post("/api/email-code", authLimit, async (req, res) => {
    if (!send) fail(503, "Vérification indisponible.");
    const { email, purpose } = z
      .object({
        email: z.email().max(254).toLowerCase(),
        purpose: z.enum(["register", "login", "reset"]),
      })
      .parse(req.body);
    const now = Date.now();
    run("DELETE FROM mail_codes WHERE expires<=?", now);
    if (
      get(
        "SELECT 1 FROM mail_codes WHERE email=? AND expires>?",
        email,
        now + ttl - 60000,
      )
    )
      fail(429, "Patientez une minute avant de demander un autre code.");
    const code = String(randomInt(100000000)).padStart(8, "0");
    const hash = sign(email, purpose, code);
    run(
      "INSERT OR REPLACE INTO mail_codes VALUES(?,?,?,?,5)",
      email,
      purpose,
      hash,
      now + ttl,
    );
    try {
      await send({ email, purpose, code });
    } catch {
      run("DELETE FROM mail_codes WHERE hash=?", hash);
      fail(503, "Envoi impossible. Réessayez dans quelques instants.");
    }
    res.json({ ok: true });
  });
  function verify(email, purpose, code) {
    if (!send || !code)
      fail(403, "Confirmez votre adresse avec le code envoyé par e-mail.");
    const accepted = run(
      "DELETE FROM mail_codes WHERE email=? AND purpose=? AND hash=? AND expires>? AND remaining>0",
      email,
      purpose,
      sign(email, purpose, code),
      Date.now(),
    );
    if (!accepted.changes) {
      run(
        "UPDATE mail_codes SET remaining=remaining-1 WHERE email=? AND purpose=? AND remaining>0",
        email,
        purpose,
      );
      fail(401, "Code incorrect ou expiré.");
    }
  }
  return { enabled: !!send, verify };
}
