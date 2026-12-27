"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useBooking } from "./BookingContext";
import { ROUTES, type Plan } from "./content";

/** Opens the booking page with this treatment already chosen. */
export default function BookLink({
  treatmentId,
  plan,
  className,
  children = "Book",
  "aria-label": ariaLabel,
}: {
  treatmentId: string;
  /** Leave out to keep the plan the visitor last chose */
  plan?: Plan;
  className: string;
  children?: ReactNode;
  "aria-label"?: string;
}) {
  const { setTreatmentId, setPlan } = useBooking();
  return (
    <Link
      href={ROUTES.book}
      transitionTypes={["sc-forward"]}
      onClick={() => {
        setTreatmentId(treatmentId);
        if (plan) setPlan(plan);
      }}
      aria-label={ariaLabel}
      className={className}
    >
      {children}
    </Link>
  );
}
