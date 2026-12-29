const $ = (q) => document.querySelector(q);
const all = (q) => document.querySelectorAll(q);
const toggle = (state) => {
  $("#nav").classList.toggle("open", state);
  $("#burger").setAttribute("aria-expanded", String(state));
};
$("#burger").onclick = () => toggle(!$("#nav").classList.contains("open"));
function closeMenus(except) {
  for (const el of all(".nav-drop")) if (el !== except) el.open = false;
}
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    toggle(false);
    closeMenus();
  }
});
document.addEventListener("click", (e) => {
  closeMenus(e.target.closest(".nav-drop"));
  if (!e.target.closest("header")) toggle(false);
});
for (const b of all("[data-choose]"))
  b.onclick = () => {
    for (const a of all("[data-choose]"))
      a.setAttribute("aria-pressed", String(a === b));
    for (const example of all("[data-example]"))
      example.hidden = example.dataset.example !== b.dataset.choose;
  };
const clean = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
if ($(".find"))
  $(".find input").oninput = (e) => {
    const items = Array.from(all(".catalogue a"));
    items.forEach(
      (item) =>
        (item.hidden = !clean(item.innerText || item.textContent).includes(
          clean(e.target.value),
        )),
    );
    $("#none").hidden = items.some((i) => !i.hidden);
  };
const copy = $("[data-copy]");
if (copy)
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText($("[data-message]").textContent);
      copy.textContent = "Texte copié !";
    } catch {
      getSelection().selectAllChildren($("[data-message]"));
      copy.textContent = "Texte sélectionné, copiez-le";
    }
  };
const calc = $(".calc");
if (calc) {
  const euros = (n) =>
    n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  const run = () => {
    const [a, b, c, d] = Array.from(
      calc.querySelectorAll("input"),
      (input) => input.valueAsNumber,
    );
    let v;
    if (calc.checkValidity())
      switch (calc.dataset.tool) {
        case "rentabilite":
          if (d > 0)
            v =
              Math.ceil((a + b * c) / d - 1e-10) +
              " visites à gagner · " +
              euros(a + b * c) +
              " de frais";
          break;
        case "budget-cadeaux":
          if (b > 0)
            v = euros((((a / b) * c) / 100) * d) + " de cadeaux par mois";
          break;
        case "taux-de-retour":
          if (a > 0 && b <= a)
            v =
              (b / a).toLocaleString("fr-FR", {
                style: "percent",
                maximumFractionDigits: 2,
              }) + " de retour";
          break;
        case "delai-recompense":
          if (a > 0 && b >= 2)
            v =
              c >= b
                ? "Récompense disponible !"
                : a * (b - c) + " jours avant le prochain cadeau";
          break;
      }
    calc.querySelector("output").textContent =
      v || "Vérifiez les valeurs saisies.";
  };
  calc.oninput = run;
  calc.onsubmit = (e) => e.preventDefault();
  calc.onreset = () => setTimeout(run);
  run();
}
fetch("/api/session")
  .then((r) => r.json())
  .then((session) => {
    if (!session.authenticated || session.demo) return;
    const a = $("[data-session]");
    a.textContent = "Mon espace";
    a.href = "/app";
    for (const link of all('a[href^="/inscription"]')) {
      link.pathname = "/app";
      if (!link.search) link.search = "?creer=1";
    }
    for (const demo of all('a[href="/demo"]')) {
      demo.textContent = "Mon espace";
      demo.href = "/app";
    }
  })
  .catch(() => {});

const searchArea = $("#obs-search");
if (searchArea) {
  const key = (s) =>
    clean(s)
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const directory = Array.from(all(".obs-dep"), (section) => ({
    section,
    text: key(section.querySelector("h3").textContent),
    towns: Array.from(section.querySelectorAll("div a"), (link) => ({
      link,
      text: key(link.textContent),
    })),
  }));
  function filterArea() {
    const value = key(searchArea.value);
    let count = 0,
      places = 0;
    for (const { section, text, towns } of directory) {
      const entire = text.includes(value);
      let visible = 0;
      for (const town of towns) {
        town.link.hidden = !(
          entire || (town.text + " " + text).includes(value)
        );
        if (!town.link.hidden) visible++;
      }
      section.hidden = !entire && !visible;
      if (!section.hidden) count++;
      places += visible;
    }
    $("#obs-found").textContent = count
      ? `${count} département${count > 1 ? "s" : ""} · ${places} commune${places > 1 ? "s" : ""}`
      : "Aucune fiche correspondante. Essayez le département.";
  }
  searchArea.addEventListener("input", filterArea);
  filterArea();
}
