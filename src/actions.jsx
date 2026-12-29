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
  "#2543ed",
  "#173da7",
  "#137568",
  "#be3c1f",
  "#a6265d",
  "#212329",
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
const templateColors = {
  coffee: colors[0],
  star: colors[1],
  gift: colors[2],
  pizza: colors[3],
  flower: colors[4],
  scissors: colors[5],
};
function startCard({ symbol, goal, reward }) {
  return { symbol, goal, reward, kind: "stamp", color: templateColors[symbol] };
}
export function Editor({ data, card, finish, close, preset, campaign }) {
  const { metiers } = data.templates;
  const [template, pick] = useState(preset || metiers[0]);
  const [draft, set] = useState(
    card
      ? { ...card, active: !!card.active }
      : {
          title: data.shop.name.slice(0, 45),
          ...startCard(template),
          logo: "",
          active: true,
        },
  );
  const { run, error, busy } = useTask();
  const locked = card?.locked;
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
        card
          ? null
          : campaign
            ? { type: "campaign", campaign, createdCard: result.id }
            : { type: "share", id: result.id },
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
                value={template.slug}
                onChange={(e) => {
                  const selection = metiers.find(
                    (m) => m.slug === e.target.value,
                  );
                  pick(selection);
                  change(startCard(selection));
                }}
              >
                {metiers.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.label}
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
            {card
              ? "Enregistrer"
              : campaign
                ? "Créer et préparer l’offre"
                : "Créer et partager"}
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
      <div className="stack centered share" style={{ "--tone": card.color }}>
        <div className="poster-only">
          {card.logo && <img src={card.logo} alt="" />}
          <strong>{card.title}</strong>
          <h1>
            Votre carte <em>de fidélité.</em>
          </h1>
          <h2>
            {card.reward} {card.kind === "stamp" ? "après" : "dès"} {card.goal}{" "}
            {card.kind === "stamp" ? "visites" : "points"}
          </h2>
        </div>
        <div className="qrbox">
          <QRCodeSVG ref={qr} value={url} size={190} level="M" marginSize={3} />
        </div>
        <h2 className="screen-only">{card.title}</h2>
        <p>Scannez ce QR code pour rejoindre le programme de fidélité.</p>
        <div className="poster-only">
          <span>
            Gardez la carte dans vos favoris et présentez-la à chaque passage.
          </span>
          <small>Sans application à installer · CardApp</small>
        </div>
        <CopyLink url={url} />
        <div className="buttons">
          <Button variant="light" icon={Download} onClick={download}>
            Télécharger
          </Button>
          <Button variant="light" icon={Printer} onClick={() => window.print()}>
            Imprimer l’affiche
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
  const staff = data.shop.role === "staff";
  const [matches, setMatches] = useState([]);
  const [q, set] = useState(""),
    [message, notify] = useState(""),
    [camera, enable] = useState(true);
  const video = useRef(),
    box = useRef();
  const query = q.toLowerCase().trim();
  async function lookup(value) {
    const code = value.trim().toUpperCase();
    if (!/^[A-F0-9]{12}$/.test(code)) {
      notify("Saisissez les 12 caractères du code.");
      return;
    }
    try {
      const m = await api("lookup", "POST", { code });
      if (box.current) open("member", staff ? m : m.id);
    } catch (e) {
      if (e.status === 401) location.replace("/connexion");
      notify(e.message);
    }
  }
  useEffect(() => {
    if (staff) return;
    let active = true;
    const timer = setTimeout(
      () =>
        api("clients", "POST", { q: query })
          .then((r) => {
            if (active) setMatches(r.rows);
          })
          .catch((e) => {
            if (active) notify(e.message);
          }),
      120,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [staff, query]);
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
            lookup(qr.data);
            enable(false);
            return;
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
          {staff ? "Code personnel du client" : "Code, nom ou e-mail"}
          <input
            ref={box}
            placeholder={staff ? "12 caractères" : "Rechercher un client…"}
            value={q}
            maxLength={254}
            onChange={(e) => {
              setMatches([]);
              set(e.target.value);
            }}
            onKeyDown={(e) => {
              if (staff && e.key === "Enter") lookup(q);
              if (e.key === "Enter" && matches.length === 1)
                open("member", matches[0].id);
            }}
          />
        </label>
        {staff ? (
          <Button onClick={() => lookup(q)}>Ouvrir la carte</Button>
        ) : (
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
                        {data.cards.find((c) => c.id === m.card).title} ·{" "}
                        {m.code}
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
        )}
      </div>
    </Modal>
  );
}
export function Profile(props) {
  const [record, setRecord] = useState(null);
  useEffect(() => {
    let active = true;
    api("profile", "POST", { id: props.id })
      .then((r) => {
        if (active) setRecord(r);
      })
      .catch((e) => {
        if (active) setRecord({ error: e.message });
      });
    return () => {
      active = false;
    };
  }, [props.id, props.data]);
  if (!record?.member)
    return (
      <Modal title="Fiche client" close={props.close}>
        {record?.error || "Chargement…"}
      </Modal>
    );
  return <Member {...props} member={record.member} history={record.events} />;
}
export function Member({ data, member: m, close, finish, history = [] }) {
  const c = data.cards.find((c) => c.id === m.card);
  const [amount, set] = useState(1),
    [confirm, ask] = useState(false);
  const { run, error, busy } = useTask();
  const staff = data.shop.role === "staff";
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
            {!staff && (
              <>
                <details>
                  <summary>Lien personnel du client</summary>
                  <p>
                    Partagez ce lien uniquement avec le titulaire après
                    vérification de son identité.
                  </p>
                  <CopyLink url={link("/carte/" + m.access)} />
                  <Button
                    variant="light"
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Remplacer le lien et le QR code ? Les anciennes copies, y compris les passes mobiles, cesseront de fonctionner.",
                        )
                      )
                        run(async () => {
                          await api("reissue", "POST", { id: m.id });
                          await finish("Nouveau lien disponible", {
                            type: "member",
                            id: m.id,
                          });
                        });
                    }}
                  >
                    Remplacer le lien et le code
                  </Button>
                </details>
                <div className="stack tight">
                  <b>Dernières opérations</b>
                  {history.slice(0, 4).map((e) => (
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
                <button
                  className="textbtn danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Effacer définitivement la fiche de " +
                          m.name +
                          ", son solde et tout son historique ?",
                      )
                    )
                      run(async () => {
                        await api("members", "DELETE", { id: m.id });
                        await finish("Fiche client supprimée");
                      });
                  }}
                >
                  Supprimer la fiche client
                </button>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
