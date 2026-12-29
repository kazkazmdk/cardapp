import { isIP } from "node:net";
import { timingSafeEqual, createPrivateKey } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, resolve, dirname } from "node:path";
import { z } from "zod";
import { readOrigin } from "./config.js";

export function checkProduction(env, { webOnly = false } = {}) {
  const missing = new Set();
  function need(...fields) {
    for (const k of fields) if (!env[k]?.trim()) missing.add(k);
  }
  need(
    "PUBLIC_URL",
    "PUBLISHER_NAME",
    "PUBLISHER_ADDRESS",
    "PUBLISHER_REGISTER",
    "PUBLISHER_DIRECTOR",
    "PUBLISHER_PHONE",
    "CONTACT_EMAIL",
    "HOST_DETAILS",
  );
  let url;
  try {
    url = new URL(readOrigin(env.PUBLIC_URL));
  } catch {}
  if (
    !url ||
    url.protocol !== "https:" ||
    !url.hostname.includes(".") ||
    isIP(url.hostname) ||
    url.port ||
    /\.(example|test|localhost|invalid)$/.test(url.hostname)
  )
    missing.add("PUBLIC_URL");
  if (!z.email().safeParse(env.CONTACT_EMAIL).success)
    missing.add("CONTACT_EMAIL");
  if (env.LEGAL_APPROVED !== "yes") missing.add("LEGAL_APPROVED");
  if (webOnly) {
    need("VPC_SERVICE_ID");
    if (env.CARDAPP_STATIC_BILLING === "yes" && env.STRIPE_TESTED !== "yes")
      missing.add("STRIPE_TESTED");
  } else {
    need("DB_FILE", "BACKUP_DIR", "RESEND_API_KEY", "MAIL_FROM");
    if (!z.email().safeParse(env.MAIL_FROM).success) missing.add("MAIL_FROM");
    if (!/^[a-f0-9]{64}$/.test(env.GATEWAY_SECRET || ""))
      missing.add("GATEWAY_SECRET");
    if (!isAbsolute(env.DB_FILE || "")) missing.add("DB_FILE");
    if (
      !isAbsolute(env.BACKUP_DIR || "") ||
      resolve(env.BACKUP_DIR || ".") === dirname(resolve(env.DB_FILE || "."))
    )
      missing.add("BACKUP_DIR");
    const groups = {
      STRIPE: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"],
      APPLE: [
        "APPLE_PASS_ID",
        "APPLE_TEAM_ID",
        "APPLE_WWDR",
        "APPLE_CERT",
        "APPLE_KEY",
      ],
      GOOGLE: ["GOOGLE_WALLET_ACCOUNT", "GOOGLE_WALLET_CLASS_ID"],
    };
    for (const [name, fields] of Object.entries(groups)) {
      if (!fields.some((k) => env[k])) continue;
      need(...fields);
      if (env[name + "_TESTED"] !== "yes") missing.add(name + "_TESTED");
      if (
        name === "STRIPE" &&
        (!/^sk_live_/.test(env.STRIPE_SECRET_KEY) ||
          !/^whsec_/.test(env.STRIPE_WEBHOOK_SECRET))
      )
        missing.add("STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET");
      if (name === "APPLE")
        for (const k of ["APPLE_KEY", "APPLE_WWDR", "APPLE_CERT"])
          if (!env[k] || !existsSync(env[k])) missing.add(k);
      if (name === "GOOGLE") {
        try {
          const key = JSON.parse(
            readFileSync(env.GOOGLE_WALLET_ACCOUNT, "utf8"),
          );
          createPrivateKey(key.private_key);
          if (!key.client_email) missing.add("GOOGLE_WALLET_ACCOUNT");
        } catch {
          missing.add("GOOGLE_WALLET_ACCOUNT");
        }
      }
    }
  }
  if (missing.size)
    throw Error(
      "Configuration de production manquante ou invalide — " +
        [...missing].join(", "),
    );
  return url;
}

// Only the Worker can assert a visitor address. Ignore any browser-supplied forwarding headers.
export function gateway(secret) {
  const expected = Buffer.from(secret);
  return (req, res, next) => {
    const key = Buffer.from(req.get("x-cardapp-gateway") || "");
    const ip = req.get("x-cardapp-ip");
    if (
      key.length !== expected.length ||
      !timingSafeEqual(key, expected) ||
      !isIP(ip)
    ) {
      return res.set("Cache-Control", "no-store").sendStatus(403);
    }
    delete req.headers["x-forwarded-for"];
    delete req.headers.forwarded;
    delete req.headers["x-cardapp-gateway"];
    Object.defineProperty(req, "ip", { value: ip });
    next();
  };
}
