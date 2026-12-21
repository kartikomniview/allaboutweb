import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase.mjs";
import { HttpError } from "./http.mjs";
import { getStore, isStoreActive } from "./stores.mjs";

// Store visitors, for the owner's dashboard. The catalog page pings
// POST /catalog/{store}/visit about once a minute while it's open.
//
// storeStats/{slug}                       { total }               // visitors, all time
// storeStats/{slug}/days/{YYYY-MM-DD}     { visitors }            // visitors that day (IST)
// storeStats/{slug}/live/{visitorId}      { lastSeen, day, expiresAt }
//
// A visitor counts once per day: the live doc remembers the day it was last counted.
// "Viewing now" is the live docs pinged in the last LIVE_WINDOW_MS. A Firestore TTL
// policy on the `live` collection group (field expiresAt) deletes old live docs.

const STATS = "storeStats";
const VISITOR_ID_RE = /^[A-Za-z0-9-]{8,64}$/;
const DEMO_STORE = "demo";

/** Pinged within this long: viewing now. The page pings every 60 s. */
const LIVE_WINDOW_MS = 2 * 60 * 1000;
/** A live doc outlives the day it counted, so a same-day return isn't counted again. */
const LIVE_KEEP_MS = 48 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const STATS_DAYS = 7;

// YYYY-MM-DD in India (no daylight saving, so whole days apart stay whole days apart).
const istDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
export const dayKey = (ms) => istDay.format(new Date(ms));

/** The last `count` days, oldest first, ending today. */
export const lastDays = (now, count = STATS_DAYS) =>
  Array.from({ length: count }, (_, i) => dayKey(now - (count - 1 - i) * DAY_MS));

export const isVisitorId = (value) => typeof value === "string" && VISITOR_ID_RE.test(value);

// Whether a store takes visits. Pinged often, so a warm Lambda remembers the answer briefly.
const STORE_CACHE_MS = 5 * 60 * 1000;
const storeCache = new Map();
async function storeTakesVisits(slug) {
  const cached = storeCache.get(slug);
  if (cached && cached.until > Date.now()) return cached.ok;
  const store = await getStore(slug);
  const ok = !!store && isStoreActive(store) && slug !== DEMO_STORE;
  storeCache.set(slug, { ok, until: Date.now() + STORE_CACHE_MS });
  return ok;
}

const statsRef = (slug) => db().collection(STATS).doc(slug);

// POST /catalog/{store}/visit  { visitorId }
export async function recordVisit(slug, body) {
  const visitorId = body?.visitorId;
  if (!isVisitorId(visitorId)) throw new HttpError(400, "BAD_REQUEST", "A valid visitorId is required");
  if (!(await storeTakesVisits(slug))) return; // unknown, deactivated or demo: not counted

  const now = Date.now();
  const today = dayKey(now);
  const stats = statsRef(slug);
  const live = stats.collection("live").doc(visitorId);

  await db().runTransaction(async (tx) => {
    const seen = await tx.get(live);
    const newToday = seen.get("day") !== today;
    tx.set(live, {
      lastSeen: Timestamp.fromMillis(now),
      day: today,
      expiresAt: Timestamp.fromMillis(now + LIVE_KEEP_MS),
    });
    if (newToday) {
      tx.set(stats.collection("days").doc(today), { visitors: FieldValue.increment(1) }, { merge: true });
      tx.set(stats, { total: FieldValue.increment(1) }, { merge: true });
    }
  });
}

// GET /store/stats
export async function storeStats(slug) {
  const now = Date.now();
  const stats = statsRef(slug);
  const days = lastDays(now);

  const [liveCount, totals, dayDocs] = await Promise.all([
    stats
      .collection("live")
      .where("lastSeen", ">=", Timestamp.fromMillis(now - LIVE_WINDOW_MS))
      .count()
      .get(),
    stats.get(),
    db().getAll(...days.map((day) => stats.collection("days").doc(day))),
  ]);

  const visitorsOf = (doc) => (doc?.exists ? Number(doc.get("visitors")) || 0 : 0);
  const perDay = days.map((date, i) => ({ date, visitors: visitorsOf(dayDocs[i]) }));
  return {
    live: liveCount.data().count,
    today: perDay[perDay.length - 1].visitors,
    total: totals.exists ? Number(totals.get("total")) || 0 : 0,
    days: perDay,
  };
}

// When a store is deleted: its visitor counts too. Best effort, never throws.
export async function deleteStoreStats(slug) {
  try {
    await db().recursiveDelete(statsRef(slug));
  } catch (err) {
    console.error("Store stats cleanup failed", err);
  }
}
