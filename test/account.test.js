import { test } from "node:test";
import { strict as assert } from "node:assert";
import { once } from "node:events";
import { randomUUID, scryptSync } from "node:crypto";
import { createApp } from "../server/app.js";
import { day } from "../server/database.js";

const shop = {
  email: "cafe@example.org",
  name: "Le Café",
  owner: "Lola",
  password: randomUUID(),
};
const anonymous = { authenticated: false, demo: false };
const loggedIn = { authenticated: true, demo: false };
async function setup(t, send) {
  const app = createApp(":memory:", false, undefined, send);
  const db = app.locals.db;
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    db.close();
  });
  function browser() {
    const jar = new Map();
    return async (path, body, status = 200, method = body ? "POST" : "GET") => {
      const res = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api/" + path,
        {
          method,
          headers: {
            cookie: [...jar.values()].join("; "),
            "content-type": "application/json",
            "x-cardapp": "1",
          },
          body: body ? JSON.stringify(body) : undefined,
        },
      );
      assert(
        [status].flat().includes(res.status),
        path + " returned " + res.status,
      );
      assert.match(res.headers.get("cache-control"), /no-store/);
      const next = res.headers.get("set-cookie");
      if (next) {
        assert.match(next, /HttpOnly/);
        jar.set(next.split("=")[0], next.split(";")[0]);
      }
      return res.json();
    };
  }
  return { browser, db };
}

