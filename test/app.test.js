import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { createApp } from "../server/app.js";
async function fixture(t) {
  const app = createApp(":memory:");
  const srv = app.listen(0, "127.0.0.1");
  await once(srv, "listening");
  t.after(() => {
    srv.close();
    app.locals.db.close();
  });
  const url = "http://127.0.0.1:" + srv.address().port + "/api/";
  return function browser() {
    let cookie = "";
    return async (
      path,
      body,
      expected = 200,
      method = body ? "POST" : "GET",
    ) => {
      const res = await fetch(url + path, {
        method,
        headers: {
          "content-type": "application/json",
          "x-cardapp": "1",
          cookie,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const next = res.headers.get("set-cookie");
      if (next) cookie = next.split(";")[0];
      const data = await res.json();
      assert.equal(
        res.status,
        expected,
        path + " " + JSON.stringify(data).slice(0, 200),
      );
      return data;
    };
  };
}
const shop = {
  name: "Le Salon",
  owner: "Léa",
  email: "lea@example.org",
  password: randomUUID(),
};
const card = {
  title: "Salon",
  goal: 2,
  kind: "stamp",
  color: "#542bed",
  reward: "Un soin",
  active: true,
  symbol: "scissors",
  logo: "",
};

async function history(client) {
  const events = [];
  let page = 0;
  while (true) {
    const { rows, total } = await client("history", { page: page++ });
    events.push(...rows);
    if (events.length === total) return events;
    assert.equal(rows.length, 10);
  }
}

test("Démonstrations isolées et peuplées", async (t) => {
  const browser = await fixture(t),
    one = browser(),
    two = browser();
  await one("demo", {});
  await two("demo", {});
  const a = await one("dashboard"),
    b = await two("dashboard");
  assert.equal(a.shop.demo, 1);
  const { rows: members } = await one("clients", { exportAll: true });
  assert(members.length > 10);
  assert.notEqual(a.cards[0].id, b.cards[0].id);
  const allEvents = await history(one);
  for (const m of members) {
    const history = allEvents.filter((e) => e.member === m.id);
    assert.equal(history.at(-1).type, "join");
    assert.equal(
      history.reduce((total, e) => total + e.amount, 0),
      m.balance,
    );
  }
});
test("Compte, paramètres et expiration de session", async (t) => {
  const client = (await fixture(t))();
  await client("dashboard", null, 401);
  await client("register", shop);
  await client("register", shop, 409);
  await client(
    "shop",
    { ...shop, review: "javascript:void(0)", booking: "" },
    400,
    "PUT",
  );
  await client(
    "shop",
    { ...shop, review: "https://example.org/", booking: "" },
    200,
    "PUT",
  );
  await client("logout", {});
  await client("dashboard", null, 401);
  await client("login", { ...shop, password: randomUUID() }, 401);
  await client("login", shop);
  const data = await client("dashboard");
  assert.equal(data.shop.review, "https://example.org/");
  assert(!("password" in data.shop));
});
test("Inscription, contrôle de propriété, double scan et consommation", async (t) => {
  const browser = await fixture(t),
    a = browser(),
    b = browser(),
    visitor = browser();
  await a("register", shop);
  await b("register", { ...shop, email: "second@example.org" });
  const key = (await a("cards", card)).id;
  const url = "join/" + key;
  const guest = { name: "Noé", email: "noe@example.org" };
  const id = (await visitor(url, guest)).id;
  await visitor(url, guest, 409);
  await b("cards/" + key, card, 404, "PUT");
  await a("cards/" + key, { ...card, goal: 3 }, 409, "PUT");
  await a("cards/" + key, { ...card, active: false }, 200, "PUT");
  await visitor(url, { name: "Alice" }, 410);
  const get = () => visitor("member/" + id);
  const { member } = await get();
  const v = { type: "visit", version: 0, code: member.code, amount: 42 };
  await visitor("operation", v, 401);
  await b("operation", v, 404);
  await a("operation", { ...v, type: "reward" }, 409);
  await a("operation", v);
  await a("operation", v, 409);
  assert.equal((await get()).member.balance, 1);
  await a("operation", { ...v, version: 1 });
  await a("operation", { ...v, type: "reward", version: 2 });
  assert.equal((await get()).member.balance, 0);
  assert.equal((await get()).events.length, 4);
  assert.deepEqual((await b("clients", {})).rows, []);
  await visitor("member/" + id, {}, 200, "DELETE");
  await visitor("member/" + id, null, 404);
  assert.equal((await a("dashboard")).events.length, 0);
});
test("Points excédentaires, offre ciblée et suppression", async (t) => {
  const browser = await fixture(t),
    a = browser(),
    v = browser();
  await a("register", shop);
  const key = (await a("cards", { ...card, kind: "point", goal: 100 })).id;
  const path = "member/" + (await v("join/" + key, { name: "Lou" })).id;
  const { member } = await v(path);
  await a(
    "operation",
    { code: member.code, type: "visit", amount: -10, version: 0 },
    400,
  );
  await a("operation", {
    code: member.code,
    type: "visit",
    amount: 135,
    version: 0,
  });
  await a("operation", { code: member.code, type: "reward", version: 1 });
  assert.equal((await v(path)).member.balance, 35);
  await a("campaigns", { card: key, title: "Offre", message: "Café", days: 7 });
  const [offer] = (await v(path)).campaigns;
  assert.equal(offer.message, "Café");
  await a("campaigns/" + offer.id, {}, 200, "DELETE");
  assert.equal((await v(path)).campaigns.length, 0);
});
test("Affichage ciblé après 21 jours sans visite, retrait dès le retour", async (t) => {
  const browser = await fixture(t),
    a = browser(),
    v = browser();
  await a("demo", {});
  const { cards } = await a("dashboard");
  const { rows: members } = await a("clients", { exportAll: true });
  const events = await history(a);
  const now = Date.now(),
    recent = new Set(
      events.filter((e) => now - e.time < 21 * 86400000).map((e) => e.member),
    );
  const old = members.find((m) => !recent.has(m.id));
  assert.ok(old);
  const path = "member/" + old.id;
  await a("campaigns", {
    card: cards[0].id,
    title: "Fidélité",
    message: "On se revoit ?",
    days: 30,
    inactive: 21,
  });
  assert.equal((await v(path)).campaigns.length, 1);
  await a("operation", { type: "visit", code: old.code, version: old.version });
  assert.equal((await v(path)).campaigns.length, 0);
});

test("La possession du lien ne suffit pas pour supprimer une carte. Un remplacement préserve son solde", async (t) => {
  const browser = await fixture(t),
    owner = browser(),
    visitor = browser(),
    reader = browser(),
    other = browser();
  await owner("register", shop);
  const { id: cardId } = await owner("cards", card);
  const { id: link } = await visitor("join/" + cardId, { name: "Alice" });
  const initial = await visitor("member/" + link);
  assert.equal(initial.canDelete, true);
  assert.equal((await reader("member/" + link)).canDelete, false);
  await reader("member/" + link, {}, 403, "DELETE");
  const { rows: members } = await owner("clients", {});
  const id = members[0].id;
  assert.notEqual(id, link);
  assert.ok(!("access" in members[0]));
  assert.equal((await owner("profile", { id })).member.access, link);
  assert.ok(!("proof" in members[0]));
  await owner("operation", {
    type: "visit",
    code: initial.member.code,
    version: 0,
  });
  await other("demo", {});
  await other("reissue", { id }, 404);
  await other("members", { id }, 404, "DELETE");
  await owner("reissue", { id });
  await visitor("member/" + link, null, 404);
  await visitor("member/" + link, {}, 404, "DELETE");
  await owner("lookup", { code: initial.member.code }, 404);
  const updated = (await owner("profile", { id })).member;
  const page = await visitor("member/" + updated.access);
  assert.equal(page.canDelete, false);
  assert.equal(page.member.balance, 1);
  assert.notEqual(page.member.code, initial.member.code);
  await owner("members", { id }, 200, "DELETE");
  await reader("member/" + updated.access, null, 404);
  assert.equal((await owner("history", {})).total, 0);
});
test("Historique paginé et statistiques agrégées sans fuite entre commerces", async (t) => {
  const browser = await fixture(t),
    one = browser(),
    other = browser();
  await one("demo", {});
  await other("demo", {});
  const dashboard = await one("dashboard");
  assert.equal(dashboard.events.length, 5);
  const first = await one("history", { filter: "visit" });
  const next = await one("history", { filter: "visit", page: 1 });
  assert.equal(next.rows.length, 10);
  assert.ok(
    first.rows.every(
      (r) => r.type === "visit" && !next.rows.some((n) => n.id === r.id),
    ),
  );
  assert.equal(
    first.total,
    dashboard.counts
      .filter((c) => c.type === "visit")
      .reduce((n, c) => n + c.n, 0),
  );
  assert.equal(
    (await other("history", { member: first.rows[0].member })).total,
    0,
  );
});
