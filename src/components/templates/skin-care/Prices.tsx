"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useBooking } from "./BookingContext";
import BookLink from "./BookLink";
import OfferBanner from "./OfferBanner";
import PlanToggle from "./PlanToggle";
import Price, { OfferBadge } from "./Price";
import Sheet from "./Sheet";
import { COURSE, ROUTES, TREATMENTS, findService, getPrice, planLabel } from "./content";
import { H1, LEAD, PRIMARY, SECONDARY } from "./ui";

/** Price list. A row opens a quick look, without leaving the list. */
export default function Prices() {
  const { plan } = useBooking();
  // Kept after closing, so the pop-up isn't emptied while it slides away
  const [shown, setShown] = useState(TREATMENTS[0]);
  const [open, setOpen] = useState(false);

  const shownPrice = getPrice(findService(shown.id)!, plan);

  return (
    <div className="grid gap-3 sm:gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
      <div>
        <h1 className={`${H1} max-md:sr-only`}>Prices</h1>
        <p className={`${LEAD} mb-2.5 max-w-sm sm:mb-7 sm:mt-3`}>
          Taxes are included. Book a course of {COURSE.sessions} sessions and pay {COURSE.discountPercent}% less than
          booking them one at a time.
        </p>
        <PlanToggle />
        <div className="mt-3 sm:mt-7">
          <OfferBanner />
        </div>
      </div>

      <ul className="rounded-xl border border-(--sc-line) bg-white px-3 sm:rounded-2xl sm:px-6">
        {TREATMENTS.map((treatment, i) => {
          const { price, regular } = getPrice(findService(treatment.id)!, plan);
          return (
          <li
            key={treatment.id}
            className="sc-rise border-b border-(--sc-line) last:border-b-0"
            style={{ "--i": i } as React.CSSProperties}
          >
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setShown(treatment);
                setOpen(true);
              }}
              className="flex w-full items-center gap-2 py-2.5 text-left transition active:opacity-60 sm:gap-4 sm:py-5"
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.8125rem] font-semibold leading-snug sm:gap-x-3 sm:text-lg">
                  {treatment.name}
                  {treatment.offerPercent && (
                    <OfferBadge percent={treatment.offerPercent} />
                  )}
                </span>
                <span className="block text-[0.6875rem] text-(--sc-text) sm:text-base">
                  {plan === "course" && `${COURSE.sessions} sessions of `}
                  {treatment.minutes} min
                </span>
              </span>
              {/* The key replays the entrance when the plan changes */}
              <span key={plan} className="sc-rise shrink-0 text-sm sm:text-xl">
                <Price price={price} regular={regular} className="flex-col items-end leading-tight" />
              </span>
              <ChevronRight className="h-4 w-4 text-(--sc-text) sm:h-5 sm:w-5" aria-hidden="true" />
            </button>
          </li>
          );
        })}
      </ul>

      <Sheet open={open} onClose={() => setOpen(false)} title={shown.name}>
        <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-(--sc-blush)">
          <Image src={shown.image} alt={shown.alt} fill sizes="(min-width: 640px) 30rem, 100vw" className="object-cover" />
        </div>
        <p className="mt-3 text-[0.8125rem] leading-normal text-(--sc-text) sm:text-base">{shown.description}</p>
        <p className="mt-2 flex items-baseline justify-between gap-3">
          <span className="text-xs text-(--sc-text) sm:text-sm">
            {planLabel(plan)}, {shown.minutes} min{plan === "course" && " each"}
          </span>
          <Price price={shownPrice.price} regular={shownPrice.regular} className="text-lg" />
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Link href={ROUTES.treatment(shown.id)} transitionTypes={["sc-forward"]} className={`${SECONDARY} px-3!`}>
            Full details
          </Link>
          <BookLink treatmentId={shown.id} className={`${PRIMARY} px-3!`} />
        </div>
      </Sheet>
    </div>
  );
}
