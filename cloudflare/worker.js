// Static site, merchant shell and customer shell share the same HTTPS origin.
// Private URLs are never passed to the asset store or written to application logs.
const policy = {
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; frame-ancestors 'none'; form-action 'self'; object-src 'none'; connect-src 'self'",
  "Strict-Transport-Security": "max-age=31536000",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(self), microphone=(), geolocation=()",
  "X-Frame-Options": "DENY",
  "Cross-Origin-Opener-Policy": "same-origin",
};
function protect(response, privateRoute) {
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(policy)) headers.set(k, v);
  if (privateRoute || response.status >= 400) {
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return new Response(response.body, { status: response.status, headers });
}
function error(status) {
  return protect(
    Response.json(
      { error: status === 404 ? "Page introuvable." : "Service indisponible." },
      { status },
    ),
    true,
  );
}
async function backend(request, env, url) {
  const ip = request.headers.get("CF-Connecting-IP");
  if (!ip || !env.API || !/^[a-f0-9]{64}$/.test(env.GATEWAY_SECRET || ""))
    return error(503);
  const headers = new Headers();
  for (const name of [
    "content-type",
    "cookie",
    "x-cardapp",
    "origin",
    "sec-fetch-site",
    "stripe-signature",
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("X-CardApp-Gateway", env.GATEWAY_SECRET);
  headers.set("X-CardApp-IP", ip);
  const target = new URL("http://api:3000");
  target.pathname = url.pathname;
  target.search = url.search;
  const upstream = await env.API.fetch(
    new Request(target, {
      method: request.method,
      headers,
      body: request.body,
      redirect: "manual",
    }),
  );
  return protect(upstream, true);
}

export function worker(pages, assets) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const path = url.pathname;
      const safe = request.method === "GET" || request.method === "HEAD";
      const expected = new URL(env.PUBLIC_URL);
      if (url.host !== expected.host) return error(404);
      if (url.protocol !== "https:" && expected.protocol === "https:") {
        if (!safe) return error(403);
        url.protocol = "https:";
        return protect(Response.redirect(url.href, 308), true);
      }
      try {
        if (
          path.startsWith("/api/") ||
          (path === "/observatoire/comparer" && url.search)
        )
          return await backend(request, env, url);
        if (!safe) return error(405);
        if (
          path === "/pricing" ||
          path === "/index.html" ||
          (path.endsWith("/") && pages.has(path.slice(0, -1)))
        ) {
          url.pathname =
            path === "/pricing"
              ? "/tarifs"
              : path === "/index.html"
                ? "/"
                : path.slice(0, -1);
          return protect(Response.redirect(url.href, 301), false);
        }
        const privateRoute =
          /^\/(demo|app|inscription|connexion|recuperation|(carte|rejoindre)\/[\w-]+)$/.test(
            path,
          );
        const asset = privateRoute
          ? "/index.html"
          : pages.get(path) || (assets.has(path) ? path : null);
        if (!asset) return error(404);
        url.pathname = asset;
        url.search = "";
        const res = await env.ASSETS.fetch(
          new Request(url, { method: request.method }),
        );
        const out = protect(res, privateRoute);
        if (path === "/observatoire/donnees.csv") {
          out.headers.set(
            "Content-Disposition",
            'attachment; filename="cardapp-observatoire-2026.csv"',
          );
          out.headers.set("X-Robots-Tag", "noindex");
        }
        return out;
      } catch {
        return error(502);
      }
    },
  };
}
