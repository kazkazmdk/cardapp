import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  CreditCard,
  Users,
  History,
  Megaphone,
  Settings,
  CircleHelp,
  Coffee,
  ChevronsUpDown,
  ChevronDown,
  ArrowRight,
  ScanLine,
  CalendarDays,
  Menu,
  Plus,
  X,
  LogOut,
  Check,
  Trash2,
  Store,
  Wallet,
  UserRoundPlus,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./style.css";
import { Customer } from "./customer";
import {
  Brand,
  Button,
  Avatar,
  Empty,
  Modal,
  Notice,
  IconButton,
  Select,
  Spinner,
  useTask,
  api,
  date,
} from "./ui";
import { Overview, Records, CardBox } from "./dashboard";
import { Campaign, Editor, Share, Scanner, Member } from "./actions";

const pages = {
  home: ["Vue d’ensemble", LayoutDashboard],
  cards: ["Mes cartes", CreditCard],
  clients: ["Clients", Users],
  activity: ["Activité", History],
  campaigns: ["Campagnes", Megaphone],
  settings: ["Paramètres", Settings],
  help: ["Centre d’aide", CircleHelp],
};
const go = (p) => (location.hash = p);
function Auth({ signup = false, close, refresh }) {
  const [register, set] = useState(signup);
  const { run, busy, error } = useTask();
  function submit(e) {
    e.preventDefault();
    const a = Object.fromEntries(new FormData(e.target));
    run(async () => {
      await api(register ? "register" : "login", "POST", a);
      go("home");
      await refresh();
      close();
    });
  }
  return (
    <Modal title={register ? "Créer mon espace" : "Connexion"} close={close}>
      <form className="stack" onSubmit={submit}>
        {register && (
          <>
            <p>
              Votre commerce démarrera avec un espace vide, séparé de la
              démonstration.
            </p>
            <label>
              Votre nom
              <input name="owner" required maxLength={56} />
            </label>
            <label>
              Nom du commerce
              <input name="name" required maxLength={56} />
            </label>
          </>
        )}
        <label>
          Adresse e-mail
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Mot de passe
          <input
            name="password"
            type="password"
            required
            minLength={10}
            maxLength={128}
            placeholder="10 caractères minimum"
            autoComplete={register ? "new-password" : "current-password"}
          />
        </label>
        <Notice error={error} />
        <Button disabled={busy}>
          {register ? "Créer mon espace" : "Se connecter"}{" "}
          <ArrowRight size={17} />
        </Button>
        <button
          type="button"
          className="textbtn"
          onClick={() => set(!register)}
        >
          {register ? "J’ai déjà un compte" : "Créer un compte commerçant"}
        </button>
      </form>
    </Modal>
  );
}
function SettingsPage({ data, finish, open, logout }) {
  const { shop, wallets } = data;
  const { run, error, busy } = useTask();
  return (
    <div className="settings">
      <form
        className="panel stack padded"
        onSubmit={(e) => {
          e.preventDefault();
          const a = Object.fromEntries(new FormData(e.target));
          run(async () => {
            await api("shop", "PUT", a);
            await finish("Paramètres enregistrés");
          });
        }}
      >
        <h2>Mon commerce</h2>
        <label>
          Nom de l’établissement
          <input required name="name" defaultValue={shop.name} maxLength={56} />
        </label>
        <label>
          Responsable
          <input
            required
            name="owner"
            defaultValue={shop.owner}
            maxLength={56}
          />
        </label>
        <label>
          Lien du menu ou de la réservation
          <input
            type="url"
            name="booking"
            placeholder="https://…"
            defaultValue={shop.booking}
          />
        </label>
        <label>
          Lien pour donner un avis
          <input
            type="url"
            placeholder="https://…"
            name="review"
            defaultValue={shop.review}
          />
        </label>
        <Notice error={error} />
        <Button disabled={busy} icon={Check}>
          Enregistrer
        </Button>
      </form>
      <div className="stack">
        <section className="panel stack padded">
          <h2>Mon compte</h2>
          {shop.demo ? (
            <>
              <p>
                Vous explorez une démonstration privée de 24 h avec des données
                fictives. Créez un espace pour vos vrais clients.
              </p>
              <Button onClick={() => open("register")}>Créer mon espace</Button>
              <Button variant="light" onClick={() => open("login")}>
                Se connecter
              </Button>
            </>
          ) : (
            <>
              <p>{shop.email}</p>
              <Button variant="light" icon={LogOut} onClick={logout}>
                Se déconnecter
              </Button>
            </>
          )}
        </section>
        <section className="panel stack padded">
          <h2>Cartes mobiles</h2>
          <div className="row">
            Carte web <b>Active</b>
          </div>
          {["apple", "google"].map((k) => (
            <div className="row" key={k}>
              {k === "apple" ? "Apple" : "Google"} Wallet{" "}
              <small>{wallets[k] ? "Configuré" : "Non configuré"}</small>
            </div>
          ))}
          <p>
            Les portefeuilles natifs nécessitent les clés de l’émetteur sur le
            serveur.
          </p>
        </section>
      </div>
    </div>
  );
}
function Help() {
  return (
    <div className="panel padded stack faq">
      <h2>Utiliser CardApp</h2>
      {[
        [
          "Comment commencer ?",
          "Depuis le sélecteur de commerce, créez un compte. Dans Mes cartes, définissez la récompense et le nombre de tampons ou de points nécessaires. Le barème est fixe dès la première inscription.",
        ],
        [
          "Comment inscrire un client ?",
          "Cliquez sur Partager sous votre carte. Affichez ou imprimez le QR code d’inscription. Une fois inscrit, le client doit sauvegarder son lien personnel. Pour une utilisation sur d’autres téléphones, le site doit être accessible en HTTPS.",
        ],
        [
          "Comment créditer une visite ?",
          "Cliquez sur Scanner puis visez le code personnel du client. Vérifiez le nom et validez l’ajout. Sans caméra, saisissez son code ou son nom. Une seule visite est comptée par crédit, quel que soit le nombre de points.",
        ],
        [
          "Comment remettre une récompense ?",
          "Lorsque le seuil est atteint, cliquez sur Récompenser dans la fiche client. La confirmation déduit le montant du seuil et conserve les points excédentaires.",
        ],
        [
          "Comment récupérer une carte perdue ?",
          "Dans Clients, recherchez la personne et ouvrez sa fiche. Vérifiez son identité avant de lui transmettre son lien personnel. Ce lien permet aussi de supprimer la carte.",
        ],
        [
          "Que mesurent les statistiques ?",
          "Les compteurs mesurent les inscriptions, les crédits de fidélité et les récompenses remises pendant la période glissante choisie. Les variations comparent avec la période précédente de même durée. Le graphique regroupe les événements par tranches de 24 heures.",
        ],
        [
          "Comment fonctionne une campagne ?",
          "Le message est publié sur la page web des membres de la carte choisie pendant la durée indiquée. Aucun SMS ou e-mail n’est envoyé.",
        ],
      ].map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
function Workspace({ data, refresh }) {
  const { shop, cards, campaigns, people } = data;
  const current = () =>
    Object.hasOwn(pages, location.hash.slice(1))
      ? location.hash.slice(1)
      : "home";
  const [page, setPage] = useState(current),
    [side, toggle] = useState(false),
    [days, period] = useState(30),
    [modal, show] = useState(null),
    [toast, say] = useState("");
  const open = (type, id) => {
    toggle(false);
    if (type === "scan") refresh();
    show({ type, id });
  };
  const close = () => show(null);
  function nav(p) {
    go(p);
    toggle(false);
    close();
  }
  useEffect(() => {
    const change = () => {
      setPage(current());
      toggle(false);
      close();
      window.scrollTo(0, 0);
    };
    const focus = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("focus", focus);
    const tid = setInterval(focus, 30000);
    return () => {
      clearInterval(tid);
      window.removeEventListener("hashchange", change);
      window.removeEventListener("focus", focus);
    };
  }, []);
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => say(""), 3200);
      return () => clearTimeout(id);
    }
  }, [toast]);
  async function finish(message, next = null) {
    await refresh();
    show(next);
    say(message);
  }
  async function logout() {
    await api("logout", "POST");
    location.href = "/";
  }
  function item(k) {
    const [label, Icon] = pages[k];
    return (
      <button
        key={k}
        className={"navitem " + (k === page ? "selected" : "")}
        onClick={() => nav(k)}
      >
        <Icon size={20} />
        {label}
      </button>
    );
  }
  const props = { data, open, close, finish, refresh };
  const card = cards.find((c) => c.id === modal?.id);
  const m = people.get(modal?.id);
  return (
    <div className={"app " + (side ? "show-side" : "")}>
      {side && (
        <button
          className="scrim"
          onClick={() => toggle(false)}
          aria-label="Fermer le menu"
        />
      )}
      <aside>
        <div className="row brandrow">
          <Brand />
          <IconButton title="Fermer" icon={X} onClick={() => toggle(false)} />
        </div>
        <button className="shop" onClick={() => open("account")}>
          <span className="shopicon">
            {shop.demo ? <Coffee size={20} /> : <Store size={20} />}
          </span>
          <span>
            {shop.name}
            <small>{shop.demo ? "Espace démo" : "Mon commerce"}</small>
          </span>
          <ChevronsUpDown size={16} />
        </button>
        <nav>{Object.keys(pages).slice(0, 5).map(item)}</nav>
        <nav className="bottomnav">
          {item("settings")}
          {item("help")}
        </nav>
        <button className="profile" onClick={() => open("account")}>
          {shop.demo ? (
            <img alt="" src="/avatar.svg" />
          ) : (
            <Avatar name={shop.owner} />
          )}
          <span>
            {shop.owner}
            <small>Administrateur</small>
          </span>
          <ChevronDown size={16} />
        </button>
      </aside>
      <main className="main">
        <div className="mobile-top">
          <IconButton title="Menu" icon={Menu} onClick={() => toggle(true)} />
          <Brand />
          <button onClick={() => open("account")}>
            <Avatar name={shop.owner} />
          </button>
        </div>
        <header className="row pagehead">
          <h1>{pages[page][0]}</h1>
          <div className="inline head-actions">
            {page === "home" && (
              <Select
                icon={CalendarDays}
                value={days}
                label="Période"
                onChange={(v) => period(Number(v))}
                options={[
                  [7, "7 derniers jours"],
                  [30, "30 derniers jours"],
                  [90, "90 derniers jours"],
                ]}
              />
            )}
            {["home", "activity", "clients"].includes(page) && (
              <Button icon={ScanLine} onClick={() => open("scan")}>
                Scanner<span className="scan-extra"> une carte</span>
              </Button>
            )}
            {page === "cards" && (
              <Button icon={Plus} onClick={() => open("edit")}>
                Créer une carte
              </Button>
            )}
            {page === "campaigns" && (
              <Button
                icon={Plus}
                disabled={!cards.length}
                onClick={() => open("campaign")}
              >
                Nouvelle campagne
              </Button>
            )}
          </div>
        </header>
        {page === "home" && <Overview {...props} days={days} go={nav} />}
        {page === "cards" &&
          (cards.length ? (
            <div className="card-grid">
              {cards.map((c) => (
                <CardBox key={c.id} card={c} open={open} />
              ))}
            </div>
          ) : (
            <Overview {...props} days={days} />
          ))}
        {["clients", "activity"].includes(page) && (
          <Records key={page} {...props} clients={page === "clients"} />
        )}
        {page === "settings" && <SettingsPage {...props} logout={logout} />}
        {page === "help" && <Help />}
        {page === "campaigns" &&
          (campaigns.length ? (
            <div className="card-grid">
              {campaigns.map((c) => (
                <section className="panel stack padded" key={c.id}>
                  <small>
                    {cards.find((a) => a.id === c.card)?.title} ·{" "}
                    {c.until > Date.now()
                      ? "Jusqu’au " + date(c.until)
                      : "Terminée"}
                  </small>
                  <h2>{c.title}</h2>
                  <p>{c.message}</p>
                  <small>
                    {c.inactive
                      ? "Après " + c.inactive + " jours sans visite"
                      : "Tous les membres"}
                  </small>
                  <Button
                    variant="light"
                    icon={Trash2}
                    onClick={async () => {
                      if (confirm("Retirer cette campagne ?")) {
                        try {
                          await api("campaigns/" + c.id, "DELETE");
                          await finish("Campagne retirée");
                        } catch (e) {
                          say(e.message);
                        }
                      }
                    }}
                  >
                    Retirer
                  </Button>
                </section>
              ))}
            </div>
          ) : (
            <div className="panel">
              <Empty>
                <Megaphone size={34} />
                <h2>Aucune campagne</h2>
                <p>
                  {cards.length
                    ? "Publiez une offre temporaire sur les cartes web de vos clients."
                    : "Créez une carte pour publier une offre."}
                </p>
              </Empty>
            </div>
          ))}
      </main>
      {modal?.type === "account" && (
        <Modal title={shop.name} close={close}>
          <div className="stack">
            {shop.demo ? (
              <>
                <p>
                  Explorez l’espace de démonstration pendant 24 h avec des
                  informations fictives, ou utilisez votre propre commerce.
                </p>
                <Button icon={UserRoundPlus} onClick={() => open("register")}>
                  Créer mon espace
                </Button>
                <Button variant="light" onClick={() => open("login")}>
                  Se connecter
                </Button>
              </>
            ) : (
              <Button icon={LogOut} variant="light" onClick={logout}>
                Se déconnecter
              </Button>
            )}
            <button className="textbtn" onClick={() => nav("settings")}>
              Paramètres du commerce
            </button>
          </div>
        </Modal>
      )}
      {["login", "register"].includes(modal?.type) && (
        <Auth signup={modal.type === "register"} {...props} />
      )}
      {modal?.type === "edit" && <Editor {...props} card={card} />}
      {modal?.type === "share" && card && <Share {...props} card={card} />}
      {modal?.type === "scan" && <Scanner {...props} />}
      {modal?.type === "member" && m && <Member {...props} member={m} />}
      {modal?.type === "campaign" && <Campaign {...props} />}
      {toast && (
        <div role="status" className="toast">
          <Check size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
function Merchant() {
  const [data, set] = useState(null),
    [error, fail] = useState("");
  async function refresh() {
    try {
      const result = await api("dashboard");
      const recent = new Map();
      for (const e of result.events)
        if (e.type === "visit" && !recent.has(e.member))
          recent.set(e.member, e.time);
      for (const m of result.members) m.last = recent.get(m.id) || m.joined;
      result.people = new Map(result.members.map((m) => [m.id, m]));
      set(result);
      fail("");
    } catch (e) {
      fail(
        e.status === 401
          ? "Session expirée. Autorisez les cookies et rechargez la page."
          : e.message,
      );
    }
  }
  useEffect(() => {
    api("demo", "POST")
      .then(refresh)
      .catch((e) => fail(e.message));
  }, []);
  if (error)
    return (
      <main className="customer stack">
        <Notice error={error} />
        <Button onClick={() => location.reload()}>Réessayer</Button>
      </main>
    );
  return data ? (
    <Workspace key={data.shop.email || "demo"} data={data} refresh={refresh} />
  ) : (
    <Spinner />
  );
}
const route = location.pathname.match(/^\/(rejoindre|carte)\/([\w-]+)$/);
createRoot(document.getElementById("root")).render(
  route ? (
    <Customer join={route[1] === "rejoindre"} id={route[2]} />
  ) : (
    <Merchant />
  ),
);
