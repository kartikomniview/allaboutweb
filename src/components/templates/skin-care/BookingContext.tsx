"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Plan } from "./content";

type BookingState = {
  /** null until a treatment has been chosen */
  treatmentId: string | null;
  setTreatmentId: (id: string | null) => void;
  plan: Plan;
  setPlan: (plan: Plan) => void;
};

const BookingContext = createContext<BookingState | null>(null);

/** Carries the chosen treatment and plan from page to page. */
export function BookingProvider({ children }: { children: ReactNode }) {
  const [treatmentId, setTreatmentId] = useState<string | null>(null);
  const [plan, setPlan] = useState<Plan>("single");

  const value = useMemo(() => ({ treatmentId, setTreatmentId, plan, setPlan }), [treatmentId, plan]);
  return <BookingContext value={value}>{children}</BookingContext>;
}

export function useBooking() {
  const value = useContext(BookingContext);
  if (!value) throw new Error("useBooking must be used inside BookingProvider");
  return value;
}
