"use client";

import { useBooking } from "./BookingContext";
import PlanToggle from "./PlanToggle";
import { COURSE, TREATMENTS, formatPrice, planPrice } from "./content";

export default function Prices() {
  const { plan, setTreatmentId } = useBooking();

  return (
    <section id="prices" className="bg-(--sc-blush)">
      <div className="mx-auto grid max-w-7xl gap-4 px-4 py-7 sm:px-8 sm:gap-10 sm:py-24 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2 className="text-xl font-semibold sm:text-5xl sm:font-medium">Prices</h2>
          <p className="mb-3 mt-1 max-w-sm text-[0.8125rem] leading-snug text-(--sc-text) sm:mb-7 sm:mt-3 sm:text-base sm:leading-relaxed">
            Taxes are included. Book a course of {COURSE.sessions} sessions and pay {COURSE.discountPercent}% less than
            booking them one at a time.
          </p>
          <div className="sm:w-fit">
            <PlanToggle />
          </div>
        </div>

        <ul className="rounded-2xl bg-white px-3 sm:rounded-none sm:border-t sm:border-(--sc-plum) sm:bg-transparent sm:px-0">
          {TREATMENTS.map((treatment) => (
            <li
              key={treatment.id}
              className="flex items-center justify-between gap-3 border-b border-(--sc-petal) py-2 max-sm:last:border-b-0 sm:py-4 sm:gap-8"
            >
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold leading-snug sm:text-lg">{treatment.name}</h3>
                <p className="text-xs text-(--sc-text) sm:mt-0.5 sm:text-base">
                  {plan === "course" && `${COURSE.sessions} sessions of `}
                  {treatment.minutes} min
                </p>
              </div>
              <p className="text-sm font-semibold tabular-nums sm:text-xl">
                {formatPrice(planPrice(treatment.price, plan))}
              </p>
              <a
                href="#book"
                onClick={() => setTreatmentId(treatment.id)}
                aria-label={`Book ${treatment.name}`}
                className="flex min-h-10 items-center rounded-full bg-(--sc-plum) px-4 text-[0.8125rem] font-semibold text-white transition-colors hover:bg-(--sc-rose) sm:min-h-11 sm:px-5 sm:text-base"
              >
                Book
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
