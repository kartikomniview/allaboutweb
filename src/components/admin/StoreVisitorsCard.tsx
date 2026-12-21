"use client";

import { useEffect, useState } from "react";
import { getStoreStats, type StoreStats } from "@/lib/adminStore";
import { Card, Skeleton } from "./ui";

// The dashboard's "Store visitors" card: who's on the store now, today, all time and a
// bar for each of the last 7 days. The catalog counts each visitor once a day (see
// backend-api/src/stats.mjs) and skips the owner's own visits.

/** Refreshed this often while the dashboard is on screen. */
const REFRESH_MS = 30_000;

const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" });
/** "2026-12-21" → "Mon" (the date is already India's day, so read it as UTC). */
const dayLabel = (date: string) => weekday.format(new Date(`${date}T00:00:00Z`));
const dayTitle = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

export default function StoreVisitorsCard() {
  const [stats, setStats] = useState<StoreStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      getStoreStats()
        .then((next) => {
          if (cancelled) return;
          setStats(next);
          setFailed(false);
        })
        .catch(() => {
          if (!cancelled) setFailed(true); // keeps the last counts, if any
        });
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const days = stats?.days ?? [];
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const week = days.reduce((sum, d) => sum + d.visitors, 0);

  return (
    <Card className="admin-pop-in p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Store visitors</h2>
        {stats ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              stats.live > 0 ? "bg-emerald-50 text-emerald-700" : "bg-paper text-slate"
            }`}
            aria-live="polite"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${stats.live > 0 ? "bg-emerald-500" : "bg-slate/40"}`}
              aria-hidden
            />
            {stats.live > 0 ? `${stats.live.toLocaleString("en-IN")} viewing now` : "No one viewing now"}
          </span>
        ) : (
          !failed && <Skeleton className="h-5 w-24 rounded-full" />
        )}
      </div>

      {!stats && failed ? (
        <p className="mt-2 text-[11px] text-slate">Visitor counts are unavailable right now.</p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-2">
            {[
              { label: "Today", value: stats?.today },
              { label: "All time", value: stats?.total },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-md border border-line px-3 py-2">
                <dt className="text-[11px] font-medium text-slate">{label}</dt>
                <dd className="text-[19px] font-bold tabular-nums tracking-[-0.02em] text-ink">
                  {value === undefined ? <Skeleton className="mt-1 h-6 w-10" /> : value.toLocaleString("en-IN")}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-3">
            <p className="flex items-baseline justify-between text-[11px] text-slate">
              <span className="font-medium">Last 7 days</span>
              {stats && <span className="tabular-nums">{plural(week, "visitor", "visitors")}</span>}
            </p>
            {stats ? (
              <ol className="mt-2 grid h-[92px] grid-cols-7 items-end gap-1.5" aria-label="Visitors per day, last 7 days">
                {days.map((d, i) => {
                  const today = i === days.length - 1;
                  return (
                    <li
                      key={d.date}
                      className="flex h-full flex-col items-center justify-end gap-1"
                      title={`${dayTitle.format(new Date(`${d.date}T00:00:00Z`))}: ${plural(d.visitors, "visitor", "visitors")}`}
                    >
                      <span className="text-[10px] font-semibold tabular-nums text-ink">{d.visitors || ""}</span>
                      <span
                        className={`w-full rounded-sm transition-[height] duration-300 ease-out ${
                          d.visitors === 0 ? "bg-line" : today ? "bg-primary" : "bg-primary/35"
                        }`}
                        style={{ height: d.visitors ? `${Math.max((d.visitors / max) * 52, 4)}px` : "2px" }}
                        aria-hidden
                      />
                      <span className={`text-[10px] ${today ? "font-semibold text-ink" : "text-slate"}`}>
                        {today ? "Today" : dayLabel(d.date)}
                      </span>
                      <span className="sr-only">{plural(d.visitors, "visitor", "visitors")}</span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <Skeleton className="mt-2 h-[92px] w-full" />
            )}
          </div>
          {stats && failed && (
            <p className="mt-2 text-[10px] text-slate/80">Couldn&apos;t refresh. Showing the last counts.</p>
          )}
        </>
      )}
    </Card>
  );
}
