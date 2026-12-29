import { mailChallenges } from "./mail.js";
import { secureOrigin } from "./config.js";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { z } from "zod";
import { id, day, atomic, seed } from "./database.js";

const hash = promisify(scrypt);
const digest = (value) => createHash("sha256").update(value).digest("hex");
const secret = () =>
  randomBytes(16).toString("hex").toUpperCase().match(/.{4}/g).join("-");
const recoveryHash = (value) =>
  digest(value.replace(/[\s-]/g, "").toUpperCase());
const passwordSchema = z.string().min(10).max(128);
const auth = z.object({
  email: z.email().max(254).toLowerCase(),
  password: passwordSchema,
  mailCode: z.string().max(8).optional(),
});
const credential = z.object({ password: passwordSchema });
const businessField = z.string().trim().min(1).max(56);
const cookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: secureOrigin,
};

// Versioned encoding permits accounts created before the cost increase to log in.
const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
async function encode(value) {
  const salt = randomBytes(16).toString("hex");
  const key = await hash(value, salt, 64, cost);
  return "v2:" + salt + ":" + key.toString("hex");
}

async function matches(value, stored) {
  const v2 = stored?.startsWith("v2:");
  const [salt, expected] = stored
    ? stored.split(":").slice(-2)
    : ["unknown", "00".repeat(64)];
  const key = await hash(value, salt, 64, !stored || v2 ? cost : {});
  return timingSafeEqual(key, Buffer.from(expected, "hex")) && Boolean(stored);
}

