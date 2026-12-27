"use client";

import { useBooking } from "./BookingContext";
import BookLink from "./BookLink";
import { formatPrice, planLabel, planPrice, type Treatment } from "./content";
import { ACTION_BAR, PRIMARY, WRAP } from "./ui";

/** Price and Book button that stay in reach while a treatment's page scrolls. */
export default function BookBar({ treatment }: { treatment: Treatment }) {
  const { plan } = useBooking();
  return (
    <div className={ACTION_BAR}>
      <div className={`${WRAP} flex items-center justify-between gap-4 py-2 sm:py-3`}>
        <p aria-live="polite">
          <span key={plan} className="sc-rise block text-base font-bold leading-tight tabular-nums sm:text-xl">
            {formatPrice(planPrice(treatment.price, plan))}
          </span>
          <span className="block text-[0.6875rem] text-(--sc-text) sm:text-sm">{planLabel(plan)}</span>
        </p>
        <BookLink treatmentId={treatment.id} className={PRIMARY}>
          Book this
        </BookLink>
      </div>
    </div>
  );
}
