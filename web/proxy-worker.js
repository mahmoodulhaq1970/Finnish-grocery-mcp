// Optional Cloudflare Worker that relays the web app's deal lookups to the
// Tjek API. Only needed if browsers are ever refused by the API directly.
// Deploy (free tier is plenty): dash.cloudflare.com → Workers → Create →
// paste this file → Deploy. Then put the worker's URL in the app under
// Settings → Deal service.
//
// It only forwards read-only GETs to the three paths the app uses, and only
// answers your own site, so it can't be used as an open proxy.

const ALLOWED_ORIGINS = [
  "https://mahmoodulhaq1970.github.io", // your GitHub Pages site
  "http://localhost:8080",
];
const ALLOWED_PATHS = ["/v2/offers/search", "/v2/offers", "/v2/dealers"];

export default {
  async fetch(request) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    const url = new URL(request.url);
    if (request.method !== "GET" || !ALLOWED_PATHS.includes(url.pathname)) {
      return new Response("Not found", { status: 404, headers: cors });
    }
    const upstream = await fetch(`https://api.etilbudsavis.dk${url.pathname}${url.search}`, {
      headers: { Accept: "application/json" },
      cf: { cacheTtl: 900, cacheEverything: true },
    });
    const res = new Response(upstream.body, upstream);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  },
};
