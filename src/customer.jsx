import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Star, ArrowRight, Gift, ExternalLink, Wallet } from "lucide-react";
import {
  api,
  Brand,
  Button,
  date,
  Pass,
  Notice,
  useTask,
  Spinner,
  EventLabel,
  units,
  CopyLink,
} from "./ui";
function Join({ card }) {
  const { run, error, busy } = useTask();
  const [remember, setRemember] = useState(false);
  const [saved, setSaved] = useState(null);
  useEffect(() => {
    let key;
    try {
      key = localStorage.getItem("member-" + card.id);
    } catch {
      return;
    }

    if (key)
      api("member/" + key)
        .then(() => setSaved(key))
        .catch(() => {});
  }, [card.id]);
  function submit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    run(async () => {
      const result = await api("join/" + card.id, "POST", form);
      if (remember) {
        try {
          localStorage.setItem("member-" + card.id, result.id);
        } catch {
          location.replace("/carte/" + result.id + "#sauvegarde");
          return;
        }
      }
      location.replace("/carte/" + result.id);
    });
  }
  return (
    <>
      <h1>Votre carte de fidélité</h1>
      <Pass card={card} />
      {saved ? (
        <div className="stack">
          <a className="btn primary" href={"/carte/" + saved}>
            Retrouver ma carte <ArrowRight size={17} />
          </a>
          <button className="textbtn" onClick={() => setSaved(null)}>
            Inscrire une autre personne
          </button>
        </div>
      ) : (
        <form className="panel stack customer-form" onSubmit={submit}>
          <h2>Rejoindre {card.business}</h2>
          {card.demo === 1 && (
            <div className="callout">
              Démonstration temporaire. Utilisez des informations fictives.
            </div>
          )}
          <label>
            Prénom ou pseudo
            <input
              name="name"
              required
              maxLength={60}
              autoComplete="given-name"
            />
          </label>
          <label>
            E-mail (facultatif)
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="Pour retrouver votre carte"
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Mémoriser la carte sur mon appareil personnel
          </label>
          <small>
            {card.business} utilise ces informations pour gérer votre fidélité.
            Vous pourrez effacer votre carte et son historique à tout moment.{" "}
            <a href="/confidentialite" target="_blank" rel="noreferrer">
              <u>Confidentialité</u>
            </a>
          </small>
          <Notice error={error} />
          <Button disabled={busy}>
            Obtenir ma carte <ArrowRight size={18} />
          </Button>
        </form>
      )}
    </>
  );
}
function Personal({ data }) {
  const { member: m, card: c, campaigns, events, wallets } = data;
  const { run, error, busy } = useTask();
  const ready = m.balance >= c.goal;
  const [remembered, setRemembered] = useState(() => {
    try {
      return localStorage.getItem("member-" + c.id) === m.id;
    } catch {
      return false;
    }
  });
  const [storageError, setStorageError] = useState(
    location.hash === "#sauvegarde",
  );
  function toggleStorage() {
    try {
      const k = "member-" + c.id;
      if (!remembered) localStorage.setItem(k, m.id);
      else if (localStorage.getItem(k) === m.id) localStorage.removeItem(k);
      setRemembered(!remembered);
      setStorageError(false);
      if (location.hash === "#sauvegarde")
        history.replaceState(null, "", location.pathname);
    } catch {
      setStorageError(true);
    }
  }
  return (
    <>
      <div className="row">
        <h2>Bonjour {m.name}</h2>
        <b>
          {m.balance} {units(c, m.balance)}
        </b>
      </div>
      <Pass card={c} balance={m.balance} />
      <div className="panel stack centered customer-form">
        {ready && (
          <div className="callout">
            <Gift size={18} /> Récompense disponible !
          </div>
        )}
        <b>Présentez ce code à chaque passage</b>
        <QRCodeSVG value={m.code} size={172} level="M" />
        <code>{m.code}</code>
        {["apple", "google"].map(
          (p) =>
            wallets[p] && (
              <a
                key={p}
                className="btn primary"
                href={"/api/wallet/" + m.id + "/" + p}
              >
                <Wallet size={18} />
                Ajouter à {p === "apple" ? "Apple" : "Google"} Wallet
              </a>
            ),
        )}
        {storageError && (
          <p role="status">
            Stockage indisponible sur cet appareil. Conservez votre lien dans
            vos favoris.
          </p>
        )}
        <details>
          <summary>Conserver ma carte sur ce téléphone</summary>
          <p>
            Ajoutez cette page à vos favoris ou utilisez le menu de partage du
            navigateur puis « Sur l’écran d’accueil ». Conservez une copie
            privée du lien, qui donne accès à votre carte.
          </p>
          <CopyLink url={location.origin + location.pathname} />
          <p>
            La mémorisation permet de retrouver la carte en scannant l’affiche
            depuis ce navigateur. Évitez les appareils partagés.
          </p>
          <Button variant="light" onClick={toggleStorage}>
            {remembered
              ? "Oublier sur cet appareil"
              : "Mémoriser sur cet appareil"}
          </Button>
        </details>
      </div>
      {campaigns.map((x) => (
        <div key={x.id} className="panel stack customer-form">
          <h2>{x.title}</h2>
          <p>{x.message}</p>
          <small>Jusqu’au {date(x.until)}</small>
        </div>
      ))}
      {c.booking && (
        <a
          className="btn primary"
          href={c.booking}
          rel="noreferrer"
          target="_blank"
        >
          Menu ou réservation <ExternalLink size={16} />
        </a>
      )}
      {c.review && (
        <a
          className="btn light"
          href={c.review}
          rel="noreferrer"
          target="_blank"
        >
          Donner mon avis <Star size={16} />
        </a>
      )}
      <div className="panel stack customer-form">
        <h2>Mon historique</h2>
        {events.map((e, i) => (
          <div className="row" key={i}>
            <EventLabel event={e} card={c} />
            <small>{date(e.time)}</small>
          </div>
        ))}
      </div>
      <Notice error={error} />
      {data.canDelete ? (
        <button
          className="textbtn danger"
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Supprimer définitivement votre carte, vos récompenses et vos données ?",
              )
            )
              run(async () => {
                await api("member/" + m.id, "DELETE");
                try {
                  if (localStorage.getItem("member-" + c.id) === m.id)
                    localStorage.removeItem("member-" + c.id);
                } finally {
                  location.replace("/rejoindre/" + c.id);
                }
              });
          }}
        >
          Supprimer ma carte
        </button>
      ) : (
        <p>
          Pour supprimer cette carte, utilisez le navigateur d’inscription ou
          contactez {c.business}.
        </p>
      )}
    </>
  );
}
export function Customer({ join, id }) {
  const [data, set] = useState(),
    [error, fail] = useState("");
  useEffect(() => {
    let active = true;
    const load = () =>
      api((join ? "join/" : "member/") + id)
        .then((value) => {
          if (active) {
            set(value);
            fail("");
          }
        })
        .catch((e) => {
          if (active) fail(e.message);
        });
    load();
    if (!join) window.addEventListener("focus", load);
    const timer =
      !join &&
      setInterval(() => {
        if (!document.hidden) load();
      }, 8000);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
    };
  }, [id, join]);
  return (
    <main className="customer stack">
      <Brand />
      {error ? (
        <Notice error={error} />
      ) : !data ? (
        <Spinner />
      ) : join ? (
        <Join card={data} />
      ) : (
        <Personal data={data} />
      )}
    </main>
  );
}
