import { publicOrigin, secureOrigin } from "./config.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { billing } from "./billing.js";
import { accounts } from "./account.js";
import { z } from "zod";
import { open, id, day, atomic, enroll } from "./database.js";
import { wallets, apple, google } from "./wallet.js";

const text = (max) => z.string().trim().min(1).max(max);
const email = z.email().max(254).toLowerCase();
const link = z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]);
const shopSchema = z.object({
  name: text(56),
  owner: text(56),
  booking: link,
  review: link,
});
const cardSchema = z
  .object({
    title: text(45),
    reward: text(65),
    goal: z.int().min(2).max(10000),
    kind: z.enum(["stamp", "point"]),
    color: z.string().regex(/^#[0-9a-f]{6}$/i),
    symbol: z.enum(["coffee", "scissors", "pizza", "flower", "gift", "star"]),
    logo: z.union([
      z.literal(""),
      z
        .string()
        .max(160000)
        .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/),
    ]),
    active: z.boolean(),
  })
  .refine((c) => c.kind === "point" || c.goal <= 12);
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status, show: true });
};
const missing = () => fail(404, "Élément introuvable.");
export function createApp(file = "data/cardapp.sqlite", dev = false, provider) {
  const app = express(),
    db = open(file);
  app.locals.db = db;
  const get = (sql, ...params) => db.prepare(sql).get(...params);
  const all = (sql, ...params) => db.prepare(sql).all(...params);
  const run = (sql, ...params) => db.prepare(sql).run(...params);
  app.disable("x-powered-by");
  app.use(
    helmet({
      contentSecurityPolicy: dev
        ? false
        : {
            directives: {
              "base-uri": ["'none'"],
              "object-src": ["'none'"],
              "font-src": ["'self'"],
              "style-src": ["'self'", "'unsafe-inline'"],
              "form-action": ["'self'"],
              "connect-src": ["'self'"],
              "frame-ancestors": ["'none'"],
              "script-src": ["'self'"],
              "upgrade-insecure-requests": null,
            },
          },
      strictTransportSecurity:
        secureOrigin && !dev
          ? { maxAge: 31536000, includeSubDomains: false }
          : false,
    }),
  );
  app.use((req, res, next) => {
    res.set(
      "Permissions-Policy",
      "camera=(self), microphone=(), geolocation=()",
    );
    next();
  });
  // This includes request parsing failures and signed provider responses.
  app.use("/api", (req, res, next) => {
    res.set({
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    });
    next();
  });
  const payments = billing({ db, get, run, fail }, provider);
  payments.webhook(app);
  app.use("/api", (req, res, next) => {
    const source = req.get("origin");
    const site = req.get("sec-fetch-site");
    if (
      !["GET", "HEAD"].includes(req.method) &&
      ((site && site !== "same-origin" && site !== "none") ||
        (publicOrigin && source && source !== publicOrigin) ||
        !req.is("application/json") ||
        req.get("x-cardapp") !== "1")
    )
      return fail(403, "Requête refusée.");
    next();
  });
  app.use("/api", express.json({ limit: "220kb" }));
  const limit = (n) =>
    rateLimit({
      windowMs: 60000,
      limit: n,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Trop de tentatives. Réessayez dans une minute." },
    });
  const authLimit = limit(20);
  accounts(app, { db, get, run, fail, authLimit, payments });
  const walletAccess = (demo) =>
    demo ? { apple: false, google: false } : wallets;
  function publicCard(key) {
    return (
      get(
        "SELECT cards.*,shops.name AS business,shops.booking,shops.review,shops.demo FROM cards JOIN shops ON shops.id=cards.shop WHERE cards.id=?",
        key,
      ) || missing()
    );
  }
  // Only display fields cross the boundary to a customer device.
  function displayCard({
    id,
    title,
    reward,
    goal,
    kind,
    color,
    symbol,
    logo,
    business,
    demo,
  }) {
    return {
      id,
      title,
      reward,
      goal,
      kind,
      color,
      symbol,
      logo,
      business,
      demo,
    };
  }
  function member(key) {
    return (
      get(
        "SELECT members.*,cards.title,cards.color FROM members JOIN cards ON cards.id=members.card WHERE members.id=?",
        key,
      ) || missing()
    );
  }
  app.get("/api/join/:card", (req, res) => {
    const card = publicCard(req.params.card);
    if (!card.active || !payments.canJoin(card))
      fail(410, "Les inscriptions sont suspendues.");
    res.json(displayCard(card));
  });
  app.post("/api/join/:card", limit(60), (req, res) => {
    const card = publicCard(req.params.card);
    if (!card.active || !payments.canJoin(card))
      fail(410, "Les inscriptions sont suspendues.");
    const data = z
      .object({
        name: text(60),
        email: z.union([email, z.literal("")]).default(""),
      })
      .parse(req.body);
    if (
      data.email &&
      get("SELECT 1 FROM members WHERE card=? AND email=?", card.id, data.email)
    )
      fail(409, "Une carte existe déjà. Demandez votre lien au commerçant.");
    const key = atomic(db, () => enroll(db, card.id, data.name, data.email));
    res.json({ id: key });
  });
  app.get("/api/member/:id", (req, res) => {
    const m = member(req.params.id);
    const card = publicCard(m.card);
    const allowTargeted = payments.status({
      id: card.shop,
      demo: card.demo,
    }).pro;
    const last =
      get(
        "SELECT max(time) AS time FROM events WHERE member=? AND type='visit'",
        m.id,
      ).time || m.joined;
    res.json({
      member: { id: m.id, code: m.code, name: m.name, balance: m.balance },
      card: {
        ...displayCard(card),
        booking: card.booking,
        review: card.review,
      },
      wallets: walletAccess(card.demo),
      campaigns: all(
        "SELECT * FROM campaigns WHERE card=? AND until>? ORDER BY created DESC",
        m.card,
        Date.now(),
      )
        .filter(
          (c) =>
            !c.inactive ||
            (allowTargeted && Date.now() - last >= c.inactive * day),
        )
        .map(({ id, title, message, until }) => ({
          id,
          title,
          message,
          until,
        })),
      events: all(
        "SELECT type,amount,time FROM events WHERE member=? ORDER BY time DESC,id DESC LIMIT 10",
        m.id,
      ),
    });
  });
  app.delete("/api/member/:id", (req, res) => {
    run("DELETE FROM members WHERE id=?", req.params.id);
    res.json({ ok: true });
  });
  app.get("/api/wallet/:id/:provider", (req, res) => {
    const m = member(req.params.id);
    if (publicCard(m.card).demo) missing();
    if (req.params.provider === "apple" && wallets.apple)
      return res
        .type("application/vnd.apple.pkpass")
        .attachment("CardApp.pkpass")
        .send(apple(m));
    if (req.params.provider === "google" && wallets.google)
      return res.redirect(google(m));
    missing();
  });
  app.use("/api", (req, res, next) => {
    if (!req.shop) fail(401, "Connexion requise.");
    next();
  });
  payments.routes(app, limit(12));
  app.get("/api/dashboard", (req, res) => {
    const { id, name, owner, email, demo, booking, review } = req.shop;
    const cards = all(
      "SELECT * FROM cards WHERE shop=? ORDER BY rowid DESC",
      id,
    );
    const members = all(
      "SELECT members.* FROM members JOIN cards ON cards.id=members.card WHERE cards.shop=? ORDER BY joined DESC",
      id,
    );
    const events = all(
      "SELECT events.* FROM events JOIN members ON members.id=events.member JOIN cards ON cards.id=members.card WHERE cards.shop=? ORDER BY time DESC,events.id DESC",
      id,
    );
    const campaigns = all(
      "SELECT campaigns.* FROM campaigns JOIN cards ON cards.id=campaigns.card WHERE cards.shop=? ORDER BY created DESC",
      id,
    );
    res.json({
      shop: { name, owner, email, demo, booking, review },
      billing: payments.status(req.shop),
      cards,
      members,
      events,
      campaigns,
      wallets: walletAccess(demo),
    });
  });
  app.put("/api/shop", (req, res) => {
    const a = shopSchema.parse(req.body);
    run(
      "UPDATE shops SET name=?,owner=?,booking=?,review=? WHERE id=?",
      a.name,
      a.owner,
      a.booking,
      a.review,
      req.shop.id,
    );
    res.json({ ok: true });
  });
  function owned(req, key) {
    return (
      get("SELECT * FROM cards WHERE id=? AND shop=?", key, req.shop.id) ||
      missing()
    );
  }
  app.post("/api/cards", (req, res) => {
    if (
      !payments.status(req.shop).pro &&
      get("SELECT 1 FROM cards WHERE shop=?", req.shop.id)
    )
      fail(402, "Passez à Pro pour créer plusieurs cartes.");
    const a = cardSchema.parse(req.body),
      key = id();
    run(
      "INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?,?)",
      key,
      req.shop.id,
      a.title,
      a.reward,
      a.goal,
      a.kind,
      a.color,
      a.symbol,
      a.logo,
      +a.active,
    );
    res.json({ id: key });
  });
  app.put("/api/cards/:id", (req, res) => {
    const card = owned(req, req.params.id),
      a = cardSchema.parse(req.body);
    if (
      (card.goal !== a.goal || card.kind !== a.kind) &&
      get("SELECT 1 FROM members WHERE card=?", card.id)
    )
      fail(
        409,
        "Des clients ont déjà cette carte. Créez une nouvelle carte pour changer le barème.",
      );
    run(
      "UPDATE cards SET title=?,reward=?,goal=?,kind=?,color=?,symbol=?,logo=?,active=? WHERE id=?",
      a.title,
      a.reward,
      a.goal,
      a.kind,
      a.color,
      a.symbol,
      a.logo,
      +a.active,
      card.id,
    );
    res.json({ ok: true });
  });
  app.post("/api/operation", (req, res) => {
    const a = z
      .object({
        code: text(12),
        version: z.int().nonnegative(),
        type: z.enum(["visit", "reward"]),
        amount: z.int().min(1).max(10000).default(1),
      })
      .parse(req.body);
    atomic(db, () => {
      const m = get("SELECT * FROM members WHERE code=?", a.code) || missing();
      const card = owned(req, m.card);
      if (m.version !== a.version)
        fail(409, "Le solde a changé. Vérifiez la carte avant de poursuivre.");
      if (a.type === "reward" && m.balance < card.goal)
        fail(409, "Solde insuffisant.");
      const delta =
        a.type === "reward" ? -card.goal : card.kind === "stamp" ? 1 : a.amount;
      run(
        "UPDATE members SET balance=balance+?,version=version+1 WHERE id=?",
        delta,
        m.id,
      );
      run(
        "INSERT INTO events(member,type,amount,time) VALUES(?,?,?,?)",
        m.id,
        a.type,
        delta,
        Date.now(),
      );
    });
    res.json({ ok: true });
  });
  app.post("/api/campaigns", (req, res) => {
    const a = z
      .object({
        card: text(40),
        title: text(70),
        message: text(350),
        days: z.int().min(1).max(365),
        inactive: z.int().min(0).max(365).default(0),
      })
      .parse(req.body);
    owned(req, a.card);
    if (a.inactive && !payments.status(req.shop).pro)
      fail(402, "Le ciblage par inactivité nécessite la formule Pro.");
    run(
      "INSERT INTO campaigns VALUES(?,?,?,?,?,?,?)",
      id(),
      a.card,
      a.title,
      a.message,
      Date.now() + a.days * day,
      Date.now(),
      a.inactive,
    );
    res.json({ ok: true });
  });
  app.delete("/api/campaigns/:id", (req, res) => {
    run(
      "DELETE FROM campaigns WHERE id=? AND card IN (SELECT id FROM cards WHERE shop=?)",
      req.params.id,
      req.shop.id,
    );
    res.json({ ok: true });
  });
  app.use("/api", () => missing());
  app.use((err, req, res, next) => {
    if (err instanceof z.ZodError)
      return res
        .status(400)
        .json({ error: "Vérifiez les champs du formulaire." });
    if (!err.show && !err.status) console.error(err.message);
    res.status(err.status || 500).json({
      error: err.show ? err.message : "Impossible de traiter la demande.",
    });
  });
  return app;
}