test("Le code de secours est privé, à usage unique et remplace les sessions du compte", async (t) => {
  const { db, browser } = await setup(t);
  const owner = browser(),
    other = browser(),
    rescue = browser();
  assert.deepEqual(await owner("session"), anonymous);
  assert.equal(db.prepare("SELECT count(*) n FROM shops").get().n, 0);
  const { recoveryCode } = await owner("register", shop);
  assert.match(recoveryCode, /^(?:[\dA-F]{4}-){7}[\dA-F]{4}$/);
  const stored = db.prepare("SELECT password,recovery_hash FROM shops").get();
  assert.match(stored.recovery_hash, /^[0-9a-f]{64}$/);
  assert.notEqual(stored.password, shop.password);
  assert.deepEqual(await owner("session"), loggedIn);
  assert(!JSON.stringify(await owner("dashboard")).includes("recovery"));
  assert.deepEqual(await other("login", shop), { ok: true });
  const credentials = {
    email: shop.email,
    password: randomUUID(),
    recoveryCode: recoveryCode.toLowerCase().replaceAll("-", " "),
  };
  const bad = await rescue(
    "reset",
    { ...credentials, recoveryCode: randomUUID() },
    401,
  );
  assert.deepEqual(
    await rescue(
      "reset",
      { ...credentials, email: "missing@example.org" },
      401,
    ),
    bad,
  );
  const result = await rescue("reset", credentials);
  assert(result.ok && result.recoveryCode !== recoveryCode);
  assert.deepEqual(await owner("session"), anonymous);
  assert.deepEqual(await other("session"), anonymous);
  assert.deepEqual(await rescue("session"), loggedIn);
  await other("reset", credentials, 401);
  await owner("login", shop, 401);
  await owner("login", credentials);
});
test("Deux récupérations simultanées ne peuvent pas consommer le même code", async (t) => {
  const { browser, db } = await setup(t);
  const a = browser(),
    b = browser();
  const { recoveryCode } = await a("register", shop);
  const credentials = {
    email: shop.email,
    recoveryCode,
    password: randomUUID(),
  };
  const results = await Promise.all(
    [a, b].map((client) => client("reset", credentials, [200, 401, 409])),
  );
  assert.equal(results.filter((r) => r.ok).length, 1);
  assert.equal(db.prepare("SELECT count(*) n FROM sessions").get().n, 1);
});
test("Régénération du code puis changement du mot de passe, avec réauthentification obligatoire", async (t) => {
  const { browser } = await setup(t);
  const owner = browser(),
    other = browser();
  const { recoveryCode } = await owner("register", shop);
  await other("login", shop);
  await owner("recovery", { password: randomUUID() }, 401);
  assert.deepEqual(await other("session"), loggedIn);
  const replacement = await owner("recovery", { password: shop.password });
  assert.notEqual(replacement.recoveryCode, recoveryCode);
  assert.deepEqual(await other("session"), anonymous);
  await other("reset", { ...shop, recoveryCode }, 401);
  await other("login", shop);
  const password = randomUUID();
  await owner("password", { currentPassword: randomUUID(), password }, 401);
  await owner(
    "password",
    { currentPassword: shop.password, password: shop.password },
    400,
  );
  const rotated = await owner("password", {
    currentPassword: shop.password,
    password,
  });
  assert.notEqual(rotated.recoveryCode, replacement.recoveryCode);
  assert.deepEqual(await owner("session"), loggedIn);
  assert.deepEqual(await other("session"), anonymous);
  await other(
    "reset",
    { ...shop, recoveryCode: replacement.recoveryCode },
    401,
  );
  await other("login", shop, 401);
  await other("login", { ...shop, password });
});
test("La suppression confirmée efface le commerce, les sessions et toutes ses cartes", async (t) => {
  const { browser, db } = await setup(t);
  const a = browser(),
    b = browser();
  await a("register", shop);
  await b("login", shop);
  const { id: card } = await a("cards", {
    title: "Le Café",
    kind: "stamp",
    goal: 7,
    reward: "Un thé",
    color: "#123455",
    symbol: "coffee",
    active: true,
    logo: "",
  });
  const { id: member } = await b("join/" + card, { name: "Zoé" });
  await a("campaigns", {
    card,
    title: "Promotion",
    message: "Un petit prix",
    days: 1,
  });
  await a("shop", { password: randomUUID() }, 401, "DELETE");
  assert.deepEqual(await b("session"), loggedIn);
  await a("shop", { password: shop.password }, 200, "DELETE");
  assert.deepEqual(await a("session"), anonymous);
  assert.deepEqual(await b("session"), anonymous);
  await b("member/" + member, null, 404);
  for (const table of [
    "shops",
    "sessions",
    "cards",
    "members",
    "events",
    "campaigns",
  ]) {
    assert.equal(
      db.prepare("SELECT count(*) n FROM " + table).get().n,
      0,
      table,
    );
  }
});
test("Les espaces de démonstration sont isolés et expirent même sur les routes client", async (t) => {
  const { browser, db } = await setup(t);
  const one = browser(),
    two = browser(),
    user = browser();
  await one("demo", {});
  await two("demo", {});
  assert.deepEqual(await one("session"), { authenticated: true, demo: true });
  const { cards, wallets } = await one("dashboard");
  const { rows: members } = await one("clients", {});
  assert.deepEqual(wallets, { apple: false, google: false });
  const card = cards[0].id;
  const mid = members[0].id;
  await one("shop", { password: randomUUID() }, 403, "DELETE");
  await one(
    "password",
    { currentPassword: randomUUID(), password: randomUUID() },
    403,
  );
  await one("recovery", { password: randomUUID() }, 403);
  await two(
    "campaigns",
    { card, title: "Promotion", message: "Test", days: 7 },
    404,
  );
  await two(
    "operation",
    { code: members[0].code, version: 0, type: "visit" },
    404,
  );
  assert.equal((await user("member/" + mid)).campaigns.length, 0);
  const owner = cards[0].shop;
  db.prepare("UPDATE shops SET created=? WHERE id=?").run(
    Date.now() - day,
    owner,
  );
  await user("member/" + mid, null, 404);
  await user("join/" + card, null, 404);
  assert.deepEqual(await one("session"), anonymous);
  assert.deepEqual(await two("session"), { authenticated: true, demo: true });
});
test("Connexion et création du premier code pour les anciens comptes", async (t) => {
  const { browser, db } = await setup(t);
  const salt = randomUUID();
  const legacy =
    salt + ":" + scryptSync(shop.password, salt, 64).toString("hex");
  db.prepare(
    "INSERT INTO shops(id,email,password,demo,created) VALUES(?,?,?,0,?)",
  ).run(randomUUID(), shop.email, legacy, Date.now());
  const a = browser();
  await a("login", shop);
  const { recoveryCode } = await a("recovery", shop);
  await a("reset", { email: shop.email, password: randomUUID(), recoveryCode });
  assert.deepEqual(await a("session"), loggedIn);
});

