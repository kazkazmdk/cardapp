import { createApp } from "../server/app.js";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { day } from "../server/database.js";
import assert from "node:assert/strict";

// Synthetic data only. No configured database or live endpoint is used.
const app = createApp(":memory:");
const db = app.locals.db;
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const token = "a".repeat(64);
const now = Date.now();
try {
  db.prepare("INSERT INTO shops(id,demo,created) VALUES('shop',0,?)").run(now);
  db.prepare("INSERT INTO sessions(token,shop,expires) VALUES(?,'shop',?)").run(
    createHash("sha256").update(token).digest("hex"),
    now + day,
  );
  db.exec(`
 BEGIN;
 INSERT INTO cards(id,shop,title) VALUES('card','shop','Test');
 WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM seq WHERE i<10000)
 INSERT INTO members(id,access,code,card,name,email,joined,balance)
 SELECT i,'link-'||i,printf('%012X',i),'card','Client '||i,'',${now}-i*1000,10 FROM seq;
 WITH RECURSIVE seq(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM seq WHERE i<100000)
 INSERT INTO events(member,type,amount,time)
 SELECT ((i-1)%10000)+1,'visit',1,${now}-i*10000 FROM seq;
 COMMIT;`);
  for (const [path, body] of [
    ["dashboard"],
    ["clients", { page: 250 }],
    ["history", { page: 3000 }],
  ]) {
    const times = [];
    let size;
    for (let i = 0; i < 10; i++) {
      const start = performance.now();
      const res = await fetch(
        "http://127.0.0.1:" + server.address().port + "/api/" + path,
        {
          method: body ? "POST" : "GET",
          headers: {
            cookie: "cardapp=" + token,
            "Content-Type": "application/json",
            "X-CardApp": "1",
          },
          body: body ? JSON.stringify(body) : undefined,
        },
      );
      const result = await res.text();
      times.push(performance.now() - start);
      assert.equal(res.status, 200);
      const data = JSON.parse(result);
      if (body) {
        assert.equal(data.total, path === "clients" ? 10000 : 100000);
        assert.equal(data.rows.length, 10);
      } else {
        assert.equal(data.events.length, 5);
        assert.equal(
          data.counts.reduce((sum, c) => sum + c.n, 0),
          100000,
        );
        assert.ok(!data.members);
      }
      size = Buffer.byteLength(result);
    }
    times.sort((a, b) => a - b);
    console.log(
      path,
      Math.round((times[4] + times[5]) / 2) + " ms (médiane)",
      Math.round(times.at(-1)) + " ms (max)",
      size + " octets",
    );
  }
} finally {
  server.close();
  db.close();
}
