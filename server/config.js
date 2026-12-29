// One public origin for metadata, session cookies and browser writes.
export function readOrigin(value) {
  if (!value) return null;
  const url = new URL(value);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/" ||
    (url.protocol !== "https:" && !(local && url.protocol === "http:"))
  ) {
    throw Error(
      "PUBLIC_URL doit être une origine HTTPS sans chemin. HTTP est réservé à localhost.",
    );
  }
  return url.origin;
}
export const publicOrigin = readOrigin(process.env.PUBLIC_URL);
export const secureOrigin = publicOrigin?.startsWith("https://") || false;
