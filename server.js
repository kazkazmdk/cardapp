import { checkProduction } from "./server/production.js";
import { makePrivate, snapshot } from "./server/snapshots.js";
import { dirname } from "node:path";
import { day } from "./server/database.js";
import { attachSite } from "./server/site.js";
import express from "express";
import { createApp } from "./server/app.js";
import { resolve } from "node:path";
const dev = process.argv.includes("--dev");
const prod = process.env.NODE_ENV === "production";
if (prod) {
  if (dev) throw Error("Serveur de développement interdit en production.");
  checkProduction(process.env);
  process.umask(0o077);
  await makePrivate(dirname(process.env.DB_FILE));
  await makePrivate(process.env.BACKUP_DIR);
}
const app = createApp(process.env.DB_FILE, dev);
attachSite(app);
if (dev) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: {
      middlewareMode: true,
      fs: {
        deny: [
          ".env",
          ".env.*",
          "*.{crt,pem,p12}",
          "**/.git/**",
          "**/data/**",
          "**/server/**",
        ],
      },
    },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static("dist"));
  app.use((req, res, next) =>
    req.path.includes(".") ? res.sendStatus(404) : next(),
  );
  app.get("/{*path}", (req, res) => res.sendFile(resolve("dist/index.html")));
}
let backupTimer, saving;
if (prod) {
  const save = async () => {
    await snapshot(app.locals.db, process.env.BACKUP_DIR);
    app.locals.backupHealthy = true;
  };
  await save();
  backupTimer = setInterval(() => {
    if (saving) return;
    saving = save()
      .catch(() => {
        app.locals.backupHealthy = false;
        console.error("Échec de la sauvegarde quotidienne");
      })
      .finally(() => {
        saving = null;
      });
  }, day);
}
app.use((err, req, res, next) => {
  if (res.headersSent) return res.end();
  res
    .set("Cache-Control", "no-store")
    .sendStatus(err.status === 400 ? 400 : 500);
});
const server = app.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log("CardApp • port " + (process.env.PORT || 3000)),
);

function shutdown() {
  clearInterval(backupTimer);
  server.close(async () => {
    await saving;
    app.locals.db.close();
  });
}
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
