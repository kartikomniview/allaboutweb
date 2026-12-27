"use client";

import { useSyncExternalStore } from "react";
import { findService, getPrice, type Plan } from "./content";

// Booking requests are kept on the visitor's own device; there is no server behind this site.

export type Visit = {
  id: string;
  /** A treatment or a combo, see findService() */
  treatmentId: string;
  /** What it cost when booked, so later offers don't change it */
  price: number;
  plan: Plan;
  /** Local calendar day, YYYY-MM-DD */
  date: string;
  time: string;
  name: string;
  phone: string;
  /** Whether WhatsApp was opened with the request */
  sent: boolean;
};

const KEY = "skin-care-visits";
const listeners = new Set<() => void>();
let cache: Visit[] | null = null;

function currentPrice(visit: Visit) {
  const service = findService(visit.treatmentId);
  return service ? getPrice(service, visit.plan).price : 0;
}

function read(): Visit[] {
  if (cache) return cache;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    const visits = Array.isArray(stored) ? (stored as Visit[]) : [];
    // Visits saved before prices were stored with them get today's price
    cache = visits.map((visit) => ({ ...visit, price: visit.price ?? currentPrice(visit) }));
  } catch {
    cache = [];
  }
  return cache;
}

function write(visits: Visit[]) {
  cache = visits;
  try {
    localStorage.setItem(KEY, JSON.stringify(visits));
  } catch {
    // Storage can be full or blocked. The visits then last until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    cache = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function addVisit(details: Omit<Visit, "id">): Visit {
  const visit = { ...details, id: String(Date.now()) };
  write([...read(), visit]);
  return visit;
}
export const removeVisit = (id: string) => write(read().filter((visit) => visit.id !== id));

export function toDateValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDay(value: string) {
  return new Date(`${value}T00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

const noSubscription = () => () => {};

/** Today as YYYY-MM-DD; null while prerendering, when the visitor's date isn't known. */
export const useToday = () =>
  useSyncExternalStore(
    noSubscription,
    () => toDateValue(new Date()),
    () => null
  );

/** Saved visits, soonest first; null until the browser has read them. */
export function useVisits() {
  const visits = useSyncExternalStore(subscribe, read, () => null);
  const today = useToday();
  if (!visits || !today) return null;
  // "10:00 am" doesn't sort as text, so visits on the same day keep the order they were made in
  const sorted = [...visits].sort((a, b) => a.date.localeCompare(b.date));
  return {
    upcoming: sorted.filter((visit) => visit.date >= today),
    past: sorted.filter((visit) => visit.date < today).reverse(),
  };
}
