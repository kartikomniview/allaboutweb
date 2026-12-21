"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { isOverlayOpen } from "./ecatalog/useOverlay";

// Pull down to refresh, for phones and tablets (below lg, where the window scrolls): at
// the top of the page, pulling down shows a round arrow under the top bar; let go past
// the line and it spins while `onRefresh` runs. The browser's own pull-to-refresh (a
// full page reload, and none at all in the installed app) is turned off on this page.

/** How far the finger must pull (after damping) to refresh. */
const THRESHOLD = 64;
const MAX_PULL = 96;
/** The spinner shows at least this long, so a quick refresh still reads as one. */
const MIN_SPIN_MS = 600;

export default function PullToRefresh({ onRefresh }: { onRefresh: () => Promise<unknown> }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const busy = useRef(false);
  const latest = useRef(onRefresh);

  useEffect(() => {
    latest.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overscrollBehaviorY;
    root.style.overscrollBehaviorY = "contain";

    let startY: number | null = null;
    let distance = 0;

    const onStart = (e: TouchEvent) => {
      startY =
        !busy.current && e.touches.length === 1 && window.scrollY <= 0 && window.innerWidth < 1024 && !isOverlayOpen()
          ? e.touches[0].clientY
          : null;
      distance = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (startY === null) return;
      const dy = e.touches[0].clientY - startY;
      if (dy <= 0 || window.scrollY > 0) {
        if (distance) setPull(0);
        distance = 0;
        return;
      }
      distance = Math.min(dy * 0.5, MAX_PULL); // damped, like a rubber band
      setPull(distance);
    };
    const onEnd = async () => {
      if (startY === null) return;
      startY = null;
      if (distance < THRESHOLD) {
        setPull(0);
        return;
      }
      busy.current = true;
      setRefreshing(true);
      setPull(THRESHOLD);
      const started = Date.now();
      try {
        await latest.current();
      } catch {
        // Each part shows its own error.
      }
      await new Promise((r) => setTimeout(r, Math.max(0, MIN_SPIN_MS - (Date.now() - started))));
      busy.current = false;
      setRefreshing(false);
      setPull(0);
    };

    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      root.style.overscrollBehaviorY = before;
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  const shown = pull > 0 || refreshing;
  const ready = pull >= THRESHOLD;

  return (
    // Under the 48px top bar (phones and tablets only).
    <div
      className="pointer-events-none fixed inset-x-0 top-[calc(3rem+env(safe-area-inset-top))] z-30 flex justify-center lg:hidden"
      aria-hidden={!refreshing}
      role="status"
    >
      <span
        className={`grid h-9 w-9 place-items-center rounded-full bg-white text-primary shadow-[0_2px_10px_rgba(1,18,60,0.15)] ring-1 ring-line ${
          pull === 0 ? "transition-[transform,opacity] duration-200" : ""
        }`}
        style={{
          opacity: shown ? Math.min(1, pull / (THRESHOLD * 0.6)) || (refreshing ? 1 : 0) : 0,
          transform: `translateY(${shown ? pull - 20 : -40}px)`,
        }}
      >
        <RotateCw
          className={`h-4 w-4 ${refreshing ? "animate-spin" : ""} ${ready || refreshing ? "text-primary" : "text-slate"}`}
          style={refreshing ? undefined : { transform: `rotate(${(pull / THRESHOLD) * 270}deg)` }}
        />
      </span>
      {refreshing && <span className="sr-only">Refreshing</span>}
    </div>
  );
}
