"use client";

import { useBooking } from "./BookingContext";
import { COURSE, type Plan } from "./content";

const PLANS: { id: Plan; label: string }[] = [
  { id: "single", label: "One session" },
  { id: "course", label: `Course of ${COURSE.sessions}` },
];

/** One session or a course. Used by the price list and the booking form. */
export default function PlanToggle() {
  const { plan, setPlan } = useBooking();

  return (
    <div role="group" aria-label="Number of sessions" className="flex w-full rounded-full border border-(--sc-plum) p-1 sm:w-auto">
      {PLANS.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={plan === option.id}
          onClick={() => setPlan(option.id)}
          className="min-h-9 flex-1 whitespace-nowrap rounded-full px-2 text-[0.8125rem] sm:min-h-11 sm:px-5 sm:text-base font-semibold transition-colors aria-pressed:bg-(--sc-plum) aria-pressed:text-white"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
