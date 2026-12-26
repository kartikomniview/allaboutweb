"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { TREATMENTS, type ConcernId, type Plan } from "./content";

type BookingState = {
  /** Skin concern the treatments are filtered by; null shows all */
  concern: ConcernId | null;
  setConcern: (concern: ConcernId | null) => void;
  treatmentId: string;
  setTreatmentId: (id: string) => void;
  plan: Plan;
  setPlan: (plan: Plan) => void;
};

const BookingContext = createContext<BookingState | null>(null);

/** Shares the visitor's choices between the hero, treatments, prices and booking form. */
export function BookingProvider({ children }: { children: ReactNode }) {
  const [concern, setConcern] = useState<ConcernId | null>(null);
  const [treatmentId, setTreatmentId] = useState(TREATMENTS[0].id);
  const [plan, setPlan] = useState<Plan>("single");

  const value = useMemo(
    () => ({ concern, setConcern, treatmentId, setTreatmentId, plan, setPlan }),
    [concern, treatmentId, plan]
  );
  return <BookingContext value={value}>{children}</BookingContext>;
}

export function useBooking() {
  const value = useContext(BookingContext);
  if (!value) throw new Error("useBooking must be used inside BookingProvider");
  return value;
}
