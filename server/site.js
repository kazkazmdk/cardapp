import {
  observatoryPreview,
  addObservatory,
  comparison,
  observatoryCsv,
  relatedSector,
} from "./observatoire.js";
import { publicOrigin } from "./config.js";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Menu,
  ChevronDown,
  Play,
  Scissors,
  Coffee,
  Pizza,
  Croissant,
  Flower2,
  Utensils,
  Gift,
  Star,
  Search,
  Plus,
} from "lucide-react";
import { metiers } from "./content/metiers.js";
import { guides } from "./content/guides.js";
import { campaigns } from "./content/campaigns.js";
import { tools } from "./content/tools.js";
import { features, faq } from "./content/common.js";
import { billingEnabled as configuredBilling } from "./billing.js";
const billingEnabled =
  configuredBilling || process.env.CARDAPP_STATIC_BILLING === "yes";

const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (component, size = 19) =>
  renderToStaticMarkup(
    createElement(component, { size, strokeWidth: 1.9, "aria-hidden": true }),
  );
const arrow = icon(ArrowRight),
  go = icon(ArrowUpRight);
const cta = (txt = "Créer ma carte", path = "/inscription") =>
  `<a class="action" href="${path}">${txt}${arrow}</a>`;
const brand = `<a class="wordmark" href="/" aria-label="Accueil CardApp"><img src="/mark.svg" height="39" width="42" alt="">CardApp</a>`;
const links = (a) =>
  a.map(([name, url]) => `<a href="${url}">${name}</a>`).join("");
const product = [
  ["Fonctionnalités", "/fonctionnalites"],
  ["Démo interactive", "/demo"],
  ["Modèles de campagne", "/campagnes"],
];
const sectors = metiers
  .slice(0, 6)
  .map((m) => [m.label, "/metiers/" + m.slug])
  .concat([["Tous les métiers", "/metiers"]]);
const resources = [
  ["Observatoire local", "/observatoire"],
  ["Guides pratiques", "/guides"],
  ["Calculateurs", "/outils"],
  ["Centre d’aide", "/aide"],
];
const menu = (label, list) =>
  `<details class="nav-drop"><summary>${label} ${icon(ChevronDown, 15)}</summary><div>${links(list)}</div></details>`;
const header = `<header class="wrap top">${brand}
<button id="burger" aria-controls="nav" aria-expanded="false" aria-label="Menu">${icon(Menu, 25)}</button>
<nav id="nav" aria-label="Navigation principale">
${menu("Produit", product)}${menu("Métiers", sectors)}<a href="/tarifs">Tarifs</a>${menu("Ressources", resources)}
<div class="account"><a href="/connexion" data-session>Connexion</a><a href="/inscription" class="action small">Créer ma carte ${go}</a></div>
</nav></header>`;
const footer = `<footer><div class="wrap"><div class="footgrid"><div>${brand}<p>La carte de fidélité digitale<br>des commerces de quartier.</p></div><div><b>CardApp</b>${links([...product, ["Tarifs", "/tarifs"]])}</div><div><b>Métiers</b>${links([...sectors.slice(0, 3), sectors.at(-1)])}</div><div><b>Ressources</b>${links([...resources, ["Confidentialité", "/confidentialite"], ["Mentions légales", "/mentions-legales"], ["Conditions", "/conditions"]])}</div></div><div class="copyright">© ${new Date().getFullYear()} CardApp <a href="#haut">Retour en haut ↑</a></div></div></footer>`;
const stamp = `<svg class="seal" viewBox="0 0 130 130" aria-hidden="true">
<defs><path id="circle" d="M65,65m-47,0a47,47 0 1,1 94,0a47,47 0 1,1 -94,0"/></defs>
<circle fill="#e1fb74" cx="65" cy="65" r="64"/>
<text font-size="12" font-weight="830" letter-spacing="1.25"><textPath href="#circle" startOffset="0" textLength="293">SANS APPLI À INSTALLER • SANS APPLI À INSTALLER • </textPath></text>
<g fill="none" stroke="#151718" stroke-width="3.5" stroke-linecap="round" transform="rotate(-10 65 65)"><path d="M54 49v10m21-10v10M42 70Q64 103 88 70m-49 2 6-5m40 0 6 5"/></g></svg>`;
const professions = [
  ["Cafés", "cafes", Coffee],
  ["Restaurants", "restaurants", Utensils],
  ["Barbiers", "barbiers", Scissors],
  ["Boulangeries", "boulangeries", Croissant],
  ["Instituts", "instituts-de-beaute", Flower2],
  ["Pizzerias", "pizzerias", Pizza],
];
const questions = (items = faq) =>
  items
    .map(
      ([q, a]) =>
        `<details class="qa"><summary>${q} ${icon(Plus, 21)}</summary><p>${a}</p></details>`,
    )
    .join("");