export function accounts(
  app,
  { db, get, run, fail, authLimit, payments, send },
) {
  const mail = mailChallenges(app, { get, run, authLimit, fail }, send);
  if (mail.enabled)
    run(
      "DELETE FROM sessions WHERE shop IN (SELECT id FROM shops WHERE demo=0 AND verified=0)",
    );
  function signedIn(req) {
    return get(
      "SELECT shops.*,sessions.employee FROM sessions JOIN shops ON shops.id=sessions.shop WHERE token=? AND expires>? AND (demo=0 OR created>?)",
      req.token,
      Date.now(),
      Date.now() - day,
    );
  }

  app.use("/api", (req, res, next) => {
    // Expired demos must disappear even if the only traffic is customer links.
    run("DELETE FROM shops WHERE demo=1 AND created<=?", Date.now() - day);
    req.token = digest(
      req.headers.cookie?.match(
        /(?:^|; *)cardapp=([a-f0-9]{64})(?:;|$)/,
      )?.[1] || "",
    );
    req.shop = signedIn(req);
    next();
  });

  // Issue inside the same transaction that changes the credentials.
  function issue(req, shop, demo = false, employee = null) {
    const token = randomBytes(32).toString("hex");
    const maxAge = employee ? day / 3 : demo ? day : 30 * day;
    run(
      "DELETE FROM sessions WHERE token=? OR expires<=?",
      req.token,
      Date.now(),
    );
    run(
      "INSERT INTO sessions(token,shop,expires,employee) VALUES (?,?,?,?)",
      digest(token),
      shop,
      Date.now() + maxAge,
      employee,
    );
    return { token, maxAge };
  }
  function respond(res, { token, maxAge }, recoveryCode) {
    res
      .cookie("cardapp", token, { ...cookie, maxAge })
      .json({ ok: true, recoveryCode });
  }

  app.get("/api/session", (req, res) => {
    res.json({
      authenticated: Boolean(req.shop),
      demo: Boolean(req.shop?.demo),
    });
  });

  app.post(
    "/api/demo",
    (req, res, next) =>
      req.shop ? res.json({ ok: true }) : authLimit(req, res, next),
    (req, res) => {
      const shop = id();
      const session = atomic(db, () => {
        run(
          "INSERT INTO shops(id,name,owner,demo,created) VALUES(?,?,?,1,?)",
          shop,
          "Maison Moka",
          "Camille Martin",
          Date.now(),
        );
        seed(db, shop);
        return issue(req, shop, true);
      });
      respond(res, session);
    },
  );

  app.post("/api/register", authLimit, async (req, res) => {
    const a = auth
      .extend({ owner: businessField, name: businessField })
      .parse(req.body);
    if (mail.enabled) mail.verify(a.email, "register", a.mailCode);
    const password = await encode(a.password);
    const recoveryCode = secret();
    const shop = id();
    const session = atomic(db, () => {
      if (get("SELECT id FROM shops WHERE email=?", a.email))
        fail(409, "Adresse déjà utilisée. Connectez-vous.");
      run(
        "INSERT INTO shops(id,name,owner,email,password,recovery_hash,demo,created,verified) VALUES(?,?,?,?,?,?,0,?,?)",
        shop,
        a.name,
        a.owner,
        a.email,
        password,
        recoveryHash(recoveryCode),
        Date.now(),
        +mail.enabled,
      );
      return issue(req, shop);
    });
    respond(res, session, recoveryCode);
  });

  app.post("/api/login", authLimit, async (req, res) => {
    const a = auth.parse(req.body);
    const shop = get(
      "SELECT id,password,verified FROM shops WHERE email=? AND demo=0",
      a.email,
    );
    const checked = await matches(a.password, shop?.password);
    if (checked && mail.enabled && !shop.verified)
      mail.verify(a.email, "login", a.mailCode);
    const session = atomic(db, () => {
      if (
        !checked ||
        !get(
          "SELECT 1 FROM shops WHERE id=? AND password=?",
          shop.id,
          shop.password,
        )
      )
        fail(401, "Adresse ou mot de passe incorrect.");
      if (mail.enabled && !shop.verified)
        run("UPDATE shops SET verified=1 WHERE id=?", shop.id);
      return issue(req, shop.id);
    });
    respond(res, session);
  });

  function rotate(req, res, shop, password) {
    const recoveryCode = secret();
    const session = atomic(db, () => {
      // A reset must consume exactly the recovery hash verified by this request.
      // Password derivation can take long enough for another request to win.
      const result = run(
        "UPDATE shops SET password=?, recovery_hash=? WHERE id=? AND demo=0 AND password=? AND recovery_hash IS ?",
        password,
        recoveryHash(recoveryCode),
        shop.id,
        shop.password,
        shop.recovery_hash,
      );
      if (result.changes !== 1)
        fail(
          409,
          "Les accès ont déjà été modifiés. Recommencez avec les nouveaux identifiants.",
        );
      run("DELETE FROM sessions WHERE shop=?", shop.id);
      run(
        "DELETE FROM mail_codes WHERE email=(SELECT email FROM shops WHERE id=?)",
        shop.id,
      );
      run("UPDATE staff SET invitation=NULL WHERE shop=?", shop.id);
      if (mail.enabled) run("UPDATE shops SET verified=1 WHERE id=?", shop.id);
      return issue(req, shop.id);
    });
    respond(res, session, recoveryCode);
  }

  app.post("/api/reset", authLimit, async (req, res) => {
    const a = auth
      .extend({ recoveryCode: z.string().min(1).max(128) })
      .parse(req.body);
    const shop = get(
      "SELECT id,password,recovery_hash,verified FROM shops WHERE email=? AND demo=0",
      a.email,
    );
    const supplied = Buffer.from(recoveryHash(a.recoveryCode), "hex");
    const expected = Buffer.from(shop?.recovery_hash || "00".repeat(32), "hex");
    if (!timingSafeEqual(supplied, expected) || !shop?.recovery_hash)
      fail(401, "Adresse ou code de secours incorrect.");
    if (mail.enabled && !shop.verified)
      mail.verify(a.email, "reset", a.mailCode);
    rotate(req, res, shop, await encode(a.password));
  });

  app.post("/api/reset-email", authLimit, async (req, res) => {
    const a = auth.parse(req.body);
    mail.verify(a.email, "reset", a.mailCode);
    const shop = get(
      "SELECT * FROM shops WHERE email=? AND demo=0 AND verified=1",
      a.email,
    );
    if (!shop) fail(401, "Aucun compte vérifié pour cette adresse.");
    rotate(req, res, shop, await encode(a.password));
  });
  app.post("/api/staff/login", authLimit, (req, res) => {
    const hash = recoveryHash(
      z.string().min(1).max(128).parse(req.body?.invitation),
    );
    const session = atomic(db, () => {
      const member = get(
        "SELECT id,shop FROM staff WHERE invitation=? AND expires>?",
        hash,
        Date.now(),
      );
      if (!member) fail(401, "Invitation expirée ou déjà utilisée.");
      run("UPDATE staff SET invitation=NULL WHERE id=?", member.id);
      return issue(req, member.shop, false, member.id);
    });
    respond(res, session);
  });
  app.post("/api/staff", authLimit, requireOwner, (req, res) => {
    const name = businessField.parse(req.body?.name);
    const invitation = secret();
    run(
      "INSERT INTO staff VALUES(?,?,?,?,?)",
      id(),
      req.shop.id,
      name,
      recoveryHash(invitation),
      Date.now() + day,
    );
    res.json({ invitation });
  });
  app.delete("/api/staff/:id", requireOwner, (req, res) => {
    run("DELETE FROM staff WHERE shop=? AND id=?", req.shop.id, req.params.id);
    res.json({ ok: true });
  });
  function requireOwner(req, res, next) {
    if (!req.shop) fail(401, "Connexion requise.");
    if (req.shop.employee || req.shop.demo)
      fail(403, "Cette action nécessite un compte commerçant.");
    next();
  }
  async function checkPassword(req, value) {
    if (!(await matches(value, req.shop.password)))
      fail(401, "Mot de passe actuel incorrect.");
  }
  function recheck(req) {
    // A concurrent logout/recovery invalidates the session during scrypt.
    if (!signedIn(req)) fail(401, "Session expirée. Reconnectez-vous.");
  }

  app.post("/api/password", authLimit, requireOwner, async (req, res) => {
    const a = credential
      .extend({ currentPassword: passwordSchema })
      .parse(req.body);
    await checkPassword(req, a.currentPassword);
    if (a.password === a.currentPassword)
      fail(400, "Choisissez un nouveau mot de passe différent de l’actuel.");
    const password = await encode(a.password);
    recheck(req);
    rotate(req, res, req.shop, password);
  });

  app.post("/api/recovery", authLimit, requireOwner, async (req, res) => {
    await checkPassword(req, credential.parse(req.body).password);
    recheck(req);
    rotate(req, res, req.shop, req.shop.password);
  });

  app.delete("/api/shop", authLimit, requireOwner, async (req, res) => {
    await checkPassword(req, credential.parse(req.body).password);
    await payments.removeShop(req.shop.id, () =>
      atomic(db, () => {
        recheck(req);
        run("DELETE FROM mail_codes WHERE email=?", req.shop.email);
        run("DELETE FROM shops WHERE id=? AND demo=0", req.shop.id);
      }),
    );
    res.clearCookie("cardapp", cookie).json({ ok: true });
  });

  app.post("/api/logout", (req, res) => {
    run("DELETE FROM sessions WHERE token=?", req.token);
    res.clearCookie("cardapp", cookie).json({ ok: true });
  });
}
