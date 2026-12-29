import { attachSite } from "./server/site.js";
import express from "express";
import { createApp } from "./server/app.js";
import { resolve } from "node:path";
const dev = process.argv.includes("--dev");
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
app.listen(Number(process.env.PORT || 3000), "0.0.0.0", () =>
  console.log("CardApp • port " + (process.env.PORT || 3000)),
);
