"use client";

import { useBooking } from "./BookingContext";
import BookLink from "./BookLink";
import Price from "./Price";
import { findService, getPrice, planLabel, type Treatment } from "./content";
import { ACTION_BAR, PRIMARY, WRAP } from "./ui";

/** Price and Book button that stay in reach while a treatment's page scrolls. */
export default function BookBar({ treatment }: { treatment: Treatment }) {
  const { plan } = useBooking();
  const { price, regular } = getPrice(findService(treatment.id)!, plan);
  return (
    <div className={ACTION_BAR}>
      <div className={`${WRAP} flex items-center justify-between gap-4 py-2 sm:py-3`}>
        <p aria-live="polite">
          <span key={plan} className="sc-rise block text-base leading-tight sm:text-xl">
            <Price price={price} regular={regular} />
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
