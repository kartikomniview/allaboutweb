'use client';

import { useEffect } from 'react';
import { getOwnerHint } from '@/lib/ownerHint';
import { catalogBasePath, catalogHref } from './shared';

// Counts this visit for the owner's "Store visitors" card (admin dashboard): pings the
// store's /track route when the page opens, then every minute while the tab is visible,
// and again as soon as it's visible after being hidden. The server counts each visitor
// once a day and treats a ping in the last 2 minutes as "viewing now".

const PING_MS = 60_000;
const VISITOR_KEY = 'fc-visitor';

/** A random id for this browser, kept in localStorage; null if storage is unavailable. */
function visitorId(): string | null {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[A-Za-z0-9-]{8,64}$/.test(id)) {
      id =
        typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return null; // private mode or blocked storage: not counted
  }
}

/**
 * Not counted: the demo store, live previews in an iframe, and the store's owner on a
 * browser where they're logged in to the admin. Read straight from the browser here (not
 * from render state, which is the server's until hydration ends), so the first ping
 * already knows.
 */
export function useVisitTracker(slug: string, isDemo: boolean) {
  useEffect(() => {
    if (isDemo || window.self !== window.top || getOwnerHint() === slug) return;
    const id = visitorId();
    if (!id) return;

    const url = catalogHref(catalogBasePath(window.location.pathname), '/track');
    const body = JSON.stringify({ visitorId: id });
    let last = 0;
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      last = Date.now();
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(
        () => {}, // offline: the next ping counts
      );
    };
    // Back on the tab: ping now unless one went out recently.
    const onVisible = () => {
      if (Date.now() - last > PING_MS / 2) ping();
    };

    ping();
    const timer = setInterval(ping, PING_MS);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [slug, isDemo]);
}