const faqBlock = `<section class="wrap two-section"><h2>Questions<br><em>fréquentes.</em></h2><div>${questions(faq.slice(0, 4))}<a class="more" href="/aide">Toutes les réponses ${arrow}</a></div></section>`;
const callout = `<section class="wrap closer"><h2>À votre <em>tour.</em></h2>${cta("Créer ma carte gratuitement")}</section>`;
const shades = {
  coffee: "#2543ed",
  flower: "#a6265d",
  pizza: "#be3c1f",
  gift: "#137568",
  scissors: "#212329",
  star: "#173da7",
};
const samples = [
  ["Café", "Maison Moka", "cafes"],
  ["Barbier", "La Belle Lame", "barbiers"],
  ["Pizzeria", "Ciao Roma", "pizzerias"],
].map(([label, title, key]) => {
  const { symbol, goal, reward } = metiers.find((m) => m.slug === key);
  return [label, title, symbol, shades[symbol], goal, reward, key];
});
function visualCard(title, symbol, color, goal, reward) {
  const art = { coffee: "moka", scissors: "scissors", pizza: "pizza" }[symbol];
  const graphic = art
    ? `<img src="/${art}.svg" alt="">`
    : icon(symbol === "star" ? Star : symbol === "flower" ? Flower2 : Gift, 82);
  return `<div class="sample" style="--tone:${color}"><div><strong>${esc(title)}</strong><small>Carte de fidélité</small></div>${graphic}<div class="dots" style="--goal:${goal}">${Array.from({ length: goal }, (_, i) => `<i class="${i < Math.ceil(goal * 0.6) ? "done" : ""}">${icon(i === goal - 1 ? Gift : Check)}</i>`).join("")}</div><span>${esc(reward)} après ${goal} visites</span></div>`;
}
const home = `<section class="wrap hero">
<div class="intro"><h1>Faites de vos<br>clients des<br><em>habitués.<svg viewBox="0 0 340 30" preserveAspectRatio="none" aria-hidden="true"><path d="M5 24Q141 -1 334 10M30 27Q155 8 268 13" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></em></h1>
<p>Créez une carte de fidélité digitale à votre image. Vos clients scannent, cumulent des tampons et reviennent pour leur récompense.</p>
<div class="heroactions">${cta("Créer ma carte")}<a class="action alt" href="/demo">${icon(Play, 17)}Voir la démo</a></div>
<div class="note">${icon(Check, 16)} Gratuit pour commencer <i></i>${icon(Check, 16)} Sans carte bancaire</div></div>
<figure><img src="/maison-moka.webp" width="1254" height="1254" fetchpriority="high" alt="Carte de fidélité digitale Maison Moka sur un téléphone au comptoir du café">${stamp}</figure></section>
<div class="ribbon"><div class="wrap">${professions.map(([name, key, Icon]) => `<a href="/metiers/${key}">${icon(Icon, 27)}${name}</a>`).join("")}</div></div>
<section class="wrap two-section showcase" id="modeles">
<div><span class="over">LA CARTE</span><h2>Votre commerce,<br><em>vos règles.</em></h2>
<p>Choisissez une récompense qui donne envie de revenir. Ajustez le nombre de passages, ajoutez votre logo et partagez votre QR au comptoir.</p>
<div class="tabs">${samples.map(([label], i) => `<button data-choose="${i}" aria-pressed="${i === 0}">${label}</button>`).join("")}</div><a class="more" href="/metiers">Explorer les 36 métiers ${arrow}</a></div>
<div class="swaps">${samples.map(([label, title, symbol, color, n, r, key], i) => `<div data-example="${i}" ${i ? "hidden" : ""}>${visualCard(title, symbol, color, n, r)}<a class="more" href="/inscription?modele=${key}">Utiliser ce modèle ${arrow}</a></div>`).join("")}</div></section>
<div class="dark"><section class="wrap how"><h2>Du premier scan<br>au <em>prochain café.</em></h2>
<div class="steps">${[
  [
    "Invitez",
    "Montrez le QR d’inscription. Un prénom ou un pseudo suffit pour recevoir la carte dans son navigateur.",
  ],
  [
    "Tamponnez",
    "À chaque passage, scannez la carte personnelle du client et validez le crédit depuis votre téléphone.",
  ],
  [
    "Récompensez",
    "Quand la carte est pleine, remettez le cadeau et confirmez en caisse. Les crédits restants sont conservés.",
  ],
]
  .map(
    ([label, p], i) =>
      `<article><b>0${i + 1}</b><h3>${label}</h3><p>${p}</p></article>`,
  )
  .join(
    "",
  )}</div>${cta("Essayer le parcours", "/demo")}</section></div>${observatoryPreview()}${faqBlock}${callout}`;
