import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../server/app.js";
import { readOrigin, secureOrigin } from "../server/config.js";
import { csvCell } from "../src/csv.js";

async function setup(t) {
  const app = createApp(":memory:", false, null);
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    app.locals.db.close();
  });
  return (path, options) =>
    fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      options,
    );
}
const headers = { "content-type": "application/json", "x-cardapp": "1" };
test("Origine publique et cookies de session", async (t) => {
  assert.equal(
    readOrigin("https://boutique.example.org/"),
    "https://boutique.example.org",
  );
  assert.equal(readOrigin("http://localhost:3000"), "http://localhost:3000");
  assert.throws(() => readOrigin("http://boutique.example.org"));
  assert.throws(() => readOrigin("https://boutique.example.org/chemin"));
  const request = await setup(t);
  const res = await request("demo", { method: "POST", headers, body: "{}" });
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.equal(cookie.includes("; Secure"), secureOrigin);
  assert.equal(res.headers.has("strict-transport-security"), secureOrigin);
  assert.match(res.headers.get("permissions-policy"), /camera=\(self\)/);
  assert.match(
    res.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
});
test("Les écritures exigent une requête JSON de l’application et les erreurs restent privées", async (t) => {
  const request = await setup(t);
  for (const [head, body, status] of [
    [{ "content-type": "application/json" }, "{}", 403],
    [{ ...headers, "sec-fetch-site": "cross-site" }, "{}", 403],
    [headers, "{", 400],
  ]) {
    const res = await request("demo", { method: "POST", headers: head, body });
    assert.equal(res.status, status);
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.match(res.headers.get("x-robots-tag"), /noindex/);
    assert.ok(!res.headers.has("set-cookie"));
  }
});
test("Les réponses client excluent l’e-mail, les identifiants internes du commerce et le ciblage", async (t) => {
  const request = await setup(t);
  const demo = await request("demo", { method: "POST", headers, body: "{}" });
  const cookie = demo.headers.get("set-cookie").split(";")[0];
  const { cards } = await (
    await request("dashboard", { headers: { cookie } })
  ).json();
  const card = cards[0].id;
  const page = await (await request("join/" + card)).json();
  assert.equal(page.id, card);
  assert.ok(!("shop" in page));
  const { id } = await (
    await request("join/" + card, {
      method: "POST",
      headers,
      body: JSON.stringify({ name: "Alex", email: "alex@example.org" }),
    })
  ).json();
  const offer = await request("campaigns", {
    method: "POST",
    headers: { ...headers, cookie },
    body: JSON.stringify({ title: "Matin", message: "Un café", card, days: 2 }),
  });
  assert.equal(offer.status, 200);
  const privatePage = await (await request("member/" + id)).json();
  assert.deepEqual(Object.keys(privatePage.member).sort(), [
    "balance",
    "code",
    "id",
    "name",
  ]);
  assert.ok(!("shop" in privatePage.card));
  assert.ok(!JSON.stringify(privatePage).includes("alex@example.org"));
  assert.ok(privatePage.campaigns.length);
  assert.ok(privatePage.campaigns.every((x) => !("inactive" in x)));
});
test("Les cellules du fichier client conservent les textes, les guillemets et les préfixes de formule comme texte", () => {
  assert.equal(csvCell('Le "salon"; Paris'), '"Le ""salon""; Paris"');
  assert.equal(csvCell("  =1+1"), '"\'  =1+1"');
  assert.equal(csvCell("@exemple"), '"\'@exemple"');
  assert.equal(csvCell(25), '"25"');
});
