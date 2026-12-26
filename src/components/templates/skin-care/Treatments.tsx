"use client";

import Image from "next/image";
import { useBooking } from "./BookingContext";
import ExpandableText from "./ExpandableText";
import { CONCERNS, TREATMENTS, formatPrice } from "./content";

export default function Treatments() {
  const { concern, setConcern, setTreatmentId, setPlan } = useBooking();
  const shown = concern ? TREATMENTS.filter((t) => t.concerns.includes(concern)) : TREATMENTS;
  const filters = [{ id: null, label: "All" }, ...CONCERNS];

  return (
    <section id="treatments" className="mx-auto max-w-7xl px-4 pb-7 pt-5 sm:px-8 sm:py-24">
      <h2 className="text-xl font-semibold sm:text-5xl sm:font-medium">Treatments</h2>
      <p className="mt-0.5 max-w-lg text-[0.8125rem] text-(--sc-text) sm:mt-3 sm:text-base">Pick a concern to see what we would usually suggest for it.</p>

      <div role="group" aria-label="Filter treatments by concern" className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:mt-7 sm:flex-wrap sm:p-0">
        {filters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={concern === filter.id}
            onClick={() => setConcern(filter.id)}
            className="min-h-10 shrink-0 rounded-full border border-(--sc-line) px-4 text-[0.8125rem] font-medium sm:min-h-11 sm:px-5 sm:text-[0.9375rem] transition-colors hover:border-(--sc-plum) aria-pressed:border-(--sc-plum) aria-pressed:bg-(--sc-plum) aria-pressed:text-white"
          >
            {filter.label}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} treatments shown
      </p>

      <ul className="mt-3 grid grid-cols-2 items-start gap-3 sm:mt-10 sm:items-stretch sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
        {shown.map((treatment) => (
          <li
            key={treatment.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-(--sc-line) sm:overflow-visible sm:rounded-none sm:border-0"
          >
            <div className="relative aspect-[3/2] overflow-hidden bg-(--sc-blush) sm:aspect-[4/3] sm:rounded-2xl">
              <Image
                src={treatment.image}
                alt={treatment.alt}
                fill
                sizes="(min-width: 1024px) 33vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-2.5 sm:p-0">
              <h3 className="min-h-[2lh] text-sm font-semibold leading-tight sm:mt-5 sm:min-h-0 sm:text-xl sm:leading-snug">
                {treatment.name}
              </h3>
              <ExpandableText
                text={treatment.description}
                about={treatment.name}
                className="leading-snug sm:mt-2 sm:leading-relaxed"
              />
              <div className="mt-auto flex items-center justify-between gap-2 pt-1 sm:gap-4 sm:pt-4">
                <p className="text-xs leading-tight sm:text-base">
                  <span className="block text-sm font-semibold sm:inline sm:text-base">{formatPrice(treatment.price)}</span>
                  <span className="text-(--sc-text)">
                    <span className="hidden sm:inline">, </span>
                    {treatment.minutes} min
                  </span>
                </p>
                <a
                  href="#book"
                  onClick={() => {
                    setTreatmentId(treatment.id);
                    setPlan("single");
                  }}
                  aria-label={`Book ${treatment.name}`}
                  className="flex min-h-10 items-center rounded-full border border-(--sc-plum) px-4 text-[0.8125rem] font-semibold transition-colors sm:min-h-11 sm:px-6 sm:text-base hover:bg-(--sc-plum) hover:text-white"
                >
                  Book
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
