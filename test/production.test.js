import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import express from "express";
import { createApp } from "../server/app.js";
import { open, day, seed } from "../server/database.js";
import { restore, snapshot } from "../server/snapshots.js";
import { gateway, checkProduction } from "../server/production.js";
import { worker } from "../cloudflare/worker.js";

const secret = randomBytes(32).toString("hex");
const config = {
  PUBLIC_URL: "https://cardapp.example.org",
  GATEWAY_SECRET: secret,
  MAIL_FROM: "local@example.org",
  RESEND_API_KEY: "fixture",
  DB_FILE: "/app/data/db.sqlite",
  BACKUP_DIR: "/app/backups",
  CONTACT_EMAIL: "test@example.org",
  PUBLISHER_REGISTER: "test",
  PUBLISHER_PHONE: "fixture",
  PUBLISHER_DIRECTOR: "test",
  PUBLISHER_ADDRESS: "test",
  PUBLISHER_NAME: "test",
  HOST_DETAILS: "test",
  LEGAL_APPROVED: "yes",
  VPC_SERVICE_ID: "test",
};
test("La production refuse un domaine incorrect, des mentions incomplètes ou des services non testés", () => {
  assert.throws(() => checkProduction({}), /PUBLIC_URL/);
  assert.equal(checkProduction(config).origin, config.PUBLIC_URL);
  for (const key of Object.keys(config)) {
    const cfg = { ...config, [key]: "" };
    assert.throws(
      () => checkProduction(cfg, { webOnly: key === "VPC_SERVICE_ID" }),
      new RegExp(key),
    );
  }
  assert.throws(
    () => checkProduction({ ...config, PUBLIC_URL: "http://localhost:3000" }),
    /PUBLIC_URL/,
  );
  assert.throws(
    () => checkProduction({ ...config, STRIPE_SECRET_KEY: "fixture" }),
    /STRIPE_TESTED/,
  );
  assert.throws(
    () => checkProduction({ ...config, APPLE_PASS_ID: "fixture" }),
    /APPLE_TESTED/,
  );
  assert.throws(
    () => checkProduction({ ...config, GOOGLE_WALLET_CLASS_ID: "fixture" }),
    /GOOGLE_TESTED/,
  );
});
test("Sauvegarde WAL à chaud, rotation ciblée et restauration sans écrasement ni réutilisation des sessions", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "cardapp-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const db = open(join(dir, "source.sqlite"));
  const old = join(
    dir,
    "cardapp-" +
      (Date.now() - 9 * day) +
      "-ffffffff-ffff-ffff-ffff-ffffffffffff.sqlite",
  );
  const foreign = join(dir, "other.sqlite");
  await writeFile(old, "expired");
  await writeFile(foreign, "retained");
  db.prepare("INSERT INTO shops(id,demo,created) VALUES('shop',0,?)").run(
    Date.now(),
  );
  db.prepare(
    "INSERT INTO sessions(token,shop,expires) VALUES('fixture','shop',?)",
  ).run(Date.now() + day);
  seed(db, "shop");
  const count = db.prepare("SELECT count(*) n FROM events").get().n;
  const file = await snapshot(db, dir);
  db.exec("DELETE FROM shops");
  db.close();
  await assert.rejects(stat(old), { code: "ENOENT" });
  assert.equal((await stat(foreign)).size, 8);
  assert.equal((await stat(file)).mode & 0o777, 0o600);
  const target = join(dir, "restored.sqlite");
  await restore(file, target);
  await assert.rejects(restore(file, target), { code: "EEXIST" });
  const recovered = open(target);
  assert.equal(
    recovered.prepare("SELECT count(*) n FROM events").get().n,
    count,
  );
  assert.equal(recovered.prepare("SELECT count(*) n FROM sessions").get().n, 0);
  assert.equal(
    recovered.prepare("PRAGMA integrity_check").get().integrity_check,
    "ok",
  );
  recovered.exec(
    "DROP INDEX staff_sessions; DROP INDEX staff_events; ALTER TABLE sessions DROP COLUMN employee; ALTER TABLE events DROP COLUMN employee; DROP TABLE mail_codes; DROP TABLE staff",
  );
  recovered.close();
  const legacy = join(dir, "legacy.sqlite");
  await restore(target, legacy);
  const migrated = open(legacy);
  assert.equal(
    migrated.prepare("SELECT count(*) n FROM events").get().n,
    count,
  );
  migrated.close();
});
test("Le proxy authentifié impose l’adresse client pour les limites de requêtes", async (t) => {
  const app = createApp(":memory:");
  const server = express().use(gateway(secret)).use(app).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    app.locals.db.close();
  });
  const call = async (ip, key = secret) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/login", {
      method: "POST",
      headers: {
        "X-CardApp-Gateway": key,
        "X-CardApp-IP": ip,
        "X-Forwarded-For": "203.0.113.1",
        "Content-Type": "application/json",
        "X-CardApp": "1",
      },
      body: "{}",
    });
  assert.equal((await call("192.0.2.1", "invalid")).status, 403);
  assert.equal((await call("invalid")).status, 403);
  for (let i = 0; i < 20; i++)
    assert.equal((await call("192.0.2.1")).status, 400);
  assert.equal((await call("192.0.2.1")).status, 429);
  assert.equal((await call("192.0.2.2")).status, 400);
});
test("Worker Cloudflare, origine privée fixe et confidentialité des URL", async () => {
  const app = worker(new Map([["/", "/pages/0.html"]]), new Set(["/site.css"]));
  const env = {
    PUBLIC_URL: config.PUBLIC_URL,
    GATEWAY_SECRET: secret,
    ASSETS: {
      async fetch(req) {
        return new Response(new URL(req.url).pathname);
      },
    },
    API: {
      async fetch(req) {
        assert.equal(req.url, "http://api:3000/api/session");
        assert.equal(req.headers.get("x-cardapp-gateway"), secret);
        assert.equal(req.headers.get("x-cardapp-ip"), "192.0.2.5");
        assert.equal(req.headers.get("x-forwarded-for"), null);
        assert.equal(req.redirect, "manual");
        return Response.json({ ok: true });
      },
    },
  };
  const get = (path) =>
    app.fetch(
      new Request(config.PUBLIC_URL + path, {
        headers: {
          "CF-Connecting-IP": "192.0.2.5",
          "x-cardapp-ip": "invalid",
          "x-forwarded-for": "192.0.2.8",
        },
      }),
      env,
    );
  assert.equal(await (await get("/")).text(), "/pages/0.html");
  const card = await get("/carte/abc");
  assert.equal(await card.text(), "/index.html");
  assert.match(card.headers.get("cache-control"), /no-store/);
  assert.equal(card.headers.get("referrer-policy"), "no-referrer");
  assert.equal((await get("/pages/0.html")).status, 404);
  assert.equal(
    (await app.fetch(new Request("http://cardapp.example.org/"), env)).status,
    308,
  );
  assert.equal(
    (await app.fetch(new Request("https://other.example.org/"), env)).status,
    404,
  );
  assert.equal((await get("/api/session")).status, 200);
  delete env.API;
  assert.equal((await get("/api/session")).status, 503);
});
