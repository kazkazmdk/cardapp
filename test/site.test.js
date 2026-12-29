import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { attachSite, publicPaths } from "../server/site.js";

async function site(t) {
  const app = express();
  attachSite(app);
  app.use(express.static("public"));
  app.get("/{*path}", (req, res) => res.send("SPA"));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  return {
    request: (path) => fetch(base + path, { redirect: "manual" }),
    canonical: process.env.PUBLIC_URL
      ? new URL(process.env.PUBLIC_URL).origin
      : base,
  };
}

test("500 pages publiques, accessibles depuis l’accueil, indexables et cohérentes avec le sitemap", async (t) => {
  const { request, canonical } = await site(t);
  const sitemap = await (await request("/sitemap.xml")).text();
  const robots = await (await request("/robots.txt")).text();
  assert.ok(robots.includes("Sitemap: " + canonical + "/sitemap.xml"));
  assert.equal(publicPaths.length, 500);
  assert.deepEqual(
    Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]),
    publicPaths.map((path) => canonical + path),
  );
  const links = new Set(["/"]),
    assets = new Set(),
    headings = new Set(),
    titles = new Set(),
    descriptions = new Set();
  for (const path of links) {
    const res = await request(path);
    assert.equal(res.status, 200, path);
    const html = await res.text();
    assert.match(html, /<html lang="fr">/);
    assert.match(html, /<meta name="robots" content="index,follow">/);
    assert.ok(
      html.includes('<link rel="canonical" href="' + canonical + path + '">'),
      path,
    );
    assert.equal(html.match(/<h1>/g)?.length, 1, path);
    const heading = html
      .match(/<h1>(.*?)<\/h1>/s)[1]
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    assert.ok(!headings.has(heading), path + " titre H1");
    headings.add(heading);
    assert.doesNotMatch(html, /\b(undefined|NaN|Infinity)\b/);
    const title = html.match(/<title>(.+?)<\/title>/)[1];
    const desc = html.match(/<meta name="description" content="(.+?)">/)[1];
    assert.ok(!titles.has(title) && title.length > 10, path + " titre");
    assert.ok(
      !descriptions.has(desc) && desc.length > 40,
      path + " description",
    );
    titles.add(title);
    descriptions.add(desc);
    const structured = JSON.parse(
      html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1],
    );
    if (path.startsWith("/guides/"))
      assert.equal(structured.at(-1)["@type"], "Article");
    for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const target = url.split(/[?#]/)[0];
      if (publicPaths.includes(target)) links.add(target);
      else assets.add(target);
    }
  }
  assert.deepEqual(links, new Set(publicPaths));
  for (const path of assets) {
    const res = await request(path);
    assert.equal(res.status, 200, path);
    if ((await res.text()) === "SPA")
      assert.match(res.headers.get("x-robots-tag"), /noindex/, path);
  }
});
test("Les pages non publiques et les erreurs sont exclues de l’index", async (t) => {
  const { request } = await site(t);
  for (const path of [
    "/demo",
    "/app",
    "/connexion",
    "/inscription",
    "/recuperation",
    "/carte/abc",
    "/rejoindre/abc",
  ]) {
    const res = await request(path);
    assert.equal(await res.text(), "SPA");
    assert.match(res.headers.get("x-robots-tag"), /noindex/);
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.ok(!publicPaths.includes(path));
  }
  const bad = await request("/route-inconnue");
  assert.equal(bad.status, 404);
  assert.match(await bad.text(), /content="noindex"/);
  assert.match(
    await (await request("/confidentialite")).text(),
    /content="noindex"/,
  );
  assert.equal((await request("/pricing")).headers.get("location"), "/tarifs");
  assert.equal((await request("/guides/")).headers.get("location"), "/guides");
});
test("Les modèles de carte et d’offre sont utilisables dans les formulaires", async (t) => {
  const { request } = await site(t);
  const { metiers, campaigns } = await (await request("/modeles.json")).json();
  assert.equal(metiers.length, 36);
  assert.equal(campaigns.length, 20);
  for (const m of metiers) {
    assert.ok(m.goal >= 2 && m.goal <= 12 && m.reward.length <= 65);
    assert.ok(
      (await (await request("/metiers/" + m.slug)).text()).includes(
        "/inscription?modele=" + m.slug,
      ),
    );
  }
  for (const m of campaigns) {
    assert.ok(
      [0, 7, 14, 21, 30, 60].includes(m.inactive) &&
        m.days >= 1 &&
        m.days <= 365 &&
        m.message.length <= 350 &&
        m.label.length <= 70,
    );
    assert.ok(
      (await (await request("/campagnes/" + m.slug)).text()).includes(
        "/inscription?campagne=" + m.slug,
      ),
    );
  }
});

test("Le comparateur personnalisé n’ajoute aucune variante au sitemap", async (t) => {
  const { request, canonical } = await site(t);
  const html = await (
    await request("/observatoire/comparer?gauche=31555&droite=06088")
  ).text();
  assert.match(html, /content="noindex"/);
  assert.ok(
    html.includes(
      'rel="canonical" href="' + canonical + '/observatoire/comparer"',
    ),
  );
  const file = await request("/observatoire/donnees.csv");
  assert.match(file.headers.get("content-type"), /text\/csv/);
  assert.match(file.headers.get("x-robots-tag"), /noindex/);
  assert.equal(
    publicPaths.filter((p) => p.startsWith("/observatoire")).length,
    400,
  );
});
