"use client";

import Link from "next/link";
import { CalendarDays, ChevronRight } from "lucide-react";
import { ROUTES, findTreatment } from "./content";
import { WRAP } from "./ui";
import { formatDay, useVisits } from "./visits";

/** Home page shortcut to the visitor's next visit. Nothing is shown when there isn't one. */
export default function NextVisit() {
  const next = useVisits()?.upcoming[0];
  if (!next) return null;

  return (
    <div className={`${WRAP} pt-3 sm:pt-8`}>
      <Link
        href={ROUTES.visits}
        transitionTypes={["sc-tab"]}
        className="sc-rise flex items-center gap-3 rounded-xl bg-(--sc-blush) p-3 transition active:scale-[0.98] sm:rounded-2xl sm:p-5"
      >
        <CalendarDays className="h-5 w-5 shrink-0 text-(--sc-rose)" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.8125rem] font-semibold sm:text-lg">
            {findTreatment(next.treatmentId)?.name}
          </span>
          <span className="block text-[0.6875rem] text-(--sc-text) sm:text-base">
            {formatDay(next.date)}, {next.time}
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-(--sc-text)" aria-hidden="true" />
      </Link>
    </div>
  );
}
