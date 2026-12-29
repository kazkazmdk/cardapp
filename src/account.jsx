import React, { useEffect, useState } from "react";
import { ArrowRight, KeyRound, Trash2 } from "lucide-react";
import { api, Brand, Button, Notice, CopyLink, useTask } from "./ui";

export const authRoutes = {
  "/connexion": "login",
  "/inscription": "register",
  "/recuperation": "reset",
};

function Password({
  current = false,
  name = "password",
  label = "Mot de passe",
}) {
  return (
    <label>
      {label}
      <input
        required
        type="password"
        name={name}
        minLength={10}
        maxLength={128}
        autoComplete={current ? "current-password" : "new-password"}
        placeholder={current ? "Votre mot de passe" : "10 caractères minimum"}
      />
    </label>
  );
}

function RecoveryCode({ code, next }) {
  return (
    <section className="stack rescue">
      <KeyRound size={32} color="var(--primary)" />
      <h2>Gardez votre code de secours</h2>
      <p>
        Enregistrez-le dans votre gestionnaire de mots de passe. Il permet de
        retrouver votre compte si vous oubliez votre mot de passe. Il remplace
        tout code précédent et ne sera affiché qu’ici.
      </p>
      <CopyLink url={code} code />
      <Button onClick={next}>
        J’ai conservé mon code <ArrowRight size={17} />
      </Button>
    </section>
  );
}