export function Campaign({ data, close, finish, preset, createdCard }) {
  const [model, choose] = useState(preset);
  const free = !data.billing.pro;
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
            await finish(
              "Campagne publiée",
              createdCard ? { type: "share", id: createdCard } : null,
            );
          });
        }}
      >
        <p>
          Votre annonce s’affichera sur la carte web des membres ciblés. Aucun
          SMS ou e-mail ne sera envoyé.
        </p>
        <label>
          Modèle de campagne
          <select
            value={model?.slug || ""}
            onChange={(e) =>
              choose(
                data.templates.campaigns.find((t) => t.slug === e.target.value),
              )
            }
          >
            <option value="">Message libre</option>
            {data.templates.campaigns.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Carte
          <select name="card" defaultValue={createdCard}>
            {data.cards.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <div className="stack" key={model?.slug || "free"}>
          <label>
            Destinataires
            <select
              name="inactive"
              required
              defaultValue={free && model?.inactive ? "" : model?.inactive || 0}
            >
              {free && !!model?.inactive && (
                <option value="" disabled>
                  Choisir les destinataires
                </option>
              )}
              <option value="0">Tous les membres</option>
              {[7, 14, 21, 30, 60].map((n) => (
                <option key={n} value={n} disabled={free}>
                  Sans visite depuis {n} jours{free ? " · Pro" : ""}
                </option>
              ))}
            </select>
          </label>
          <label>
            Titre
            <input
              required
              name="title"
              defaultValue={model?.label || ""}
              maxLength={70}
              placeholder="Les mercredis gourmands"
            />
          </label>
          <label>
            Message
            <textarea
              name="message"
              defaultValue={model?.message || ""}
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
              defaultValue={model?.days || 7}
              required
            />
          </label>
        </div>
        <Notice error={error} />
        <Button icon={Check} disabled={busy}>
          Publier sur les cartes
        </Button>
      </form>
    </Modal>
  );
}
