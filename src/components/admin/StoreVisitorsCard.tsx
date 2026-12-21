"use client";

import { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { getStoreStats, type StoreStats } from "@/lib/adminStore";
import { Card, Skeleton } from "./ui";

// The dashboard's "Customers" card, in plain words: how many customers are on the store
// right now, and how many came today and in total. The catalog counts each person once a day (see backend-api/src/stats.mjs) and skips the
// owner's own visits.

/** Refreshed this often while the dashboard is on screen. */
const REFRESH_MS = 30_000;

const num = (n: number) => n.toLocaleString("en-IN");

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

  const live = stats?.live ?? 0;

  return (
    <Card className="admin-pop-in p-3.5 sm:p-4">
      <h2 className="text-sm font-semibold text-ink">Customers</h2>

      {!stats && failed ? (
        <p className="mt-2 text-[12px] text-slate">We can&apos;t show your customers right now. Please check again later.</p>
      ) : (
        <>
          {/* Right now */}
          <div
            className={`mt-3 flex items-center gap-3 rounded-md px-3.5 py-3 ${live > 0 ? "bg-emerald-50" : "bg-paper"}`}
            aria-live="polite"
          >
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                live > 0 ? "bg-emerald-500 text-white" : "bg-white text-slate ring-1 ring-line"
              }`}
              aria-hidden
            >
              <Users className="h-5 w-5" />
            </span>
            {stats ? (
              <p className="min-w-0 text-[13px] leading-snug text-ink">
                {live > 0 ? (
                  <>
                    <span className="block text-[22px] font-bold leading-none tabular-nums">{num(live)}</span>
                    {live === 1 ? "customer is" : "customers are"} looking at your store right now
                  </>
                ) : (
                  <>
                    <span className="block font-semibold">Your store is open and ready for customers</span>
                    <span className="text-[12px] text-slate">Share your link today to bring more people in.</span>
                  </>
                )}
              </p>
            ) : (
              <span className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-3.5 w-3/4" />
              </span>
            )}
          </div>

          {/* Today and in total */}
          <dl className="mt-2.5 grid grid-cols-2 gap-2.5">
            {[
              { label: "Customers today", value: stats?.today },
              { label: "Customers so far", value: stats?.total },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-md border border-line px-3 py-2.5">
                <dt className="text-[11px] font-medium text-slate">{label}</dt>
                <dd className="mt-0.5 text-[20px] font-bold leading-tight tabular-nums tracking-[-0.02em] text-ink">
                  {value === undefined ? <Skeleton className="mt-1 h-6 w-12" /> : num(value)}
                </dd>
              </div>
            ))}
          </dl>

          {stats && failed && (
            <p className="mt-3 text-[10px] text-slate/80">Couldn&apos;t update just now. Showing the last numbers.</p>
          )}
        </>
      )}
    </Card>
  );
}