test("Codes e-mail limités, liés à leur finalité et consommés une fois", async (t) => {
  let sent;
  const { browser, db } = await setup(t, async (msg) => {
    sent = msg;
  });
  const owner = browser(),
    other = browser(),
    email = shop.email;
  assert.ok((await owner("auth-options")).verification);
  await owner("register", shop, 403);
  await owner("email-code", { email, purpose: "register" });
  const mailCode = sent.code;
  assert.match(mailCode, /^[0-9]{8}$/);
  await owner("email-code", { email, purpose: "register" }, 429);
  await other("reset-email", { ...shop, mailCode }, 401);
  await owner("register", { ...shop, mailCode });
  await other("register", { ...shop, mailCode }, 401);
  await other("email-code", { email, purpose: "reset" });
  const first = sent.code;
  for (let i = 0; i < 5; i++)
    await other("reset-email", { ...shop, mailCode: "invalid" }, 401);
  await other("reset-email", { ...shop, mailCode: first }, 401);
  db.exec("UPDATE mail_codes SET expires=0");
  await other("email-code", { email, purpose: "reset" });
  const newLogin = { email, password: randomUUID(), mailCode: sent.code };
  await other("reset-email", newLogin);
  await other("reset-email", newLogin, 401);
  assert.deepEqual(await owner("session"), anonymous);
  await owner("login", shop, 401);
  await owner("login", newLogin);
});
test("Une erreur d’envoi ne laisse aucun code utilisable", async (t) => {
  const { db, browser } = await setup(t, async () => {
    throw Error("provider");
  });
  await browser()(
    "email-code",
    { email: shop.email, purpose: "register" },
    503,
  );
  assert.equal(db.prepare("SELECT count(*) n FROM mail_codes").get().n, 0);
});
test("Caisse nominative, lecture minimale, périmètre et révocation", async (t) => {
  const { browser, db } = await setup(t);
  const owner = browser(),
    cashier = browser(),
    stranger = browser(),
    customer = browser();
  await owner("register", shop);
  const { id } = await owner("cards", {
    title: "Salon",
    kind: "stamp",
    goal: 2,
    reward: "Un soin",
    color: "#123455",
    symbol: "coffee",
    active: true,
    logo: "",
  });
  const { id: token } = await customer("join/" + id, {
    name: "Alex",
    email: "alex@example.org",
  });
  const { member } = await customer("member/" + token);
  const login = await owner("staff", { name: "Maya" });
  await cashier("staff/login", login);
  await stranger("staff/login", login, 401);
  const desk = await cashier("dashboard");
  assert.equal(desk.shop.role, "staff");
  assert.equal(desk.shop.employee, "Maya");
  assert.deepEqual(Object.keys(desk).sort(), ["cards", "shop"]);
  assert.ok(!JSON.stringify(desk).includes(shop.email));
  const m = await cashier("lookup", { code: member.code });
  assert.deepEqual(Object.keys(m).sort(), [
    "balance",
    "card",
    "code",
    "joined",
    "name",
    "version",
  ]);
  for (const route of [
    "history",
    "profile",
    "clients",
    "staff",
    "password",
    "recovery",
    "reissue",
    "cards",
    "campaigns",
    "checkout",
  ])
    await cashier(route, {}, 403);
  await cashier("shop", {}, 403, "DELETE");
  await cashier("members", {}, 403, "DELETE");
  await stranger("demo", {});
  const other = (await stranger("clients", {})).rows[0];
  await cashier("lookup", { code: other.code }, 404);
  await cashier(
    "operation",
    { code: other.code, type: "visit", version: other.version },
    404,
  );
  await cashier("operation", {
    code: m.code,
    type: "visit",
    version: m.version,
  });
  const { staff } = await owner("dashboard");
  assert.equal(staff[0].active, 1);
  assert.equal(
    db.prepare("SELECT employee FROM events WHERE employee IS NOT NULL").get()
      .employee,
    staff[0].id,
  );
  await stranger("staff/" + staff[0].id, {}, 403, "DELETE");
  await owner("staff/" + staff[0].id, {}, 200, "DELETE");
  await cashier("dashboard", null, 401);
  assert.equal((await customer("member/" + token)).member.balance, 1);
});
