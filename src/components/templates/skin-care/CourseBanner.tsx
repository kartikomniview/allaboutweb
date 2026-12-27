"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useBooking } from "./BookingContext";
import { COURSE, ROUTES } from "./content";
import { WRAP } from "./ui";

/** Opens the prices with the course already selected. */
export default function CourseBanner() {
  const { setPlan } = useBooking();
  return (
    <div className={`${WRAP} py-5 sm:py-20`}>
      <Link
        href={ROUTES.prices}
        transitionTypes={["sc-forward"]}
        onClick={() => setPlan("course")}
        className="group flex items-center justify-between gap-4 rounded-xl bg-(--sc-blush) p-4 transition active:scale-[0.98] sm:rounded-3xl sm:p-12"
      >
        <span>
          <span className="block text-base font-bold leading-tight tracking-tight sm:text-3xl sm:font-medium">
            {COURSE.sessions} sessions, {COURSE.discountPercent}% less
          </span>
          <span className="mt-1 block text-xs text-(--sc-text) sm:mt-2 sm:text-base">
            Book a course of any treatment.
          </span>
        </span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-(--sc-plum) text-white transition-transform group-hover:translate-x-1 sm:h-14 sm:w-14">
          <ArrowRight className="h-4 w-4 sm:h-6 sm:w-6" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
