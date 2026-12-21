import type { NextRequest } from "next/server";
import { DEMO_STORE_SLUG, STORE_SLUG_RE } from "@/lib/catalogDomain";

// <store>.catalog24.in/track: the open catalog page pings this about once a minute
// (useVisitTracker), and it's forwarded to the API's POST /catalog/{store}/visit for the
// owner's "Store visitors" card. Sent from this server, so the API needs no CORS for the
// store subdomains. Always answers 204: counting a visit must never break the page.

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const VISITOR_ID_RE = /^[A-Za-z0-9-]{8,64}$/;
// Link previews and crawlers that run scripts.
const BOT_RE = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|headless|lighthouse/i;

const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

export async function POST(req: NextRequest, ctx: { params: Promise<{ store: string }> }) {
  const { store } = await ctx.params;
  if (!API_BASE || !STORE_SLUG_RE.test(store) || store === DEMO_STORE_SLUG) return done();
  if (BOT_RE.test(req.headers.get("user-agent") ?? "")) return done();

  let visitorId: unknown;
  try {
    ({ visitorId } = (await req.json()) as { visitorId?: unknown });
  } catch {
    return done();
  }
  if (typeof visitorId !== "string" || !VISITOR_ID_RE.test(visitorId)) return done();

  try {
    const res = await fetch(`${API_BASE}/catalog/${store}/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok && res.status !== 404) console.error(`Visit not recorded for ${store}: ${res.status}`);
  } catch (err) {
    console.error(`Visit not recorded for ${store}`, err);
  }
  return done();
}
