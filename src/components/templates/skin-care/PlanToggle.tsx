"use client";

import { useBooking } from "./BookingContext";
import { planLabel, type Plan } from "./content";

const PLANS: Plan[] = ["single", "course"];

/** One session or a course. The choice is kept from page to page. */
export default function PlanToggle() {
  const { plan, setPlan } = useBooking();

  return (
    <div
      role="group"
      aria-label="Number of sessions"
      className="relative grid w-full grid-cols-2 rounded-full border border-(--sc-plum) bg-white p-0.5 sm:w-80 sm:p-1"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-(--sc-plum) transition-transform duration-300 ease-out sm:inset-y-1 sm:left-1 sm:w-[calc(50%-4px)] ${
          plan === "course" ? "translate-x-full" : ""
        }`}
      />
      {PLANS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={plan === option}
          onClick={() => setPlan(option)}
          className="sc-tap min-h-8 whitespace-nowrap rounded-full px-2 text-xs font-semibold transition-colors duration-300 aria-pressed:text-white sm:relative sm:min-h-10 sm:text-base"
        >
          {planLabel(option)}
        </button>
      ))}
    </div>
  );
}
