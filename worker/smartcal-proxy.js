// SmartCal dedicated CORS proxy (Cloudflare Worker).
//
// Purpose: replace public CORS proxies (AllOrigins, CodeTabs, ...) for the
// few price/news sources that do not send CORS headers. Only allowlisted
// https hosts may be fetched, GET only, responses cached briefly at the edge.
//
// Deploy: Cloudflare dashboard -> Workers & Pages -> Create -> paste this
// file -> Deploy. Then put the worker URL in SMARTCAL_PROXY_BASE in app.js.

const ALLOWED_HOSTS = new Set([
  // Market prices
  "call4.tgju.org", "call5.tgju.org", "www.tgju.org",
  "api.nobitex.ir", "api.wallex.ir", "api.tetherland.com",
  // News feeds
  "www.isna.ir", "www.mehrnews.com", "www.irna.ir", "www.eghtesadnews.com",
  "www.zoomit.ir", "digiato.com", "www.varzesh3.com",
  "feeds.bbci.co.uk", "feeds.npr.org", "www.theverge.com"
]);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405, headers: CORS_HEADERS });
    }
    const target = new URL(request.url).searchParams.get("url") || "";
    let upstream;
    try {
      upstream = new URL(target);
    } catch (e) {
      return new Response("Bad url", { status: 400, headers: CORS_HEADERS });
    }
    if (upstream.protocol !== "https:" || !ALLOWED_HOSTS.has(upstream.hostname)) {
      return new Response("Host not allowed", { status: 403, headers: CORS_HEADERS });
    }
    const res = await fetch(upstream.toString(), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SmartCalProxy/1.0)",
        "Accept": "application/json, text/plain, application/rss+xml, */*"
      },
      cf: { cacheTtl: 60, cacheEverything: true }
    });
    const body = await res.text();
    if (body.length > 2_000_000) {
      return new Response("Upstream response too large", { status: 502, headers: CORS_HEADERS });
    }
    return new Response(body, {
      status: res.status,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": res.headers.get("Content-Type") || "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=60"
      }
    });
  }
};
