import React, { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  Gift,
  Check,
  Plus,
  Download,
  ExternalLink,
  Camera,
  ScanLine,
  Trash2,
  Upload,
  Printer,
} from "lucide-react";
import {
  api,
  link,
  Modal,
  Notice,
  Button,
  Pass,
  CopyLink,
  Avatar,
  date,
  units,
  EventLabel,
  useTask,
  symbols,
  categories,
} from "./ui";

const colors = [
  "#6946ed",
  "#3056d3",
  "#107969",
  "#da5931",
  "#bd3670",
  "#253045",
  "#89472b",
];
async function imageData(file) {
  const img = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 140 / Math.max(img.width, img.height));
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
const templates = {
  coffee: ["Un café offert", "#6946ed", 8],
  scissors: ["Un soin offert", "#253045", 6],
  pizza: ["Une pizza offerte", "#da5931", 10],
  flower: ["Un soin offert", "#bd3670", 5],
  star: ["Une remise de 10 %", "#3056d3", 8],
  gift: ["Un cadeau offert", "#107969", 6],
};
export function Editor({ data, card, finish, close }) {
  const [draft, set] = useState(
    card
      ? { ...card, active: !!card.active }
      : {
          title: data.shop.name.slice(0, 45),
          reward: "Un café offert",
          kind: "stamp",
          goal: 8,
          symbol: "coffee",
          color: colors[0],
          logo: "",
          active: true,
        },
  );
  const { run, error, busy } = useTask();
  const locked = card && data.members.some((m) => m.card === card.id);
  const change = (opts) => set((c) => ({ ...c, ...opts }));
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      const result = await api(
        card ? "cards/" + card.id : "cards",
        card ? "PUT" : "POST",
        draft,
      );
      await finish(
        card ? "Carte enregistrée" : "Carte créée",
        card ? null : { type: "share", id: result.id },
      );
    });
  };
  return (
    <Modal
      title={card ? "Modifier la carte" : "Créer une carte"}
      wide
      close={close}
    >
      <form onSubmit={save} className="editor">
        <div className="stack edit-fields">
          {!card && (
            <label>
              Modèle de départ
              <select
                aria-label="Modèle de départ"
                value={draft.symbol}
                onChange={(e) => {
                  const symbol = e.target.value,
                    [reward, color, goal] = templates[symbol];
                  change({ reward, color, goal, kind: "stamp", symbol });
                }}
              >
                {Object.keys(templates).map((v, i) => (
                  <option key={v} value={v}>
                    {
                      [
                        "Café ou boulangerie",
                        "Barbier ou coiffeur",
                        "Pizzeria ou snack",
                        "Institut de beauté",
                        "Boutique",
                        "Autre commerce",
                      ][i]
                    }
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Nom affiché
            <input
              required
              maxLength={45}
              value={draft.title}
              onChange={(e) => change({ title: e.target.value })}
            />
          </label>
          <div className="columns">
            <label>
              Programme
              <select
                disabled={locked}
                value={draft.kind}
                onChange={(e) =>
                  change({
                    kind: e.target.value,
                    goal: e.target.value === "stamp" ? 8 : 100,
                  })
                }
              >
                <option value="stamp">Tampons</option>
                <option value="point">Points</option>
              </select>
            </label>
            <label>
              Objectif
              <input
                disabled={locked}
                type="number"
                required
                min={2}
                max={draft.kind === "point" ? 10000 : 12}
                value={draft.goal || ""}
                onChange={(e) => change({ goal: Number(e.target.value) })}
              />
            </label>
          </div>
          {locked && (
            <small>
              Barème verrouillé pour préserver les soldes des clients inscrits.
            </small>
          )}
          <label>
            Récompense
            <input
              required
              maxLength={65}
              value={draft.reward}
              onChange={(e) => change({ reward: e.target.value })}
            />
          </label>
          <div className="stack tight">
            <b>Couleur</b>
            <div className="swatches">
              {colors.map((color) => (
                <button
                  type="button"
                  className={color === draft.color ? "chosen" : ""}
                  aria-label={"Couleur " + color}
                  style={{ backgroundColor: color }}
                  key={color}
                  onClick={() => change({ color })}
                >
                  {color === draft.color && <Check size={16} />}
                </button>
              ))}
            </div>
          </div>
          <div className="stack tight">
            <b>Illustration</b>
            <div className="swatches symbols">
              {Object.entries(symbols).map(([v, Icon]) => (
                <button
                  type="button"
                  aria-label={categories[v]}
                  title={categories[v]}
                  className={draft.symbol === v ? "chosen" : ""}
                  onClick={() => change({ symbol: v })}
                  key={v}
                >
                  <Icon size={20} />
                </button>
              ))}
            </div>
          </div>
          <div className="inline">
            {draft.logo ? (
              <Button
                type="button"
                variant="light"
                icon={Trash2}
                onClick={() => change({ logo: "" })}
              >
                Retirer le logo
              </Button>
            ) : (
              <label className="btn light file">
                <Upload size={17} />
                Ajouter un logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const f = e.target.files[0];
                    if (f)
                      run(async () => {
                        if (f.size > 5000000)
                          throw Error("Image de 5 Mo maximum.");
                        change({ logo: await imageData(f) });
                      });
                  }}
                />
              </label>
            )}
          </div>
          {card && (
            <label className="check">
              <input
                type="checkbox"
                checked={draft.active}
                onChange={(e) => change({ active: e.target.checked })}
              />
              Accepter les nouvelles inscriptions
            </label>
          )}
        </div>
        <div className="stack preview">
          <Pass card={draft} sample />
          <small>Aperçu avec un solde d’exemple</small>
          <Notice error={error} />
          <Button disabled={busy} icon={Check}>
            {card ? "Enregistrer" : "Créer et partager"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function Share({ card, close }) {
  const url = link("/rejoindre/" + card.id);
  const qr = useRef();
  function download() {
    const data = new XMLSerializer().serializeToString(qr.current);
    const a = document.createElement("a");
    a.download = "cardapp-qr.svg";
    a.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(data);
    a.click();
  }
  return (
    <Modal title="Partager la carte" close={close}>
      <div className="stack centered share">
        <div className="qrbox">
          <QRCodeSVG ref={qr} value={url} size={190} level="M" marginSize={3} />
        </div>
        <h2>{card.title}</h2>
        <p>Scannez ce QR code pour rejoindre le programme de fidélité.</p>
        <CopyLink url={url} />
        <div className="buttons">
          <Button variant="light" icon={Download} onClick={download}>
            Télécharger
          </Button>
          <Button variant="light" icon={Printer} onClick={() => window.print()}>
            Imprimer
          </Button>
        </div>
        <a className="textbtn" href={url} target="_blank" rel="noopener">
          Ouvrir la page client <ExternalLink size={16} />
        </a>
      </div>
    </Modal>
  );
}
export function Scanner({ close, data, open }) {
  const latest = useRef(data.members);
  latest.current = data.members;
  const [q, set] = useState(""),
    [message, notify] = useState(""),
    [camera, enable] = useState(true);
  const video = useRef(),
    box = useRef();
  const query = q.toLowerCase().trim();
  const matches = data.members.filter((m) =>
    [m.name, m.code, m.email].some((t) => t.toLowerCase().includes(query)),
  );
  useEffect(() => {
    if (!camera) return;
    let stream,
      timer,
      stopped = false;
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const el = video.current;
        el.srcObject = stream;
        await el.play();
        const { default: decode } = await import("jsqr");
        const c = document.createElement("canvas"),
          ctx = c.getContext("2d", { willReadFrequently: true });
        function read() {
          if (stopped) return;
          c.width = 640;
          c.height = Math.floor((el.videoHeight * 640) / el.videoWidth) || 480;
          ctx.drawImage(el, 0, 0, c.width, c.height);
          const qr = decode(
            ctx.getImageData(0, 0, c.width, c.height).data,
            c.width,
            c.height,
          );
          if (qr) {
            const client = latest.current.find((m) => m.code === qr.data);
            if (client) {
              open("member", client.id);
              return;
            }
            notify(
              "Ce QR code ne correspond à aucun client de votre commerce.",
            );
          }
          timer = setTimeout(read, 230);
        }
        read();
      } catch {
        if (!stopped) {
          enable(false);
          notify(
            "Caméra indisponible. Recherchez le client ou saisissez son code.",
          );
          box.current?.focus();
        }
      }
    }
    start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera]);
  return (
    <Modal close={close} title="Scanner une carte">
      <div className="stack">
        <div className="scanner">
          {camera ? (
            <>
              <video muted playsInline ref={video} />
              <ScanLine size={110} strokeWidth={0.65} />
            </>
          ) : (
            <Button
              icon={Camera}
              variant="light"
              onClick={() => {
                enable(true);
                notify("");
              }}
            >
              Activer la caméra
            </Button>
          )}
        </div>
        <p>
          {message ||
            "Présentez le QR code personnel du client face à la caméra."}
        </p>
        <label>
          Code, nom ou e-mail
          <input
            ref={box}
            placeholder="Rechercher un client…"
            value={q}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches.length === 1)
                open("member", matches[0].id);
            }}
          />
        </label>
        <div className="matches">
          {matches.length ? (
            matches.slice(0, 6).map((m) => (
              <button
                key={m.id}
                className="row"
                onClick={() => open("member", m.id)}
              >
                <span className="person">
                  <Avatar name={m.name} />
                  <span>
                    {m.name}
                    <small>
                      {data.cards.find((c) => c.id === m.card).title} · {m.code}
                    </small>
                  </span>
                </span>
                <ArrowRight size={17} />
              </button>
            ))
          ) : (
            <small>Aucun client trouvé.</small>
          )}
        </div>
      </div>
    </Modal>
  );
}
export function Member({ data, member: m, close, finish }) {
  const c = data.cards.find((c) => c.id === m.card);
  const [amount, set] = useState(1),
    [confirm, ask] = useState(false);
  const { run, error, busy } = useTask();
  function apply(type) {
    run(async () => {
      await api("operation", "POST", {
        code: m.code,
        type,
        version: m.version,
        amount: type === "reward" ? 1 : amount,
      });
      await finish(
        type === "reward"
          ? "Récompense remise à " + m.name
          : "Visite enregistrée pour " + m.name,
      );
    });
  }
  return (
    <Modal title="Fiche client" close={close}>
      <div className="stack">
        <div className="person big">
          <Avatar name={m.name} />
          <span>
            {m.name}
            <small>
              {m.email || "Membre depuis le " + date(m.joined)} · {m.code}
            </small>
          </span>
        </div>
        <div className="summary">
          <div className="row">
            <strong>{c.title}</strong>
            <b>
              {m.balance} / {c.goal} {units(c, c.goal)}
            </b>
          </div>
          <progress value={m.balance} max={c.goal} />
          <div className="inline">
            <Gift size={16} />
            {c.reward}
          </div>
        </div>
        <Notice error={error} />
        {confirm ? (
          <>
            <p>
              Confirmer la remise de la récompense et déduire {c.goal}{" "}
              {units(c, c.goal)} du solde ?
            </p>
            <div className="buttons">
              <Button variant="light" onClick={() => ask(false)}>
                Annuler
              </Button>
              <Button disabled={busy} onClick={() => apply("reward")}>
                Confirmer
              </Button>
            </div>
          </>
        ) : (
          <>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                apply("visit");
              }}
            >
              {c.kind === "point" && (
                <label>
                  Points à créditer
                  <input
                    type="number"
                    required
                    min={1}
                    max={10000}
                    value={amount || ""}
                    onChange={(e) => set(Number(e.target.value))}
                  />
                </label>
              )}
              <div className="buttons">
                <Button disabled={busy} icon={Plus}>
                  {c.kind === "stamp" ? "Ajouter un tampon" : "Créditer"}
                </Button>
                {m.balance >= c.goal && (
                  <Button
                    type="button"
                    variant="tint"
                    icon={Gift}
                    onClick={() => ask(true)}
                  >
                    Récompenser
                  </Button>
                )}
              </div>
            </form>
            <details>
              <summary>Lien personnel du client</summary>
              <p>
                Partagez ce lien uniquement avec le titulaire après vérification
                de son identité.
              </p>
              <CopyLink url={link("/carte/" + m.id)} />
            </details>
            <div className="stack tight">
              <b>Dernières opérations</b>
              {data.events
                .filter((e) => e.member === m.id)
                .slice(0, 4)
                .map((e) => (
                  <div key={e.id} className="row">
                    <EventLabel card={c} event={e} />
                    <small>
                      {date(e.time, {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </small>
                  </div>
                ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
export function Campaign({ data, close, finish }) {
  const { run, error, busy } = useTask();
  return (
    <Modal title="Nouvelle campagne" close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const a = Object.fromEntries(new FormData(e.target));
          run(async () => {
            await api("campaigns", "POST", {
              ...a,
              inactive: Number(a.inactive),
              days: Number(a.days),
            });
            await finish("Campagne publiée");
          });
        }}
      >
        <p>
          Votre annonce s’affichera sur la carte web des membres ciblés. Aucun
          SMS ou e-mail ne sera envoyé.
        </p>
        <label>
          Carte
          <select name="card">
            {data.cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Destinataires
          <select name="inactive">
            <option value="0">Tous les membres</option>
            {[7, 14, 21, 30, 60].map((n) => (
              <option key={n} value={n}>
                Sans visite depuis {n} jours
              </option>
            ))}
          </select>
        </label>
        <label>
          Titre
          <input
            required
            name="title"
            maxLength={70}
            placeholder="Les mercredis gourmands"
          />
        </label>
        <label>
          Message
          <textarea
            name="message"
            rows={4}
            maxLength={350}
            required
            placeholder="Une pâtisserie offerte pour deux cafés achetés le mercredi."
          />
        </label>
        <label>
          Durée en jours
          <input
            name="days"
            type="number"
            min="1"
            max="365"
            defaultValue="7"
            required
          />
        </label>
        <Notice error={error} />
        <Button icon={Check} disabled={busy}>
          Publier sur les cartes
        </Button>
      </form>
    </Modal>
  );
}