export function Auth({ action }) {
  const signup = action === "register",
    reset = action === "reset",
    login = action === "login";
  const { run, busy, error } = useTask();
  const [code, save] = useState("");
  const [verification, enable] = useState(false);
  const [sent, setSent] = useState("");
  const [byEmail, setByEmail] = useState(false);
  const [staff, setStaff] = useState(false);
  const [legacy, setLegacy] = useState(false);
  const q = location.search;
  function requestCode(event) {
    const field = event.currentTarget.form.elements.email;
    if (!field.reportValidity()) return;
    const email = field.value;
    run(async () => {
      await api("email-code", "POST", { email, purpose: action });
      setSent(email);
    });
  }
  const next = () =>
    location.replace("/app" + (q || (signup ? "?creer=1" : "")));
  useEffect(() => {
    document.title =
      (signup
        ? "Inscription"
        : reset
          ? "Récupération du compte"
          : "Connexion") + " | CardApp";
    let active = true;
    api("auth-options")
      .then((r) => enable(r.verification))
      .catch(() => {});
    api("session")
      .then((s) => {
        if (active && s.authenticated && !s.demo) location.replace("/app" + q);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  function submit(e) {
    e.preventDefault();
    const input = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      const result = await api(
        staff ? "staff/login" : byEmail ? "reset-email" : action,
        "POST",
        input,
      ).catch((err) => {
        if (err.status === 403) setLegacy(true);
        throw err;
      });
      if (result.recoveryCode) save(result.recoveryCode);
      else next();
    });
  }
  return (
    <main className="auth">
      <div className="auth-side">
        <a href="/" aria-label="Accueil CardApp">
          <Brand />
        </a>
        <div className="auth-body stack">
          {code ? (
            <RecoveryCode code={code} next={next} />
          ) : (
            <>
              <h1>
                {signup ? (
                  <>
                    Votre <em>commerce.</em>
                  </>
                ) : reset ? (
                  <>
                    Retrouvez votre <em>espace.</em>
                  </>
                ) : (
                  <>
                    Bon <em>retour.</em>
                  </>
                )}
              </h1>
              <p>
                {staff
                  ? "Utilisez le code à usage unique fourni par votre responsable."
                  : byEmail
                    ? "Confirmez votre adresse avec le code reçu par e-mail."
                    : signup
                      ? "Créez votre carte gratuitement, sans carte bancaire."
                      : reset
                        ? "Utilisez le code de secours obtenu à l’inscription ou dans vos paramètres."
                        : "Connectez-vous à votre espace commerçant."}
              </p>
              <form className="stack" onSubmit={submit}>
                {staff ? (
                  <label>
                    Invitation de caisse
                    <input
                      name="invitation"
                      required
                      maxLength={128}
                      autoComplete="off"
                    />
                  </label>
                ) : (
                  <>
                    {signup && (
                      <>
                        <label>
                          Votre nom
                          <input
                            name="owner"
                            required
                            maxLength={56}
                            autoComplete="name"
                            placeholder="Camille Martin"
                          />
                        </label>
                        <label>
                          Nom du commerce
                          <input
                            name="name"
                            required
                            maxLength={56}
                            autoComplete="organization"
                            placeholder="Maison Moka"
                          />
                        </label>
                      </>
                    )}
                    <label>
                      Adresse e-mail
                      <input
                        name="email"
                        onChange={() => setSent("")}
                        type="email"
                        required
                        autoComplete="username"
                        maxLength={254}
                        placeholder="vous@commerce.fr"
                      />
                    </label>
                    {verification && (signup || byEmail || legacy) && (
                      <>
                        <Button
                          variant="light"
                          disabled={busy}
                          type="button"
                          onClick={requestCode}
                        >
                          {sent
                            ? "Renvoyer le code"
                            : "Recevoir mon code par e-mail"}
                        </Button>
                        {sent && (
                          <small role="status">
                            Code envoyé à {sent}. Il est valable 10 minutes.
                          </small>
                        )}
                        <label>
                          Code reçu par e-mail
                          <input
                            name="mailCode"
                            required
                            inputMode="numeric"
                            pattern="[0-9]{8}"
                            maxLength={8}
                            autoComplete="one-time-code"
                          />
                        </label>
                      </>
                    )}
                    {reset && !byEmail && (
                      <label>
                        Code de secours
                        <input
                          required
                          name="recoveryCode"
                          maxLength={128}
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </label>
                    )}
                    <Password
                      current={login}
                      label={reset ? "Nouveau mot de passe" : "Mot de passe"}
                    />
                    {login && (
                      <a href={"/recuperation" + q}>Mot de passe oublié ?</a>
                    )}
                    {reset && verification && (
                      <button
                        className="textbtn"
                        type="button"
                        onClick={() => setByEmail(!byEmail)}
                      >
                        {byEmail
                          ? "Utiliser mon code de secours"
                          : "Je n’ai plus mon code de secours"}
                      </button>
                    )}
                    {signup && (
                      <small>
                        En créant mon espace, j’accepte les{" "}
                        <a href="/conditions" target="_blank" rel="noreferrer">
                          conditions d’utilisation
                        </a>
                        .
                      </small>
                    )}
                  </>
                )}
                <Notice error={error} />
                <Button disabled={busy}>
                  {signup
                    ? "Créer mon espace"
                    : reset
                      ? "Réinitialiser mon mot de passe"
                      : "Se connecter"}{" "}
                  <ArrowRight size={18} />
                </Button>
              </form>
              {login && (
                <button
                  type="button"
                  className="textbtn"
                  onClick={() => setStaff(!staff)}
                >
                  {staff ? "Connexion responsable" : "Accès employé en caisse"}
                </button>
              )}
              <p>
                {signup ? "Déjà inscrit ? " : login ? "Nouveau ici ? " : ""}
                <a href={(login ? "/inscription" : "/connexion") + q}>
                  {login ? "Créer mon espace" : "Se connecter"}
                </a>
              </p>
            </>
          )}
        </div>
        <a href="/confidentialite" target="_blank" rel="noreferrer">
          Confidentialité
        </a>
      </div>
      <div
        className="auth-image"
        role="img"
        aria-label="Carte digitale de Maison Moka au comptoir du café"
      />
    </main>
  );
}

function AccessForm({ action, title, onSuccess }) {
  const { run, busy, error } = useTask();
  const change = action === "password",
    remove = action === "shop";
  function submit(e) {
    e.preventDefault();
    const input = Object.fromEntries(new FormData(e.currentTarget));
    if (
      remove &&
      !confirm(
        "Supprimer définitivement le commerce et toutes les cartes de ses clients ?",
      )
    )
      return;
    run(async () => {
      const result = await api(action, remove ? "DELETE" : "POST", input);
      if (remove) location.replace("/");
      else onSuccess(result.recoveryCode);
    });
  }
  return (
    <details>
      <summary>{title}</summary>
      <form className="stack" onSubmit={submit}>
        <p>
          {remove
            ? "Le commerce, ses cartes et les données de tous ses clients seront définitivement supprimés."
            : "Votre code de secours sera remplacé et les autres sessions seront fermées."}
        </p>
        <Password
          current
          label="Mot de passe actuel"
          name={change ? "currentPassword" : "password"}
        />
        {change && <Password label="Nouveau mot de passe" />}
        <Notice error={error} />
        <Button
          disabled={busy}
          icon={remove ? Trash2 : KeyRound}
          variant={remove ? "danger" : "light"}
        >
          {remove ? "Supprimer définitivement" : "Confirmer"}
        </Button>
      </form>
    </details>
  );
}
export function Security() {
  const [code, save] = useState("");
  return (
    <section className="panel stack padded access">
      {code ? (
        <RecoveryCode code={code} next={() => save("")} />
      ) : (
        <>
          <h2>Sécurité du compte</h2>
          <AccessForm
            action="password"
            title="Changer de mot de passe"
            onSuccess={save}
          />
          <AccessForm
            action="recovery"
            title="Renouveler le code de secours"
            onSuccess={save}
          />
          <AccessForm action="shop" title="Supprimer mon commerce" />
        </>
      )}
    </section>
  );
}

export function Billing({ billing }) {
  const { run, error, busy } = useTask();
  const start = (path) =>
    run(async () => {
      const result = await api(path, "POST");
      location.assign(result.url);
    });
  if (!billing.enabled) return null;
  return (
    <section className="panel stack padded">
      <h2>Formule {billing.pro ? "Pro" : "Découverte"}</h2>
      <p>
        La formule Pro permet de créer plusieurs cartes et de cibler les clients
        selon la date de leur dernier passage. 19 € HT par mois, par commerce.
      </p>
      {!billing.pro && (
        <Button disabled={busy} onClick={() => start("checkout")}>
          Passer à Pro <ArrowRight size={17} />
        </Button>
      )}
      {billing.customer && (
        <Button variant="light" disabled={busy} onClick={() => start("portal")}>
          Abonnement et factures
        </Button>
      )}
      <Notice error={error} />
    </section>
  );
}
