import atlas from "./content/observatoire.json" with { type: "json" };
import { metiers } from "./content/metiers.js";

const { national, cities, depts, naf } = atlas;
const base = "/observatoire";
const collator = new Intl.Collator("fr");
const sortedCities = [...cities].sort(
  (a, b) => collator.compare(a.name, b.name) || a.code.localeCompare(b.code),
);
const integer = new Intl.NumberFormat("fr-FR");
const decimal = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const n = (x) => integer.format(x),
  dec = (x) => decimal.format(x);
const pct = (x, y) => (y ? dec((x * 100) / y) + " %" : "—");
const sum = (a) => a.reduce((s, v) => s + v, 0);
const amount = (r, column = 0) => sum(r.stats.map((s) => s[column]));
export const density = (r, x = amount(r)) => (x * 10000) / r.pop;
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const k = Math.floor(sorted.length / 2);
  return (sorted[k] + sorted[sorted.length - 1 - k]) / 2;
};
export function peers(r) {
  return cities
    .filter((x) => x.code !== r.code)
    .sort(
      (a, b) =>
        Math.abs(a.pop - r.pop) - Math.abs(b.pop - r.pop) ||
        a.code.localeCompare(b.code),
    )
    .slice(0, 10);
}
const bpeLabels = [
  "Coiffure",
  "Instituts et ongleries",
  "Hôtels",
  "Salles de remise en forme",
  "Magasins de vêtements",
  "Parfumeries et cosmétiques",
];
const slug = (text) =>
  text
    .toLowerCase()
    .replaceAll("œ", "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const label = (r) => `${r.name} (${r.dep})`;
export const url = (r) =>
  `${base}/${r.leaders ? "departement" : "ville"}/${slug(r.name)}-${r.dep.toLowerCase()}`;
const dept = (r) => depts.find((d) => d.code === r.dep);
const a = (href, text) => `<a href="${href}">${text}</a>`;
const link = (r) => a(url(r), label(r));
const warning = (r) =>
  r.unmatched
    ? `<p class="obs-note">Codes communaux sans correspondance dans le département (${r.dep}) · ${n(r.unmatched)} établissement${r.unmatched > 1 ? "s exclus" : " exclu"} des calculs. Les changements de périmètre communal peuvent affecter les comparaisons.</p>`
    : "";
const sectors = [
  [
    "Restauration traditionnelle",
    "restaurants",
    "Le service du midi et celui du soir n’ont pas toujours la même clientèle. Séparez ces créneaux dans votre relevé de caisse avant de fixer un seuil.",
    "Pendant quatre semaines, notez combien de nouveaux inscrits du midi reviennent déjeuner dans les quatorze jours. Comparez deux semaines complètes d’inscription en leur laissant le même délai.",
    "La restauration rapide relève d’un code séparé. Une même adresse peut proposer plusieurs types de service.",
  ],
  [
    "Restauration rapide",
    "snacks",
    "Une file dense au déjeuner laisse peu de temps pour présenter le programme. Placez le QR avant le retrait de la commande et réservez le crédit à la caisse.",
    "Pour deux services de même durée, relevez les tickets, les inscriptions et le temps d’attente. Testez un emplacement différent du QR sur chaque service.",
    "Les ventes à emporter et certaines activités mobiles partagent cette catégorie. Le nombre d’établissements ne donne pas le nombre de comptoirs accessibles.",
  ],
  [
    "Débits de boissons",
    "cafes",
    "Le code inclut des lieux très différents. Pour un café de quartier, le coût d’une boisson chaude offerte peut être plus facile à maîtriser que celui d’une remise générale.",
    "Comparez les retours du matin sur quatre semaines, à jours ouvrés identiques. Comptez à part les commandes groupées et précisez la règle de crédit.",
    "Le périmètre dépasse les cafés. Une activité de café dans un restaurant ou une boulangerie peut relever d’un autre code.",
  ],
  [
    "Coiffure",
    "salons-de-coiffure",
    "Un client qui revient toutes les six semaines ne voit pas un cadeau à dix passages avant plus d’un an. Ajustez le seuil à votre intervalle réel entre coupes.",
    "Relevez le délai médian entre deux prestations. Essayez un soin court sur les créneaux disponibles et vérifiez le temps de fauteuil consommé par les remises.",
    "Le code 96.02A inclut les barbiers et la coiffure à domicile. Les équipements A501 de la BPE constituent un repère distinct, à ne pas additionner.",
  ],
  [
    "Soins de beauté",
    "instituts-de-beaute",
    "Les rendez-vous d’entretien et les soins occasionnels suivent des rythmes différents. Commencez par la prestation la plus régulière de votre institut.",
    "Pendant deux cycles de rendez-vous, mesurez la part des nouvelles clientes qui reprennent une date. Notez le coût des consommables et le temps de cabine du cadeau.",
    "Les instituts et ongleries A507 de la BPE ont une définition propre. Les données Sirene incluent aussi des activités sans salon ouvert au public.",
  ],
  [
    "Boulangerie et boulangerie-pâtisserie",
    "boulangeries",
    "Les passages sont parfois quotidiens et les montants très variables. Écrivez sur l’affiche si plusieurs achats le même jour valent un seul tampon.",
    "Distinguez le panier du matin de la formule déjeuner. Sur dix jours ouvrés, estimez les cadeaux dus par créneau et comparez leur coût aux marges correspondantes.",
    "Cette activité comprend des boulangeries proposant de la pâtisserie. Le code de pâtisserie seule est traité séparément.",
  ],
  [
    "Pâtisserie",
    "patisseries",
    "Les commandes de fête peuvent masquer le rythme des achats individuels. Séparez les grandes commandes des achats de vitrine pour définir l’avantage.",
    "Comparez sur huit samedis le nombre de visites par membre et le coût matière d’une pièce individuelle. Isolez les semaines de fête avant de modifier le seuil.",
    "Les pâtisseries vendues par des boulangeries ne sont pas toutes classées sous 10.71D. De petits effectifs rendent les pourcentages locaux sensibles à un seul changement.",
  ],
].map(([name, model, advice, trial, scope], i) => ({
  name,
  model,
  advice,
  trial,
  scope,
  i,
  code: naf[i],
  template: metiers.find((m) => m.slug === model),
  path: base + "/activite/" + slug(name),
}));

export function relatedSector(key) {
  const byModel = {
    barbiers: 3,
    ongleries: 4,
    pizzerias: 1,
    "food-trucks": 1,
    sandwicheries: 1,
  };
  const s = sectors.find((x) => x.model === key) ?? sectors[byModel[key]];
  return s
    ? `<p class="obs-related">${a(s.path, "Consulter les chiffres du secteur · " + s.name + " ↗")}</p>`
    : "";
}
const sources = `<section class="obs-credits"><b>Sources et limites</b><p>Calculs CardApp sur des extraits de l’Insee sous Licence Ouverte 2.0, via France Business Location Models. Sirene au 1ᵉʳ mai 2026, équipements BPE 2025 et population du recensement 2023. Les effectifs décrivent l’offre locale. Les visites, les ventes et l’usage de cartes de fidélité restent inconnus.</p><div>${a(base + "/methode", "Méthode et sources ↗")} ${a(base + "/donnees.csv", "Télécharger le CSV ↓")}</div></section>`;
const over = (text) => `<span class="over">${text}</span>`;
const frame = (body, withSources = true) =>
  `<div class="wrap obs"><nav aria-label="Fil d’Ariane">${a("/", "Accueil")} / ${a(base, "Observatoire")} / ${a(base + "/comparer", "Comparer deux villes")}</nav>${body}${withSources ? sources : ""}</div>`;
const facts = (items) =>
  `<dl class="obs-facts">${items.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
const stats = (r) =>
  facts([
    ["Établissements actifs", n(amount(r))],
    ["Pour 10 000 habitants", dec(density(r))],
    ["Déclarés employeurs", pct(amount(r, 1), amount(r))],
    ["Créés sur 12 mois¹", pct(amount(r, 2), amount(r))],
  ]);
const recent = `<p class="obs-note">¹ Créés du 1ᵉʳ mai 2025 au 30 avril 2026 et toujours actifs à la date du stock. Cette part ne mesure ni la croissance nette ni les fermetures.</p>`;
function table(caption, columns, rows) {
  return `<div class="obs-scroll" tabindex="0" role="region" aria-label="${caption}"><table><caption>${caption}</caption><thead><tr>${columns.map((c) => `<th scope="col">${c}</th>`).join("")}</tr></thead><tbody>${rows.map(([name, ...nums]) => `<tr><th scope="row">${name}</th>${nums.map((x) => `<td>${x}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const buttons = (href, txt, other, more) =>
  `<div class="obs-actions"><a class="action" href="${href}">${txt} ↗</a>${other ? a(other, more) : ""}</div>`;
function program(s) {
  const m = s.template;
  return `<aside class="obs-program">${over("Exemple à tester · " + m.label)}<h3>${m.reward} après ${m.goal} visites</h3><p>${s.trial}</p>${buttons("/inscription?modele=" + m.slug, "Utiliser ce modèle", "/metiers/" + m.slug, "Voir la fiche métier")}</aside>`;
}
const grid = (title, body) =>
  `<section class="obs-row"><h2>${title}</h2><div>${body}</div></section>`;
const compare = (l, r) =>
  base + "/comparer?gauche=" + l.code + "&amp;droite=" + r.code;
const groupLinks = (items) => `<div class="obs-links">${items.join("")}</div>`;
function sectorTable(r, peers) {
  const ref = (s) =>
    peers
      ? median(peers.map((x) => density(x, x.stats[s.i][0])))
      : density(national, national.stats[s.i][0]);
  const rows = sectors
    .map((s) => {
      const [count, em, created] = r.stats[s.i];
      return {
        s,
        count,
        em,
        created,
        current: density(r, count),
        benchmark: ref(s),
      };
    })
    .sort((a, b) => b.count - a.count);
  const max = Math.max(...rows.flatMap((x) => [x.current, x.benchmark]));
  const graph = rows
    .map(
      ({ s, current, benchmark, count }) =>
        `<div class="obs-bar"><div>${a(s.path, s.name)} <b>${n(count)}</b></div><div class="obs-line" aria-hidden="true"><i style="width:${(100 * current) / max}%"></i><b style="left:${(100 * benchmark) / max}%"></b></div><span>${dec(current)} <small>/ ${dec(benchmark)}</small></span></div>`,
    )
    .join("");
  const focus = [...rows].sort(
    (a, b) =>
      Math.abs(b.current - b.benchmark) - Math.abs(a.current - a.benchmark),
  )[0];
  const reference = peers
    ? "médiane des 10 communes"
    : "ensemble des 100 départements";
  const intro = `<section class="obs-chart"><h2>Les sept activités <em>en détail.</em></h2><p>Densités pour 10 000 habitants</p><div class="obs-legend"><span>Territoire</span><span>${reference}</span></div>${graph}</section>`;
  const detail = table(
    "Établissements par activité",
    ["Activité", "Actifs", "Employeurs", "Créés sur 12 mois¹"],
    rows.map(({ s, count, em, created }) => [
      s.name,
      n(count),
      n(em),
      n(created),
    ]),
  );
  return { intro, detail, focus };
}
function equipment(r, others) {
  const b = others ? others : [national];
  const rows = bpeLabels
    .map((name, i) => {
      const d = density(r, r.bpe[i]),
        benchmark = median(b.map((x) => density(x, x.bpe[i])));
      return { name, count: r.bpe[i], d, benchmark, delta: d - benchmark };
    })
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const x = rows[0];
  return grid(
    "Les équipements de proximité",
    `<p>Le plus grand écart absolu parmi les six catégories BPE concerne « ${x.name} ». On recense ${n(x.count)} équipement${x.count === 1 ? "" : "s"}, soit ${dec(x.d)} pour 10 000 habitants contre ${dec(x.benchmark)} dans le repère choisi.</p>
 ${table(
   "BPE 2025 · densités pour 10 000 habitants",
   ["Équipement", "Nombre", "Densité", others ? "Médiane des 10" : "Ensemble"],
   rows.map((y) => [y.name, n(y.count), dec(y.d), dec(y.benchmark)]),
 )}
 <p class="obs-note">La BPE recense des équipements selon sa propre nomenclature. Ne cumulez pas ces effectifs avec les établissements Sirene. La présence d’hôtels, par exemple, ne renseigne pas sur leur fréquentation.</p>`,
  );
}
function profile(r) {
  const isDep = !!r.leaders,
    refs = isDep ? null : peers(r),
    { intro, detail, focus } = sectorTable(r, refs);
  const s = focus.s,
    d = isDep ? r : dept(r);
  const peerText = refs
    ? `<details><summary>Quelles sont les dix communes de référence ?</summary><p>Les dix populations les plus proches parmi les 289 autres communes de l’observatoire. Elles vont de ${n(Math.min(...refs.map((x) => x.pop)))} à ${n(Math.max(...refs.map((x) => x.pop)))} habitants. La proximité démographique ne garantit pas des conditions commerciales similaires.</p>${groupLinks(refs.map(link))}</details>`
    : "";
  const top = isDep
    ? `<p>${n(r.covered)} ${r.code === "75" ? "arrondissements" : "communes"} sur ${n(r.count)} comptent au moins un établissement dans ces activités.</p>`
    : `<p>La commune rassemble ${pct(amount(r), amount(d))} des établissements étudiés du département et ${pct(r.pop, d.pop)} de sa population.</p>`;
  const hero = `<div class="obs-title">${over(isDep ? "Département · " + r.code : "Commune · " + d.name + " (" + r.dep + ")")}<h1>${isDep ? "Le commerce en chiffres" : "Commerces et fidélité"}<br><em>${r.name === "Saint-Denis" ? label(r) : r.name}</em></h1>
 <p>${n(amount(r))} établissements actifs dans sept activités pour ${n(r.pop)} habitants. ${isDep ? "Repères départementaux et répartition locale." : "Comparaison avec dix communes selon leur population."}</p>
 ${isDep ? buttons("#repartition", "Voir la répartition", base, "Tous les territoires") : buttons(compare(r, refs[0]), "Comparer deux villes", url(d), "Département · " + d.name)}</div>`;
  const breakdown = isDep ? territoryBreakdown(r) : "";
  return frame(
    hero +
      stats(r) +
      recent +
      breakdown +
      intro +
      peerText +
      grid(
        "Ce qui distingue le territoire",
        `<p>Le plus grand écart de densité en valeur absolue concerne l’activité « <strong>${s.name}</strong> ». On compte ${dec(focus.current)} établissements pour 10 000 habitants contre ${dec(focus.benchmark)} pour le repère. Sur ${n(focus.count)} établissements de cette activité, ${n(focus.em)} sont déclarés employeurs.</p>${top}${detail}${warning(d)}`,
      ) +
      equipment(r, refs) +
      grid(
        "Une piste pour votre carte",
        `<p>${s.advice}</p><p>Vérifiez cette piste sur vos propres tickets. Une densité élevée peut aussi refléter les déplacements ou le tourisme.</p>${program(s)}`,
      ) +
      groupLinks([
        a(s.path, "Analyse · " + s.name),
        a("/outils/rentabilite", "Calcul de rentabilité"),
        a(base, "Autres territoires"),
      ]),
  );
}
function territoryBreakdown(r) {
  const leaders = r.leaders,
    topShare = pct(sum(leaders.map((x) => x.value)), amount(r));
  const local = sortedCities.filter((x) => x.dep === r.code);
  return `<div id="repartition">${grid(
    "Où se concentre l’offre ?",
    `<p>Les cinq ${r.code === "75" ? "arrondissements les mieux classés" : "communes les mieux classées"} regroupent <strong>${topShare}</strong> des établissements recensés dans les sept activités.</p>
 ${table(
   "Les cinq premiers territoires en nombre d’établissements",
   ["Territoire", "Population", "Actifs", "Pour 10 000"],
   leaders.map((l) => [
     l.name,
     n(l.pop),
     n(l.value),
     l.pop ? dec(density(l, l.value)) : "—",
   ]),
 )}
 <h3>Fiches communales disponibles</h3>${groupLinks(local.map(link))}`,
  )}</div>`;
}

function activity(s) {
  const { i, code, name } = s,
    [count, em, created] = national.stats[i];
  const byArea = depts.map((d) => ({
    ...d,
    nb: d.stats[i][0],
    density: density(d, d.stats[i][0]),
  }));
  const highest = [...byArea].sort((a, b) => b.density - a.density);
  const largest = [...byArea].sort((a, b) => b.nb - a.nb);
  const ranking = (title, rows) =>
    table(
      title,
      ["Département", "Actifs", "Pour 10 000", "Employeurs"],
      rows
        .slice(0, 8)
        .map((d) => [
          link(d),
          n(d.nb),
          dec(d.density),
          pct(d.stats[i][1], d.nb),
        ]),
    );
  const local = [...cities]
    .sort((a, b) => density(b, b.stats[i][0]) - density(a, a.stats[i][0]))
    .slice(0, 8);
  return frame(`<div class="obs-title">${over("Activité · NAF " + code)}<h1>${name}<br><em>Les chiffres clés.</em></h1>
 <p>${n(count)} établissements actifs dans 100 départements, dont ${n(em)} déclarés employeurs. ${s.scope}</p></div>
 ${facts([
   ["Établissements actifs", n(count)],
   ["Pour 10 000 habitants", dec(density(national, count))],
   ["Déclarés employeurs", pct(em, count)],
   ["Créés sur 12 mois¹", pct(created, count)],
 ])}${recent}
 ${grid(
   "Taille du marché et densité",
   `<p>Le plus grand effectif revient à <strong>${label(largest[0])}</strong> avec ${n(largest[0].nb)} établissements. Une fois la population prise en compte, le maximum atteint ${dec(highest[0].density)} pour 10 000 habitants pour ${link(highest[0])}. La médiane des densités départementales se situe à ${dec(median(byArea.map((d) => d.density)))}.</p>
 ${ranking("Les premiers en effectif", largest)}${ranking("Les premiers en densité", highest)}`,
 )}
 ${grid(
   "À l’échelle des communes",
   `<p>Voici les densités les plus élevées parmi les 290 communes sélectionnées. Un faible nombre de résidents et un fort passage touristique peuvent faire monter ce ratio.</p>
 ${table(
   "Sélection communale · densité décroissante",
   ["Commune", "Actifs", "Pour 10 000", "Créés sur 12 mois¹"],
   local.map((x) => [
     link(x),
     n(x.stats[i][0]),
     dec(density(x, x.stats[i][0])),
     n(x.stats[i][2]),
   ]),
 )}`,
 )}
 ${grid("Tester un avantage", `<p>${s.advice}</p>${program(s)}`)}
 ${groupLinks(sectors.filter((x) => x !== s).map((x) => a(x.path, x.name)))}`);
}

function hub() {
  const total = amount(national);
  return `<div class="wrap obs obs-hub">
 <div class="obs-title">${over("Observatoire CardApp · Édition 2026")}<h1>Le commerce<br><em>près de chez vous.</em></h1>
 <p>Retrouvez les chiffres de sept activités, ville par ville. Comparez les densités, les employeurs et les équipements avant de choisir une offre de fidélité.</p>
 ${buttons(base + "/comparer", "Comparer deux villes", base + "/methode", "Lire la méthode")}</div>
 ${facts([
   ["Établissements actifs", n(total)],
   ["Départements", n(depts.length)],
   ["Fiches communales", n(cities.length)],
   ["Activités", n(naf.length)],
 ])}
 <section class="obs-index"><h2>Choisir un <em>territoire.</em></h2>
 <label class="obs-filter">Ville, département ou code départemental<input type="search" placeholder="Ex. Nantes, Gironde, 93" id="obs-search" autocomplete="off"></label>
 <div role="status" id="obs-found"></div><div class="obs-directory">
 ${depts
   .map(
     (d) =>
       `<section class="obs-dep"><h3>${a(url(d), d.code + " · " + d.name)}</h3><div>${sortedCities
         .filter((x) => x.dep === d.code)
         .map((x) => a(url(x), x.name))
         .join("")}</div></section>`,
   )
   .join("")}</div></section>
 ${grid(
   "Les chiffres par activité",
   table(
     "Dans les 100 départements étudiés",
     ["Activité", "Actifs", "Employeurs"],
     sectors.map((s) => [
       a(s.path, s.name),
       n(national.stats[s.i][0]),
       pct(national.stats[s.i][1], national.stats[s.i][0]),
     ]),
   ),
 )}
 ${sources}</div>`;
}
export function comparison(query = {}) {
  const l =
    cities.find((r) => r.code === query.gauche) ??
    cities.find((r) => r.name === "Nantes");
  const r =
    cities.find((o) => o.code === query.droite) ??
    cities.find((o) => o.name === "Bordeaux");
  const select = (title, key, r) =>
    `<label>${title}<select name="${key}">${sortedCities.map((x) => `<option value="${x.code}"${r === x ? " selected" : ""}>${label(x)}</option>`).join("")}</select></label>`;
  const headers = ["Indicateur", label(l), label(r)];
  const both = (label, get) => [label, get(l), get(r)];
  const dt = (x) => dec(density(x));
  return frame(`<div class="obs-title">${over("Comparateur · 290 communes")}<h1>Deux villes, <em>sept activités.</em></h1><p>Choisissez deux communes pour confronter la taille de l’offre et le nombre d’établissements rapporté à la population.</p></div>
 <form class="obs-picker" method="get" action="/observatoire/comparer">${select("Première ville", "gauche", l)}${select("Deuxième ville", "droite", r)}<button class="action">Comparer →</button></form>
 ${
   r === l
     ? "<p role='alert'>Choisissez deux villes différentes.</p>"
     : `<div class="obs-compare">
 <h2>${label(l)} <em>et</em> ${label(r)}</h2>
 <p>${dt(l)} et ${dt(r)} établissements pour 10 000 habitants, soit un écart absolu de ${dec(Math.abs(density(l) - density(r)))}. La comparaison porte sur les mêmes sept codes d’activité.</p>
 ${table("Vue d’ensemble", headers, [both("Population", (x) => n(x.pop)), both("Établissements actifs", (x) => n(amount(x))), both("Déclarés employeurs", (x) => pct(amount(x, 1), amount(x))), both("Créés sur 12 mois¹", (x) => pct(amount(x, 2), amount(x)))])}${recent}
 ${table(
   "Sirene · effectif et densité pour 10 000 habitants",
   headers,
   sectors.map((s) =>
     both(
       a(s.path, s.name),
       (x) => n(x.stats[s.i][0]) + " · " + dec(density(x, x.stats[s.i][0])),
     ),
   ),
 )}
 ${table(
   "BPE · effectif et densité pour 10 000 habitants",
   headers,
   bpeLabels.map((t, i) =>
     both(t, (x) => n(x.bpe[i]) + " · " + dec(density(x, x.bpe[i]))),
   ),
 )}
 ${warning(dept(l))}${l.dep !== r.dep ? warning(dept(r)) : ""}
 ${groupLinks([link(l), link(r)])}</div>`
 }`);
}

const pin =
  "https://github.com/TheMarcoser/france-location-model/blob/8a47a425b560028b2362971ff31d25777f1a4eff/data/raw/";
const license = "https://www.etalab.gouv.fr/licence-ouverte-open-licence/";
function method() {
  const t = cities.find((r) => r.name === "Toulouse");
  return frame(
    `<div class="obs-title">${over("Observatoire · Sources et méthode")}<h1>D’où viennent <em>les chiffres ?</em></h1>
 <p>Cette photographie de l’offre locale associe des établissements, des équipements et des habitants à partir du code commune Insee. Aucune donnée des utilisateurs de CardApp n’entre dans les calculs.</p></div>
 ${grid(
   "Trois séries publiques",
   `<p>Les données Insee sont reprises sous ${a(license, "Licence Ouverte 2.0")} via des extraits de France Business Location Models. Les millésimes viennent du ${a(pin + "SOURCES.md", "registre des sources de cette version")}. Les calculs ont été vérifiés sur les copies disponibles. Les fichiers d’origine de l’Insee n’ont pas fait l’objet d’un second téléchargement.</p>
 <ul><li>${a("https://www.data.gouv.fr/fr/datasets/base-sirene-des-entreprises-et-de-leurs-etablissements-siren-siret/", "Sirene")} · stock du 1ᵉʳ mai 2026. Un SIRET actif, créé au plus tard ce jour, compte une fois selon son activité principale. Le caractère employeur correspond à la valeur O. Les autres valeurs restent au dénominateur.</li>
 <li>${a("https://www.insee.fr/fr/statistiques/8217525", "Base permanente des équipements 2025")} · six catégories extraites du ${a(pin + "beauty/bpe2025_selected_commune.csv", "fichier agrégé par commune")} et vérifiées avec les ${a(pin + "beauty/bpe2025_totals.csv", "totaux BPE")} avant restriction géographique. Des activités peuvent se recouper entre les deux bases. Leurs effectifs restent séparés.</li>
 <li>${a("https://www.insee.fr/fr/statistiques/8643952", "Recensement de la population 2023")} · population résidente de la colonne population_rp2023 du même extrait. Les millésimes diffèrent et les visiteurs ne figurent pas dans ce dénominateur.</li></ul>`,
 )}
 ${grid(
   "Périmètre géographique",
   `<p>${n(national.count)} communes de métropole, de Guadeloupe, de Martinique, de Guyane et de La Réunion, soit ${n(national.pop)} habitants. Mayotte est écartée, faute de population dans l’extrait. Le regroupement des 45 arrondissements de Paris, Lyon et Marseille évite les doubles comptes. Le département 75 présente aussi le détail des cinq premiers arrondissements. Le code 69 couvre le Rhône et la métropole de Lyon.</p>
 <p>La jointure conserve uniquement les codes communs aux deux extraits. Dans les 100 départements, ${n(national.unmatched)} établissements sont restés sans correspondance et ont été exclus, sans réaffectation approximative. Des fusions de communes peuvent notamment minorer les effectifs locaux.</p>
 <p>Nous retenons la commune la plus peuplée de chaque département, puis les 190 communes les plus peuplées parmi les autres. Le code Insee croissant départage les égalités. Les données départementales portent sur toutes les communes couvertes, y compris celles sans fiche.</p>`,
 )}
 ${grid(
   "Refaire les calculs",
   `<p>Densité = effectif × 10 000 ÷ population. Exemple pour ${link(t)} · ${n(amount(t))} × 10 000 ÷ ${n(t.pop)} = ${dec(density(t))} établissements pour 10 000 habitants.</p>
 <p>Pour chaque commune, on classe les 289 autres selon l’écart absolu de population, puis par code. Le repère par activité est la moyenne des cinquième et sixième densités après tri des dix valeurs. Pour un département, le repère est le rapport des totaux des 100 départements. Les différences sont calculées avant arrondi.</p>
 <p>La piste proposée sur une fiche reprend l’activité présentant le plus grand écart absolu à son repère, vers le haut ou vers le bas. C’est une idée à tester. Ces données ne permettent pas d’estimer une demande, un panier ou le taux de fidélisation.</p>
 <p>La part récente divise le nombre d’établissements créés entre le 1ᵉʳ mai 2025 et le 30 avril 2026 et encore actifs par le stock actif. Le fichier contient les nombres bruts, les codes et les dénominateurs. Filtrez un seul niveau géographique avant de sommer les lignes.</p>
 ${buttons(base + "/donnees.csv", "Télécharger le CSV", base, "Voir l’observatoire")}`,
 )}
 ${grid(
   "Dictionnaire du fichier",
   table(
     "Les trois colonnes par code NAF · actifs, employeurs et récents",
     ["NAF", "Activité"],
     sectors.map((s) => [s.code, a(s.path, s.name)]),
   ) +
     table(
       "Équipements · effectifs BPE",
       ["Code", "Catégorie"],
       atlas.bpe.map((code, i) => [code, bpeLabels[i]]),
     ),
 )}`,
    false,
  );
}

export function observatoryCsv() {
  const cols = [
    "niveau",
    "code",
    "nom",
    "departement",
    "population_rp2023",
    ...naf.flatMap((k) =>
      ["actifs", "employeurs", "recents"].map((m) => k + "_" + m),
    ),
    ...atlas.bpe.map((k) => "bpe_" + k),
    "non_apparies_departement",
  ];
  const rows = [national, ...depts, ...cities].map((x) => [
    x === national ? "ensemble" : x.leaders ? "departement" : "commune",
    x.code,
    x.name,
    x.dep,
    x.pop,
    ...x.stats.flat(),
    ...x.bpe,
    x.unmatched ?? "",
  ]);
  return (
    "\uFEFF" +
    [cols, ...rows]
      .map((row) =>
        row
          .map((cell) => '"' + String(cell).replaceAll('"', '""') + '"')
          .join(";"),
      )
      .join("\r\n") +
    "\r\n"
  );
}
export function addObservatory(add) {
  const group = { base: "observatoire", name: "Observatoire" };
  const page = (path, title, description, html, label) =>
    add(path, title, description, html, { label }, group);
  add(
    base,
    "Observatoire du commerce local en France",
    "Explorez sept activités dans 290 communes et 100 départements grâce au croisement des données Sirene, BPE et du recensement de l’Insee.",
    hub(),
  );
  page(
    base + "/methode",
    "Observatoire CardApp · Méthode et données ouvertes",
    "Vérifiez les sources, les codes NAF et BPE, la sélection des communes et les formules de calcul. Téléchargez les données agrégées au format CSV.",
    method(),
    "Méthode",
  );
  page(
    base + "/comparer",
    "Comparer les commerces de deux villes françaises",
    "Mettez en regard deux communes françaises selon les sept activités, les employeurs, les équipements et les densités pour 10 000 habitants.",
    comparison(),
    "Comparer deux villes",
  );
  for (const s of sectors)
    page(
      s.path,
      s.name + " en chiffres · France",
      `${n(national.stats[s.i][0])} établissements en activité pour le code ${s.code}. Comparez les effectifs et les densités par département et par commune.`,
      activity(s),
      s.name,
    );
  for (const r of [...depts, ...cities]) {
    const kind = r.leaders ? "Département" : "Commune";
    page(
      url(r),
      `${label(r)} · ${r.leaders ? "Commerces par territoire" : "Commerce local et fidélité"}`,
      `${kind} · ${label(r)}. ${n(amount(r))} établissements dans sept activités pour ${n(r.pop)} habitants. ${r.leaders ? "Répartition géographique et chiffres par secteur." : "Densités comparées à dix autres villes."}`,
      profile(r),
      kind + " · " + label(r),
    );
  }
}

export function observatoryPreview() {
  const picks = ["31555", "44109", "33063", "97411"].map((code) =>
    cities.find((x) => x.code === code),
  );
  return `<section class="wrap two-section market-preview"><div>${over("Observatoire CardApp · 2026")}
 <h2>Et dans<br><em>votre ville ?</em></h2>
 <p>Explorez sept activités dans 290 communes et 100 départements. Comparez les chiffres avant de tester votre prochaine offre.</p>
 <a href="/observatoire" class="more">Explorer l’observatoire ↗</a></div>
 <div><h3>Établissements actifs</h3>
 ${picks.map((x) => `<a href="${url(x)}"><span>${label(x)}</span><strong>${n(amount(x))}</strong> ↗</a>`).join("")}
 <p>Calculs CardApp sur des extraits de l’Insee · Sirene au 1ᵉʳ mai 2026, sept codes NAF. ${a(base + "/methode", "Méthode")}</p></div></section>`;
}
