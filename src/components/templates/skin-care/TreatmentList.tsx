"use client";

import { useRouter, useSearchParams } from "next/navigation";
import TreatmentCard from "./TreatmentCard";
import { CONCERNS, ROUTES, TREATMENTS, type ConcernId } from "./content";

/** Treatments with the concern filter. The choice is in the address, so it can be shared and survives Back. */
export default function TreatmentList() {
  const wanted = useSearchParams().get("concern");
  return <Treatments concern={CONCERNS.find((c) => c.id === wanted)?.id ?? null} />;
}

/** Also the prerendered fallback, before the address is known. */
export function Treatments({ concern }: { concern: ConcernId | null }) {
  const router = useRouter();
  const shown = concern ? TREATMENTS.filter((t) => t.concerns.includes(concern)) : TREATMENTS;
  const filters = [{ id: null, label: "All" }, ...CONCERNS];

  return (
    <>
      <div
        role="group"
        aria-label="Filter treatments by concern"
        className="no-scrollbar -mx-4 mt-1 flex gap-1.5 overflow-x-auto px-4 py-1.5 sm:mx-0 sm:mt-7 sm:flex-wrap sm:gap-2 sm:p-0"
      >
        {filters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={concern === filter.id}
            onClick={(event) => {
              event.currentTarget.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
              router.replace(filter.id ? ROUTES.concern(filter.id) : ROUTES.treatments, { scroll: false });
            }}
            className="sc-tap min-h-8 shrink-0 rounded-full border border-(--sc-line) px-3 text-xs font-medium transition hover:border-(--sc-plum) active:scale-95 aria-pressed:border-(--sc-plum) aria-pressed:bg-(--sc-plum) aria-pressed:text-white sm:min-h-11 sm:px-5 sm:text-[0.9375rem]"
          >
            {filter.label}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} treatments shown
      </p>

      {/* The key replays the entrance when the filter changes */}
      <ul key={concern} className="mt-1.5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-6 lg:grid-cols-3">
        {shown.map((treatment, i) => (
          <li key={treatment.id} className="sc-rise" style={{ "--i": i } as React.CSSProperties}>
            <TreatmentCard treatment={treatment} />
          </li>
        ))}
      </ul>
    </>
  );
}
