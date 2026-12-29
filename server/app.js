import { gateway } from "./production.js";
import { createHash, randomBytes } from "node:crypto";
import { publicOrigin, secureOrigin } from "./config.js";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { billing } from "./billing.js";
import { accounts } from "./account.js";
import { z } from "zod";
import { open, id, day, atomic, enroll, code } from "./database.js";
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
export function createApp(
  file = "data/cardapp.sqlite",
  dev = false,
  provider,
  send,
) {
  const app = express(),
    db = open(file);
  app.locals.db = db;
  const get = (sql, ...params) => db.prepare(sql).get(...params);
  const all = (sql, ...params) => db.prepare(sql).all(...params);
  const run = (sql, ...params) => db.prepare(sql).run(...params);
  app.disable("x-powered-by");
  app.get("/healthz", (req, res) => {
    const ok = app.locals.backupHealthy !== false && get("SELECT 1 AS ok").ok;
    res
      .status(ok ? 200 : 503)
      .set("Cache-Control", "no-store")
      .json({ ok: !!ok });
  });
  if (process.env.NODE_ENV === "production")
    app.use(gateway(process.env.GATEWAY_SECRET));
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
  accounts(app, { db, get, run, fail, authLimit, payments, send });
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
  const digest = (value) => createHash("sha256").update(value).digest("hex");
  function canDelete(req, m) {
    const proof = req.headers.cookie
      ?.split(/; */)
      .find((pair) => pair.startsWith("remove_" + m.card + "="))
      ?.split("=")[1];
    return !!proof && digest(proof) === m.proof;
  }
  const removalCookie = {
    path: "/api/member",
    secure: secureOrigin,
    httpOnly: true,
    sameSite: "strict",
  };
  function member(key) {
    return (
      get(
        "SELECT members.*,cards.title,cards.color FROM members JOIN cards ON cards.id=members.card WHERE members.access=?",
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
    const proof = randomBytes(32).toString("hex");
    const key = atomic(db, () => {
      const memberId = enroll(db, card.id, data.name, data.email);
      const access = id();
      run(
        "UPDATE members SET access=?,proof=? WHERE id=?",
        access,
        digest(proof),
        memberId,
      );
      return access;
    });
    res.cookie("remove_" + card.id, proof, {
      ...removalCookie,
      maxAge: 180 * day,
    });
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
      canDelete: canDelete(req, m),
      member: { id: m.access, code: m.code, name: m.name, balance: m.balance },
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
    const m = member(req.params.id);
    if (!canDelete(req, m))
      fail(
        403,
        "Utilisez le navigateur d’inscription ou contactez votre commerce.",
      );
    run("DELETE FROM members WHERE id=?", m.id);
    res.clearCookie("remove_" + m.card, removalCookie);
    res.json({ ok: true });
  });
  app.get("/api/wallet/:id/:provider", (req, res) => {
    const m = member(req.params.id);
    if (publicCard(m.card).demo) missing();
    m.id = m.access;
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
    if (
      req.shop.employee &&
      !(req.method === "GET" && req.path === "/dashboard") &&
      !(req.method === "POST" && ["/operation", "/lookup"].includes(req.path))
    )
      fail(403, "Accès réservé au responsable.");
    next();
  });
  payments.routes(app, limit(12));
  app.post("/api/lookup", limit(45), (req, res) => {
    const value = z
      .string()
      .regex(/^[A-F0-9]{12}$/)
      .parse(req.body?.code);
    const m = get(
      "SELECT members.id,members.name,code,version,balance,card,joined FROM members JOIN cards ON cards.id=members.card WHERE code=? AND cards.shop=?",
      value,
      req.shop.id,
    );
    if (!m) missing();
    if (req.shop.employee) delete m.id;
    res.json(m);
  });
  function ownedMember(req) {
    const key = text(40).parse(req.body?.id);
    return (
      get(
        "SELECT members.id FROM members JOIN cards ON cards.id=members.card WHERE members.id=? AND cards.shop=?",
        key,
        req.shop.id,
      ) || missing()
    );
  }
  app.post("/api/profile", (req, res) => {
    const { id } = ownedMember(req);
    const member = get(
      "SELECT id,access,card,code,name,email,balance,version,joined FROM members WHERE id=?",
      id,
    );
    const events = all(
      "SELECT id,type,amount,time FROM events WHERE member=? ORDER BY time DESC,id DESC LIMIT 4",
      id,
    );
    res.json({ member, events });
  });
  const memberList = `SELECT m.id,m.code,m.card,m.name,m.email,m.balance,m.version,m.joined,
      coalesce((SELECT max(time) FROM events WHERE member=m.id AND type='visit'),m.joined) AS last
      FROM members m JOIN cards ON cards.id=m.card WHERE cards.shop=?`;
  app.post("/api/clients", (req, res) => {
    const { q, filter, page, exportAll } = z
      .object({
        q: z.string().trim().max(254).default(""),
        filter: text(40).default("all"),
        page: z.int().min(0).max(10000000).default(0),
        exportAll: z.boolean().default(false),
      })
      .parse(req.body);
    let query = memberList;
    const args = [req.shop.id];
    if (filter === "sleep") {
      query += " AND last<=?";
      args.push(Date.now() - 30 * day);
    } else if (filter !== "all") {
      query += " AND m.card=?";
      args.push(filter);
    }
    if (q) {
      query +=
        " AND instr(lower(m.name||' '||m.email||' '||m.code),lower(?))>0";
      args.push(q);
    }
    const ordered = query + " ORDER BY joined DESC,m.id";
    if (exportAll) return res.json({ rows: all(ordered, ...args) });
    res.json({
      total: get("SELECT count(*) n FROM (" + query + ")", ...args).n,
      rows: all(ordered + " LIMIT 10 OFFSET ?", ...args, page * 10),
    });
  });
  app.post("/api/reissue", (req, res) => {
    const m = ownedMember(req);
    run(
      "UPDATE members SET access=?,code=?,proof=NULL,version=version+1 WHERE id=?",
      id(),
      code(),
      m.id,
    );
    res.json({ ok: true });
  });
  app.delete("/api/members", (req, res) => {
    run("DELETE FROM members WHERE id=?", ownedMember(req).id);
    res.json({ ok: true });
  });
  const historyFrom =
    " FROM events e JOIN members m ON m.id=e.member JOIN cards c ON c.id=m.card WHERE c.shop=?";
  app.post("/api/history", (req, res) => {
    const { q, filter, page, member } = z
      .object({
        q: z.string().trim().max(254).default(""),
        filter: z.enum(["all", "join", "visit", "reward"]).default("all"),
        page: z.int().min(0).max(10000000).default(0),
        member: text(40).optional(),
      })
      .parse(req.body);
    let from = historyFrom;
    const args = [req.shop.id];
    if (member) {
      from += " AND e.member=?";
      args.push(member);
    }
    if (filter !== "all") {
      from += " AND e.type=?";
      args.push(filter);
    }
    if (q) {
      from += " AND instr(lower(m.name||' '||m.email||' '||m.code),lower(?))>0";
      args.push(q);
    }
    res.json({
      total: get("SELECT count(*) n" + from, ...args).n,
      rows: all(
        "SELECT e.*,m.name,m.card" +
          from +
          " ORDER BY e.time DESC,e.id DESC LIMIT 10 OFFSET ?",
        ...args,
        page * 10,
      ),
    });
  });
  app.get("/api/dashboard", (req, res) => {
    const { id, name, owner, email, demo, booking, review } = req.shop;
    const cards = all(
      "SELECT * FROM cards WHERE shop=? ORDER BY rowid DESC",
      id,
    );
    if (req.shop.employee) {
      const employee = get(
        "SELECT name FROM staff WHERE id=?",
        req.shop.employee,
      );
      return res.json({
        shop: { name, role: "staff", employee: employee.name },
        cards,
      });
    }
    const staff = all(
      "SELECT id,name,expires,invitation IS NOT NULL AS pending, EXISTS(SELECT 1 FROM sessions WHERE employee=staff.id AND sessions.expires>?) AS active FROM staff WHERE shop=? ORDER BY rowid DESC",
      Date.now(),
      id,
    );
    for (const card of cards)
      card.locked = !!get(
        "SELECT 1 FROM members WHERE card=? LIMIT 1",
        card.id,
      );
    const events = all(
      "SELECT e.*,m.name,m.card" +
        historyFrom +
        " ORDER BY e.time DESC,e.id DESC LIMIT 5",
      id,
    );
    const now = Date.now();
    const counts = all(
      "SELECT e.type,CAST((?-e.time)/86400000 AS INTEGER) age,count(*) n" +
        historyFrom +
        " AND e.time>? GROUP BY e.type,age",
      now,
      id,
      now - 180 * day,
    );
    const campaigns = all(
      "SELECT campaigns.* FROM campaigns JOIN cards ON cards.id=campaigns.card WHERE cards.shop=? ORDER BY created DESC",
      id,
    );
    res.json({
      shop: { name, owner, email, demo, booking, review },
      staff,
      counts,
      billing: payments.status(req.shop),
      cards,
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
  app.post("/api/operation", limit(120), (req, res) => {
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
        "INSERT INTO events(member,type,amount,time,employee) VALUES(?,?,?,?,?)",
        m.id,
        a.type,
        delta,
        Date.now(),
        req.shop.employee,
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
    if (!err.show && !err.status) console.error("Erreur interne CardApp");
    res.status(err.status || 500).json({
      error: err.show ? err.message : "Impossible de traiter la demande.",
    });
  });
  return app;
}
