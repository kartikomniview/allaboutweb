"use client";

import { useBooking } from "./BookingContext";
import PlanToggle from "./PlanToggle";
import { COURSE, TREATMENTS, formatPrice, planPrice } from "./content";

export default function Prices() {
  const { plan, setTreatmentId } = useBooking();

  return (
    <section id="prices" className="bg-(--sc-blush)">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2 className="text-3xl font-medium sm:text-5xl">Prices</h2>
          <p className="mb-7 mt-3 max-w-sm leading-relaxed text-(--sc-text)">
            Taxes are included. Book a course of {COURSE.sessions} sessions and pay {COURSE.discountPercent}% less than
            booking them one at a time.
          </p>
          <div className="sm:w-fit">
            <PlanToggle />
          </div>
        </div>

        <ul className="border-t border-(--sc-plum)">
          {TREATMENTS.map((treatment) => (
            <li
              key={treatment.id}
              className="flex items-center justify-between gap-3 border-b border-(--sc-petal) py-4 sm:gap-8"
            >
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold leading-snug">{treatment.name}</h3>
                <p className="mt-0.5 text-(--sc-text)">
                  {plan === "course" && `${COURSE.sessions} sessions of `}
                  {treatment.minutes} min
                </p>
              </div>
              <p className="text-lg font-semibold tabular-nums sm:text-xl">
                {formatPrice(planPrice(treatment.price, plan))}
              </p>
              <a
                href="#book"
                onClick={() => setTreatmentId(treatment.id)}
                aria-label={`Book ${treatment.name}`}
                className="flex min-h-11 items-center rounded-full bg-(--sc-plum) px-5 font-semibold text-white transition-colors hover:bg-(--sc-rose)"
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
