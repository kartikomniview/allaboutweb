"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCw, Users } from "lucide-react";
import { getStoreStats, type StoreStats } from "@/lib/adminStore";
import { ripple } from "./ripple";
import StoreReachArt from "./StoreReachArt";
import { Card, Skeleton } from "./ui";

// The dashboard's "Customers" card, in plain words: how many customers are on the store
// right now, and how many came today and in total. The catalog counts each person once a
// day (see backend-api/src/stats.mjs) and skips the owner's own visits.

/** Refreshed this often while the dashboard is on screen. */
const REFRESH_MS = 30_000;

const num = (n: number) => n.toLocaleString("en-IN");

export type StoreStatsState = {
  stats: StoreStats | null;
  failed: boolean;
  /** A refresh the owner asked for is running (the timed ones are quiet). */
  loading: boolean;
  /** Loads the numbers now. Never rejects. */
  refresh: () => Promise<void>;
};

/** The store's customer numbers: loaded at once, then every 30 seconds while the page is on screen. */
export function useStoreStats(): StoreStatsState {
  const [stats, setStats] = useState<StoreStats | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const mounted = useRef(true);

  const load = useCallback(async (quiet: boolean) => {
    if (!quiet) setLoading(true);
    try {
      const next = await getStoreStats();
      if (!mounted.current) return;
      setStats(next);
      setFailed(false);
    } catch {
      if (mounted.current) setFailed(true); // keeps the last counts, if any
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, []);
  const refresh = useCallback(() => load(false), [load]);

  useEffect(() => {
    mounted.current = true;
    const timed = () => {
      if (document.visibilityState === "visible") void load(true);
    };
    timed();
    const timer = setInterval(timed, REFRESH_MS);
    document.addEventListener("visibilitychange", timed);
    return () => {
      mounted.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", timed);
    };
  }, [load]);

  return { stats, failed, loading, refresh };
}

export default function StoreVisitorsCard({ stats, failed, loading, refresh }: StoreStatsState) {
  const live = stats?.live ?? 0;

  return (
    <Card className="admin-pop-in p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Customers</h2>
        <button
          type="button"
          onClick={() => void refresh()}
          onPointerDown={ripple}
          disabled={loading}
          aria-label={loading ? "Refreshing customer numbers" : "Refresh customer numbers"}
          title="Refresh"
          className="relative -mr-1.5 -my-1.5 grid h-9 w-9 place-items-center overflow-hidden rounded-full text-slate transition-colors hover:bg-paper hover:text-ink disabled:cursor-default"
        >
          <RotateCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
        </button>
      </div>

      {!stats && failed ? (
        <p className="mt-2 text-[12px] text-slate">We can&apos;t show your customers right now. Please check again later.</p>
      ) : (
        <>
          {/* Right now. No one on the store: an upbeat little scene instead of a zero. */}
          {stats && live === 0 ? (
            <div className="admin-fade-in mt-3 flex items-center gap-3 rounded-md bg-emerald-50/70 py-2 pl-1.5 pr-3.5 ring-1 ring-inset ring-emerald-600/10">
              <StoreReachArt className="h-20 w-[128px] shrink-0" />
              <div className="min-w-0" aria-live="polite">
                <p className="text-[13px] font-semibold leading-snug text-ink">Your store is open and reaching people</p>
                <p className="mt-0.5 text-[12px] leading-snug text-emerald-800">
                  Keep sharing your link. Every share brings new customers your way.
                </p>
              </div>
            </div>
          ) : (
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
                <span className="block text-[22px] font-bold leading-none tabular-nums">{num(live)}</span>
                {live === 1 ? "customer is" : "customers are"} looking at your store right now
              </p>
            ) : (
              <span className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-5 w-10" />
                <Skeleton className="h-3.5 w-3/4" />
              </span>
            )}
          </div>
          )}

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
