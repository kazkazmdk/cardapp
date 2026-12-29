import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export const id = () => randomBytes(18).toString("base64url");
export const code = () => randomBytes(6).toString("hex").toUpperCase();
export const day = 86400000;
export function open(file) {
  if (file !== ":memory:")
    mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS shops(
 id TEXT PRIMARY KEY, name TEXT, owner TEXT, email TEXT UNIQUE, password TEXT, demo INTEGER,
 booking TEXT DEFAULT '',review TEXT DEFAULT '', created INTEGER);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,shop TEXT REFERENCES shops ON DELETE CASCADE, expires INTEGER);
 CREATE TABLE IF NOT EXISTS cards(
 id TEXT PRIMARY KEY, shop TEXT REFERENCES shops ON DELETE CASCADE, title TEXT, reward TEXT, goal INTEGER, kind TEXT, color TEXT, symbol TEXT, logo TEXT, active INTEGER DEFAULT 1);
 CREATE TABLE IF NOT EXISTS members(
 id TEXT PRIMARY KEY, card TEXT REFERENCES cards ON DELETE CASCADE, code TEXT UNIQUE, name TEXT, email TEXT, balance INTEGER DEFAULT 0, version INTEGER DEFAULT 0, joined INTEGER);
 CREATE UNIQUE INDEX IF NOT EXISTS member_email ON members(card,email) WHERE email != '';
 CREATE TABLE IF NOT EXISTS events(
 id INTEGER PRIMARY KEY, member TEXT REFERENCES members ON DELETE CASCADE, type TEXT, amount INTEGER, time INTEGER);
 CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY, card TEXT REFERENCES cards ON DELETE CASCADE,title TEXT, message TEXT, until INTEGER,created INTEGER);
 CREATE INDEX IF NOT EXISTS demo_expiry ON shops(created) WHERE demo=1;
 CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
 CREATE INDEX IF NOT EXISTS sessions_shop ON sessions(shop);
 CREATE INDEX IF NOT EXISTS campaigns_card ON campaigns(card);
 CREATE INDEX IF NOT EXISTS cards_shop ON cards(shop);
 CREATE INDEX IF NOT EXISTS members_card ON members(card);
 CREATE INDEX IF NOT EXISTS events_member ON events(member);
 `);
  if (
    !db
      .prepare("PRAGMA table_info(campaigns)")
      .all()
      .some((c) => c.name === "inactive")
  ) {
    db.exec(
      "ALTER TABLE campaigns ADD COLUMN inactive INTEGER NOT NULL DEFAULT 0",
    );
  }
  if (
    !db
      .prepare("PRAGMA table_info(shops)")
      .all()
      .some((column) => column.name === "recovery_hash")
  ) {
    db.exec("ALTER TABLE shops ADD COLUMN recovery_hash TEXT");
  }
  db.exec(`
    CREATE TABLE IF NOT EXISTS staff(
      id TEXT PRIMARY KEY, shop TEXT NOT NULL REFERENCES shops ON DELETE CASCADE,
      name TEXT NOT NULL, invitation TEXT UNIQUE, expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS staff_shop ON staff(shop);
    CREATE TABLE IF NOT EXISTS mail_codes(
      email TEXT, purpose TEXT, hash TEXT NOT NULL, expires INTEGER NOT NULL,
      remaining INTEGER NOT NULL, PRIMARY KEY(email,purpose));
    CREATE INDEX IF NOT EXISTS mail_expiry ON mail_codes(expires);
    CREATE INDEX IF NOT EXISTS recent_events ON events(member,time DESC,id DESC);
  `);
  for (const [table, column, definition] of [
    ["members", "access", "TEXT"],
    ["members", "proof", "TEXT"],
    ["shops", "verified", "INTEGER NOT NULL DEFAULT 0"],
    ["sessions", "employee", "TEXT REFERENCES staff(id) ON DELETE CASCADE"],
    ["events", "employee", "TEXT REFERENCES staff(id) ON DELETE SET NULL"],
  ]) {
    if (
      !db
        .prepare(`PRAGMA table_info(${table})`)
        .all()
        .some((c) => c.name === column)
    )
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
  db.exec(`
    UPDATE members SET access=id WHERE access IS NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS member_access ON members(access);
    CREATE INDEX IF NOT EXISTS staff_sessions ON sessions(employee);
    CREATE INDEX IF NOT EXISTS staff_events ON events(employee);
  `);
  db.prepare("DELETE FROM mail_codes WHERE expires<=?").run(Date.now());
  db.prepare("DELETE FROM shops WHERE demo=1 AND created<=?").run(
    Date.now() - day,
  );
  db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
  return db;
}
export function atomic(db, fn) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const res = fn();
    db.exec("COMMIT");
    return res;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function enroll(db, card, name, email, now = Date.now()) {
  const member = id();
  db.prepare(
    "INSERT INTO members(id,card,code,name,email,joined,access) VALUES(?,?,?,?,?,?,?)",
  ).run(member, card, code(), name, email, now, member);
  db.prepare(
    "INSERT INTO events(member,type,amount,time) VALUES(?,'join',0,?)",
  ).run(member, now);
  return member;
}
export function seed(db, shop) {
  const card = id();
  db.prepare(
    "INSERT INTO cards(id,shop,title,reward,goal,kind,color,symbol,logo) VALUES(?,?,?,?,?,?,?,?,?)",
  ).run(
    card,
    shop,
    "Maison Moka",
    "Un café offert",
    8,
    "stamp",
    "#2543ed",
    "coffee",
    "",
  );
  const names = [
    "Léa",
    "Lucas",
    "Manon",
    "Hugo",
    "Chloé",
    "Raphaël",
    "Camille",
    "Saïd",
    "Louise",
    "Jules",
    "Inès",
    "Nina",
    "Lou",
    "Martin",
    "Élodie",
    "Jade",
    "Yanis",
    "Mehdi",
    "Lina",
    "Jeanne",
    "Emma",
    "Gabriel",
    "Alice",
    "Enzo",
    "Sarah",
    "Sofia",
    "Thomas",
    "Paul",
    "Zoé",
    "Julien",
    "Clara",
    "Karim",
    "Anna",
    "Théo",
    "Amélie",
    "Marc",
    "Noémie",
    "Adam",
    "Maëlys",
    "Nora",
    "Pierre",
  ];
  const lasts = [
    "Martin",
    "Dubois",
    "Garcia",
    "Petit",
    "Moreau",
    "Roux",
    "Leroy",
    "Nguyen",
    "Bernard",
    "Benali",
    "Dupont",
    "Gomez",
    "Diallo",
    "Robert",
    "Blanc",
    "Fontaine",
    "Durand",
    "Fernandez",
    "Simon",
    "Laurent",
    "Lopez",
    "Perrin",
    "Renaud",
    "Fournier",
    "Lefèvre",
    "Mercier",
    "Rossi",
    "Boyer",
    "Girard",
    "Costa",
    "Richard",
  ];
  const members = [];
  let state = 313;
  const rand = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const now = Date.now();
  const add = (time, name) => {
    const i = members.length;
    members.push({
      id: enroll(
        db,
        card,
        name || names[i % names.length] + " " + lasts[(i * 13) % lasts.length],
        "",
        time,
      ),
      balance: 0,
    });
  };
  const insert = db.prepare(
    "INSERT INTO events(member,type,amount,time) VALUES(?,?,?,?)",
  );
  const visit = (m, time) => {
    if (m.balance >= 8) {
      insert.run(m.id, "reward", -8, time - 5000);
      m.balance -= 8;
    }
    m.balance++;
    insert.run(m.id, "visit", 1, time);
  };
  for (let i = 0; i < 80; i++) add(now - 65 * day + i * 60000);
  const series = [
    22, 28, 25, 32, 41, 38, 27, 30, 44, 52, 47, 40, 43, 35, 33, 48, 56, 62, 54,
    46, 49, 38, 42, 59, 68, 64, 55, 61, 72, 65,
  ];
  for (let i = 59; i >= 0; i--) {
    const start = now - (i + 1) * day;
    const joins =
      i > 29 ? 4 + Math.floor(rand() * 5) : 5 + Math.floor(rand() * 7);
    for (let j = 0; j < joins; j++)
      add(Math.floor(start + rand() * day * 0.27));
    const count =
      i > 29
        ? Math.floor(10 + 0.61 * series[(i + 7) % 30] + rand() * 7)
        : series[29 - i];
    for (let j = 0; j < count; j++) {
      const m = members[Math.floor(rand() ** 1.55 * members.length)];
      visit(m, Math.floor(start + day * (0.32 + (0.59 * j) / count)));
    }
  }
  add(now - 51 * 60000, "Nina Laurent");
  const ready = members.find((m) => m.balance === 8);
  if (ready) {
    insert.run(ready.id, "reward", -8, now - 26 * 60000);
    ready.balance = 0;
  }
  add(now - 14 * 60000, "Lucas Morel");
  visit(
    members.find((m) => m.balance === 4),
    now - 3 * 60000,
  );
  const save = db.prepare("UPDATE members SET balance=? WHERE id=?");
  for (const m of members) save.run(m.balance, m.id);
}
