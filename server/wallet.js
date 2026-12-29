import { readFileSync } from "node:fs";
import { PKPass } from "passkit-generator";
import jwt from "jsonwebtoken";

const env = process.env;
export const wallets = {
  apple: Boolean(
    env.APPLE_PASS_ID &&
    env.APPLE_TEAM_ID &&
    env.APPLE_WWDR &&
    env.APPLE_CERT &&
    env.APPLE_KEY &&
    env.PUBLIC_URL,
  ),
  google: Boolean(
    env.GOOGLE_WALLET_ACCOUNT && env.GOOGLE_WALLET_CLASS_ID && env.PUBLIC_URL,
  ),
};
const url = (m) => new URL("/carte/" + m.id, env.PUBLIC_URL).href;

// The Wallet carries a stable identifier. The live balance stays on the linked web card.
export function apple(m) {
  const pass = new PKPass(
    {
      "icon.png": readFileSync("public/icon.png"),
      "icon@2x.png": readFileSync("public/icon@2x.png"),
      "icon@3x.png": readFileSync("public/icon@3x.png"),
    },
    {
      wwdr: readFileSync(env.APPLE_WWDR),
      signerCert: readFileSync(env.APPLE_CERT),
      signerKey: readFileSync(env.APPLE_KEY),
      signerKeyPassphrase: env.APPLE_KEY_PASSWORD,
    },
    {
      organizationName: m.title,
      passTypeIdentifier: env.APPLE_PASS_ID,
      teamIdentifier: env.APPLE_TEAM_ID,
      serialNumber: m.id,
      description: "Carte de fidélité",
      logoText: m.title,
      backgroundColor: `rgb(${m.color
        .slice(1)
        .match(/../g)
        .map((pair) => parseInt(pair, 16))
        .join(", ")})`,
      foregroundColor: "rgb(255,255,255)",
      labelColor: "rgb(235,232,255)",
    },
  );
  pass.type = "storeCard";
  pass.primaryFields.push({ key: "member", label: "MEMBRE", value: m.name });
  pass.backFields.push({
    key: "link",
    label: "Voir ma carte et mon solde",
    value: url(m),
  });
  pass.setBarcodes({
    format: "PKBarcodeFormatQR",
    message: m.code,
    messageEncoding: "iso-8859-1",
    altText: m.code,
  });
  return pass.getAsBuffer();
}
export function google(m) {
  const key = JSON.parse(readFileSync(env.GOOGLE_WALLET_ACCOUNT, "utf8"));
  const cls = env.GOOGLE_WALLET_CLASS_ID;
  const local = (value) => ({ defaultValue: { language: "fr-FR", value } });
  const obj = {
    id: cls.split(".")[0] + "." + m.id,
    classId: cls,
    state: "ACTIVE",
    genericType: "GENERIC_OTHER",
    cardTitle: local(m.title),
    header: local(m.name),
    hexBackgroundColor: m.color,
    barcode: { type: "QR_CODE", value: m.code, alternateText: m.code },
    linksModuleData: {
      uris: [
        { uri: url(m), description: "Ma carte et mon solde", id: "balance" },
      ],
    },
  };
  const token = jwt.sign(
    {
      iss: key.client_email,
      aud: "google",
      typ: "savetowallet",
      origins: [new URL(env.PUBLIC_URL).origin],
      payload: { genericObjects: [obj] },
    },
    key.private_key,
    { algorithm: "RS256" },
  );
  return "https://pay.google.com/gp/v/save/" + token;
}