const head = (tag, title, desc) =>
  `<section class="pagehead"><span class="over">${tag}</span><h1>${title}</h1><p>${desc}</p></section>`;
const more = (label, path) =>
  `<a href="${path}" class="more">${label} ${arrow}</a>`;
const price = (name, note, cost, list, href, action) =>
  `<article><h2>${name}</h2><p>${note}</p><div class="price">${cost} € <small>${cost ? "HT " : ""}/ mois</small></div><ul>${list.map((t) => `<li>${icon(Check)}${t}</li>`).join("")}</ul>${cta(action, href)}</article>`;
const pricing = `<div class="wrap">${head("TARIFS", "Commencez <em>gratuitement.</em>", billingEnabled ? "Un premier programme gratuit. Passez à Pro si vous avez besoin de plusieurs cartes ou d’offres ciblées." : "Créez votre carte, accueillez vos clients et suivez leurs visites. Aucun paiement à renseigner.")}
<div class="prices">${price(billingEnabled ? "Découverte" : "CardApp", "Pour les commerces de proximité", 0, [billingEnabled ? "Une carte personnalisée" : "Cartes personnalisées à volonté", "Tampons ou points, QR à imprimer", "Récompenses et historique", "Statistiques et export CSV", billingEnabled ? "Offres pour tous les membres" : "Campagnes et ciblage par inactivité"], "/inscription", "Créer mon espace")}
${billingEnabled ? price("Pro", "Pour aller plus loin", 19, ["Tout le programme Découverte", "Plusieurs cartes par commerce", "Offres après 7 à 60 jours d’absence", "Gestion de l’abonnement dans votre espace"], "/inscription?offre=pro", "Choisir Pro") : ""}</div></div>${faqBlock}`;
const collection = [
  [
    "metiers",
    "Métiers",
    "Des cartes pour chaque <em>métier.</em>",
    "Choisissez votre activité pour découvrir un exemple de carte, ses règles au comptoir et un avantage à adapter.",
    metiers,
  ],
  [
    "guides",
    "Guides",
    "Les guides du <em>comptoir.</em>",
    "Des conseils pour construire votre programme de fidélité, former une équipe et mesurer ce que vos clients font après leur première visite.",
    guides,
  ],
  [
    "campagnes",
    "Campagnes",
    "Un message au <em>bon moment.</em>",
    "Vingt exemples de campagnes de fidélité à personnaliser. Les annonces apparaissent sur la carte web des clients concernés.",
    campaigns,
  ],
  [
    "outils",
    "Calculateurs",
    "Faites vos <em>calculs.</em>",
    "Testez un objectif de tampons, un budget cadeaux ou une hypothèse de rentabilité avant de lancer votre programme.",
    tools,
  ],
];
const load = (base, items) =>
  items
    .map(
      (x) =>
        `<a href="/${base}/${x.slug}"><strong>${x.label}</strong>${go}</a>`,
    )
    .join("");
