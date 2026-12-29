import express from "express";
import { once } from "node:events";
import { cp, mkdir, writeFile, readdir, rm } from "node:fs/promises";

const check = process.argv.includes("--check");
if (check) process.env.PUBLIC_URL = "http://localhost:8787";
const env = process.env;
const { checkProduction } = await import("../server/production.js");
const origin = check
  ? new URL(env.PUBLIC_URL)
  : checkProduction(env, { webOnly: true });
const { attachSite, publicPaths } = await import("../server/site.js");
const app = express();
attachSite(app);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const out = check ? ".cloudflare/check" : ".cloudflare/release";
const dir = out + "/assets";
try {
  await rm(out, { force: true, recursive: true });
  await mkdir(dir + "/pages", { recursive: true });
  await cp("dist", dir, { recursive: true });
  const assets = (await readdir(dir, { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && f.name !== "index.html")
    .map((f) => f.parentPath.slice(dir.length) + "/" + f.name);
  const pages = [];
  const html = [
    ...publicPaths,
    "/mentions-legales",
    "/conditions",
    "/confidentialite",
  ];
  const extra = [
    "/robots.txt",
    "/sitemap.xml",
    "/modeles.json",
    "/observatoire/donnees.csv",
  ];
  for (const path of [...html, ...extra]) {
    const file = html.includes(path)
      ? "/pages/" + pages.length + ".html"
      : path;
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + path,
      { redirect: "error" },
    );
    const body = await response.text();
    if (
      !response.ok ||
      (!check && body.includes("À renseigner avant ouverture"))
    )
      throw Error("Page incomplète " + path);
    if (
      html.includes(path) &&
      !body.includes('rel="canonical" href="' + origin.origin + path + '"')
    )
      throw Error("Adresse canonique incorrecte " + path);
    if (html.includes(path)) pages.push([path, file]);
    else assets.push(path);
    await mkdir(dir + file.substring(0, file.lastIndexOf("/")), {
      recursive: true,
    });
    await writeFile(dir + file, body);
  }
  await writeFile(
    out + "/entry.js",
    `import {worker} from "../../cloudflare/worker.js";
 export default worker(new Map(${JSON.stringify(pages)}),new Set(${JSON.stringify(assets)}));`,
  );
  const config = {
    name: "cardapp",
    main: "entry.js",
    compatibility_date: "2026-03-01",
    workers_dev: false,
    preview_urls: false,
    observability: { enabled: false },
    vars: { PUBLIC_URL: origin.origin },
    assets: {
      binding: "ASSETS",
      directory: "assets",
      html_handling: "none",
      run_worker_first: true,
    },
    ...(check
      ? {}
      : {
          routes: [{ pattern: origin.hostname, custom_domain: true }],
          vpc_services: [{ binding: "API", service_id: env.VPC_SERVICE_ID }],
        }),
  };
  await writeFile(out + "/wrangler.json", JSON.stringify(config, null, 2));
  console.log(
    publicPaths.length +
      " pages SEO et 3 pages légales générées pour " +
      origin.origin,
  );
} finally {
  server.close();
}
