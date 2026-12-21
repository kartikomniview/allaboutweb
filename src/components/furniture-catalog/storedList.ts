import { useSyncExternalStore } from "react";

// Lists of product ids kept in this browser, one localStorage key each: the Saved list
// and Recently viewed, per store. If storage is blocked (some private modes) a list is
// kept in memory for the visit instead. Every reader of a key re-renders when it changes,
// also from another tab of the same store (the storage event).

const CHANGE_EVENT = "fc-stored-list-change";
const EMPTY: string[] = [];
const memory = new Map<string, string>();
// The parsed list for each key's last raw value, so the same value gives the same array
// (useSyncExternalStore needs a stable snapshot).
const cache = new Map<string, { raw: string; list: string[] }>();

export const savedListKey = (slug: string) => `fc-saved:${slug}`;
export const recentListKey = (slug: string) => `fc-recent:${slug}`;

// Ids remembered as recently viewed (more than are shown, so removed products leave
// room to fill).
const MAX_RECENT_STORED = 12;

export function readList(key: string): string[] {
  let raw = memory.get(key) ?? "";
  try {
    raw = localStorage.getItem(key) ?? raw;
  } catch {
    // Storage blocked: the in-memory copy.
  }
  const cached = cache.get(key);
  if (cached && cached.raw === raw) return cached.list;
  let list = EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (Array.isArray(value)) list = value.filter((id): id is string => typeof id === "string");
  } catch {
    // Empty or not ours: an empty list.
  }
  cache.set(key, { raw, list });
  return list;
}

export function writeList(key: string, ids: string[]) {
  const raw = JSON.stringify(ids);
  memory.set(key, raw);
  try {
    localStorage.setItem(key, raw);
  } catch {
    // Storage blocked or full: the in-memory copy still works for this visit.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** A stored list, kept up to date. Empty on the server and while hydrating. */
export function useStoredList(key: string): string[] {
  return useSyncExternalStore(subscribe, () => readList(key), () => EMPTY);
}

/** Puts a product first in the store's Recently viewed list. */
export function recordRecentlyViewed(slug: string, productId: string) {
  const key = recentListKey(slug);
  const current = readList(key);
  if (current[0] === productId) return;
  writeList(key, [productId, ...current.filter((id) => id !== productId)].slice(0, MAX_RECENT_STORED));
}
