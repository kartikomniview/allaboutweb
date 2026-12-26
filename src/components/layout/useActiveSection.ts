"use client";

import { useEffect, useState } from "react";

/**
 * Returns the id of the section crossing a line `lineRatio` of the way down the viewport,
 * or null when none is (e.g. at the very top of the page).
 * `ids` must be a stable (module-level) array.
 */
export function useActiveSection(ids: readonly string[], lineRatio = 0.4) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = window.innerHeight * lineRatio;
      let current: string | null = null;
      for (const id of ids) {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        if (rect && rect.top <= line && rect.bottom > line) {
          current = id;
          break;
        }
      }
      setActive(current);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids, lineRatio]);

  return active;
}