const catalogue = (base, items) =>
  `<div class="catalogue">${load(base, items)}</div>`;
const formula = (t) =>
  `<form class="calc" data-tool="${t.slug}">${t.fields.map(([label, value], i) => `<label>${label}<input required type="number" step="${label.includes("€") || label.includes("%") ? "0.01" : "1"}" min="0" max="${label.includes("%") ? "100" : "100000000"}" value="${value}" name="x${i}"></label>`).join("")}<output aria-live="polite"></output><button type="reset">Rétablir l’exemple</button></form>`;
const section = (heading, body) => `<h2>${heading}</h2><p>${body}</p>`;
function article(base, name, x, others) {
  const lead = `<div class="wrap story"><nav aria-label="Fil d’Ariane"><a href="/">Accueil</a> / <a href="/${base}">${name}</a></nav><h1>${x.title}</h1><div class="story-grid"><article>`;
  let main, aside;
  if (base === "metiers") {
    main = `<p class="lead">${x.intro}</p>${section("Au comptoir", x.routine)}${section("Bien régler l’offre", x.conseil)}${section("Le piège à éviter", x.erreur)}${section(x.question, x.reponse)}${more("Calculer le coût des cadeaux", "/outils/budget-cadeaux")}${relatedSector(x.slug)}`;
    aside = `${visualCard(x.label, x.symbol, shades[x.symbol], x.goal, x.reward)}<p>Modèle à personnaliser avec votre nom et vos couleurs.</p>${cta("Utiliser ce modèle", "/inscription?modele=" + x.slug)}`;
  } else if (base === "guides") {
    main = `<p class="lead">${x.intro}</p>${x.sections.map(([t, p]) => section(t, p)).join("")}<blockquote>${x.exemple}</blockquote>${section(x.question, x.reponse)}`;
    aside = `<h3>À essayer en boutique</h3><p>Simulez les passages et les récompenses dans l’espace de démonstration de Maison Moka.</p>${cta("Explorer la démo", "/demo")}${more("Faire une simulation", "/outils")}`;
  } else if (base === "campagnes") {
    main = `<p class="lead">${x.setup}</p>${section("Pendant la campagne", x.inactive ? "Sélectionnez les clients dont le dernier passage ou l’inscription remonte à au moins " + x.inactive + " jours. L’annonce disparaît après leur prochaine visite créditée." : "Affichez cette offre sur la carte web de tous les membres du programme concerné. Vérifiez les conditions de l’offre depuis un téléphone avant de l’annoncer en boutique.")}
 ${section("Comment évaluer votre essai", x.measure)}${more("Lire les guides pratiques", "/guides")}`;
    aside = `<span class="over">MESSAGE À ADAPTER · ${x.days} JOURS</span><h3>${x.label}</h3><p data-message>${x.message}</p><button class="action" data-copy>Copier le texte</button>${more("Préparer cette campagne", "/inscription?campagne=" + x.slug)}`;
  } else {
    main = `<p class="lead">${x.description}</p>${section("Méthode", x.formula)}<blockquote>${x.exemple}</blockquote>${more("Voir les modèles par métier", "/metiers")}`;
    aside = formula(x);
  }
  return (
    lead +
    main +
    `</article><aside>${aside}</aside></div><h2>À découvrir aussi</h2>${catalogue(base, others)}</div>${callout}`
  );
}
const field = (key) =>
  esc(process.env[key]?.trim() || "À renseigner avant ouverture");
const legal = `<div class="wrap story"><h1>Mentions légales</h1><article>
${section("Éditeur", field("PUBLISHER_NAME") + "<br>" + field("PUBLISHER_REGISTER") + "<br>" + field("PUBLISHER_ADDRESS"))}
${section("Direction de la publication", field("PUBLISHER_DIRECTOR"))}
${section("Nous contacter", field("CONTACT_EMAIL") + "<br>" + field("PUBLISHER_PHONE"))}
${section("Hébergement", "Cloudflare assure la diffusion du site. " + field("HOST_DETAILS"))}
</article></div>`;
const terms = `<div class="wrap story"><h1>Conditions d’utilisation</h1><article>
${section("Objet", "CardApp permet aux professionnels de proposer un programme de fidélité dans leur commerce. Le responsable choisit le barème, décrit les conditions de l’offre et remet les récompenses promises à ses clients. Il assure l’exactitude des informations affichées.")}
${section("Accès", "Le responsable protège ses identifiants, conserve son code de secours et attribue un accès individuel à chaque employé de caisse. Toute tentative d’accès aux données d’un autre commerce, de fraude ou d’envoi de contenus illicites est interdite. La démo est réservée à des essais fictifs.")}
${section("Données des clients", "Le commerce informe ses clients, limite les informations demandées et protège ses exports. Il traite les demandes de correction et d’effacement. Le lien et le QR code sont personnels. En cas de perte, contactez le commerce pour les remplacer.")}
${section("Service et résiliation", 'Les fonctionnalités disponibles figurent sur la <a href="/tarifs">page des tarifs</a>. Si vous avez souscrit un abonnement, résiliez-le depuis la facturation avant de supprimer votre espace. La suppression du compte efface les cartes associées. Prévenez les clients et honorez les récompenses en cours avant la fermeture.')}
${section("Assistance et réclamations", field("CONTACT_EMAIL"))}
</article></div>`;
const privacy = `<div class="wrap story"><h1>Vos données dans CardApp</h1><article>
${section("Responsabilités", field("PUBLISHER_NAME") + " gère les comptes professionnels pour exécuter le contrat, sécurise les accès dans son intérêt légitime et respecte ses obligations comptables. Chaque commerce est responsable du programme qu’il vous propose. CardApp traite les informations des cartes pour son compte, pour gérer votre adhésion, comptabiliser vos visites et délivrer les avantages convenus.")}
${section("Carte de fidélité", "Un prénom ou un pseudo est nécessaire. L’e-mail est facultatif. Le commerce accède à votre fiche, à votre code, au solde et à l’historique des opérations. Il peut exporter les informations de ses membres. Les campagnes apparaissent sur la carte web, sans envoi publicitaire par e-mail.")}
${section("Lien et suppression", "Votre lien personnel donne accès à la carte. Gardez-le privé. Si vous activez la mémorisation, le navigateur conserve un identifiant privé pour retrouver votre carte depuis l’affiche du magasin. Pour le retirer, ouvrez « Conserver ma carte » puis « Oublier sur cet appareil ». Pensez aussi aux favoris et à l’historique sur un appareil partagé. Un cookie de sécurité valable 180 jours permet de supprimer la fiche et ses opérations depuis le navigateur d’inscription. Sans ce cookie, demandez la suppression au commerçant. Celui-ci peut aussi invalider le lien et le QR code. Pour les données déjà exportées ou une correction, contactez le commerce auprès duquel vous vous êtes inscrit.")}
${section("Sessions", "Le cookie du commerçant conserve sa connexion pendant 30 jours ou jusqu’à la déconnexion. La session de caisse dure 8 heures. Les démos utilisent une session de 24 heures. Les comptes et cartes persistent jusqu’à leur suppression. Les sauvegardes locales font l’objet d’une rotation quotidienne sur sept jours. Les images du scanner sont traitées sur votre appareil.")}
${section("Destinataires et droits", "Le responsable peut exporter les fiches. Le personnel de caisse voit les informations nécessaires au passage sur présentation du code. Les prestataires d’hébergement assurent la diffusion et le stockage. Resend traite les e-mails de vérification des comptes professionnels. Les codes expirent après 10 minutes. Pour exercer vos droits d’accès, de rectification, de suppression, de limitation, de portabilité ou d’opposition selon votre situation, contactez le commerce pour votre carte ou l’éditeur pour votre compte professionnel à l’adresse " + field("CONTACT_EMAIL") + ". Vous pouvez adresser une réclamation à la CNIL.")}
${section("Services facultatifs", "Le choix d’un portefeuille mobile transmet les informations du pass à son opérateur. Si le paiement en ligne est activé, Stripe traite les informations de facturation lors de la souscription. La suppression de la carte web ne supprime pas sa copie sur votre appareil.")}
</article></div>`;
const pages = new Map();
function add(path, title, description, html, topic, group) {
  if (pages.has(path)) throw Error("Adresse publique dupliquée " + path);
  pages.set(path, { title, description, html, topic, group });
}
add(
  "/",
  "Carte de fidélité digitale pour les commerçants",
  "Créez une carte de fidélité digitale à tampons ou à points. Inscription par QR, suivi des visites et récompenses sur mobile, sans application à installer.",
  home,
);
add(
  "/tarifs",
  "Tarifs des cartes de fidélité",
  "Découvrez les conditions de création de votre carte CardApp, les fonctionnalités incluses et les options de votre commerce.",
  pricing,
);
add(
  "/fonctionnalites",
  "Fonctionnalités de votre carte de fidélité",
  "Découvrez le parcours du premier scan à la récompense et la gestion du fichier clients, des statistiques et des offres en boutique.",
  `<div class="wrap">${head("PRODUIT", "Ce qui se passe <em>en boutique.</em>", "Une seule interface pour gérer le passage en caisse et retrouver vos habitués.")}${features.map(([h, p, l, u], i) => `<article class="feature-row"><b>0${i + 1}</b><h2>${h}</h2><div><p>${p}</p>${more(l, u)}</div></article>`).join("")}</div>${callout}`,
);
add(
  "/aide",
  "Centre d’aide pour les commerces et leurs clients",
  "Retrouvez une carte, corrigez votre programme, récupérez votre compte et découvrez le fonctionnement du scanner CardApp.",
  `<div class="wrap faq">${head("AIDE", "Besoin d’un <em>coup de main ?</em>", "Les réponses aux questions des commerçants et de leurs clients.")}${questions()}</div>${callout}`,
);
for (const [base, name, heading, description, items] of collection) {
  add(
    "/" + base,
    name + " · Fidélité des commerces de proximité",
    description,
    `<div class="wrap">${head(name, heading, description)}<label class="find">${icon(Search)}<input type="search" placeholder="Rechercher dans cette rubrique" aria-label="Rechercher dans cette rubrique"></label>${catalogue(base, items)}<p id="none" hidden>Aucun résultat. Essayez un autre mot.</p></div>${callout}`,
  );
  items.forEach((x, i) => {
    const next = [...items.slice(i + 1), ...items.slice(0, i)].slice(0, 3);
    add(
      "/" + base + "/" + x.slug,
      x.title,
      x.description,
      article(base, name, x, next),
      x,
      { base, name },
    );
  });
}
addObservatory(add);
export const publicPaths = Array.from(pages.keys());
const authPaths = [
  "/app",
  "/demo",
  "/inscription",
  "/connexion",
  "/recuperation",
];
function origin(req) {
  if (publicOrigin) return publicOrigin;
  const host = req.get("host");
  if (/^(localhost|127[.]0[.]0[.]1|\[::1\])(:[0-9]{1,5})?$/i.test(host))
    return req.protocol + "://" + host;
  return "http://localhost:" + req.socket.localPort;
}
function render(req, res, page, indexable) {
  const root = origin(req),
    canonical = root + req.path;
  const { title, description, html, group, topic } = page;
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      url: root + "/",
      name: "CardApp",
      inLanguage: "fr-FR",
    },
  ];
  if (group) {
    schema.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        ["Accueil", "/"],
        [group.name, "/" + group.base],
        [topic.label, req.path],
      ].map(([name, url], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name,
        item: root + url,
      })),
    });
    if (group.base === "guides")
      schema.push({
        "@context": "https://schema.org",
        "@type": "Article",
        headline: title,
        description,
        inLanguage: "fr-FR",
        mainEntityOfPage: canonical,
        author: { "@type": "Organization", name: "CardApp" },
      });
  }
  if (req.path === "/observatoire")
    schema.push({
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: title,
      description,
      url: canonical,
      inLanguage: "fr-FR",
      creator: { "@type": "Organization", name: "CardApp" },
      license: "https://www.etalab.gouv.fr/licence-ouverte-open-licence/",
      isBasedOn:
        "https://github.com/TheMarcoser/france-location-model/blob/8a47a425b560028b2362971ff31d25777f1a4eff/data/raw/SOURCES.md",
      distribution: {
        "@type": "DataDownload",
        encodingFormat: "text/csv",
        contentUrl: root + "/observatoire/donnees.csv",
      },
    });
  const safe = esc(title) + " | CardApp";
  return res
    .type("html")
    .send(
      `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${indexable ? "index,follow" : "noindex"}"><link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}"><meta property="og:locale" content="fr_FR"><meta property="og:type" content="${group?.base === "guides" ? "article" : "website"}"><meta property="og:title" content="${safe}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${root}/maison-moka.webp"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/mark.svg"><link rel="preload" href="/fonts/dm.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/instrument.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/site.css">${req.path.startsWith("/observatoire") ? '<link rel="stylesheet" href="/observatoire.css">' : ""}<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script><script defer src="/site.js"></script></head><body id="haut">${header}<main>${html}</main>${footer}</body></html>`,
    );
}
const csv = observatoryCsv();
export function attachSite(app) {
  app.get("/observatoire/donnees.csv", (req, res) =>
    res
      .set("X-Robots-Tag", "noindex")
      .attachment("cardapp-observatoire-2026.csv")
      .type("text/csv")
      .send(csv),
  );
  app.get("/observatoire/comparer", (req, res, next) => {
    if (!Object.keys(req.query).length) return next();
    const page = pages.get("/observatoire/comparer");
    return render(req, res, { ...page, html: comparison(req.query) }, false);
  });
  app.get("/robots.txt", (req, res) =>
    res.type("text").send(`User-agent: *
Allow: /
Disallow: /api/
Disallow: /carte/
Disallow: /rejoindre/
Sitemap: ${origin(req)}/sitemap.xml
`),
  );
  app.get("/sitemap.xml", (req, res) =>
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${publicPaths.map((path) => `<url><loc>${origin(req)}${path}</loc></url>`).join("")}</urlset>`,
      ),
  );
  for (const [path, title, html] of [
    ["/conditions", "Conditions d’utilisation", terms],
    ["/mentions-legales", "Mentions légales", legal],
  ]) {
    app.get(path, (req, res) =>
      render(
        req,
        res,
        { title, description: title + " du service CardApp.", html },
        false,
      ),
    );
  }
  app.get("/confidentialite", (req, res) =>
    render(
      req,
      res,
      {
        title: "Confidentialité",
        description: "Données du programme de fidélité.",
        html: privacy,
      },
      false,
    ),
  );
  app.get("/pricing", (req, res) => res.redirect(301, "/tarifs"));
  app.get("/modeles.json", (req, res) =>
    res.json({
      metiers: metiers.map(({ slug, label, reward, symbol, goal }) => ({
        slug,
        label,
        reward,
        symbol,
        goal,
      })),
      campaigns: campaigns.map(({ slug, label, message, days, inactive }) => ({
        slug,
        label,
        message,
        days,
        inactive,
      })),
    }),
  );
  app.get("/{*path}", (req, res, next) => {
    const path = req.path;
    if (path !== "/" && path.endsWith("/") && pages.has(path.slice(0, -1)))
      return res.redirect(301, path.slice(0, -1));
    if (pages.has(path)) return render(req, res, pages.get(path), true);
    if (path === "/index.html") return res.redirect(301, "/");
    if (
      authPaths.includes(path) ||
      /^\/(carte|rejoindre)\/[\w-]+$/.test(path)
    ) {
      res.set({
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "private, no-store",
      });
      return next();
    }
    if (
      path.includes(".") ||
      path.startsWith("/@") ||
      path.startsWith("/node_modules/")
    )
      return next();
    return render(
      req,
      res.status(404),
      {
        title: "Page introuvable",
        description: "Page indisponible",
        html: `<div class="wrap">${head("404", "Page introuvable", "Ce lien est incomplet ou la page a changé.")}${cta("Retour à l’accueil", "/")}</div>`,
      },
      false,
    );
  });
}
