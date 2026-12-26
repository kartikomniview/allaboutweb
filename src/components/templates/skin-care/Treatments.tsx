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
    <section id="treatments" className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
      <h2 className="text-3xl font-medium sm:text-5xl">Treatments</h2>
      <p className="mt-3 max-w-lg text-(--sc-text)">Pick a concern to see what we would usually suggest for it.</p>

      <div role="group" aria-label="Filter treatments by concern" className="mt-7 grid grid-cols-2 gap-2 min-[360px]:grid-cols-3 sm:flex sm:flex-wrap">
        {filters.map((filter) => (
          <button
            key={filter.label}
            type="button"
            aria-pressed={concern === filter.id}
            onClick={() => setConcern(filter.id)}
            className="min-h-13 rounded-2xl border border-(--sc-line) px-2 text-[0.9375rem] leading-tight sm:min-h-11 sm:rounded-full sm:px-5 font-medium transition-colors hover:border-(--sc-plum) aria-pressed:border-(--sc-plum) aria-pressed:bg-(--sc-plum) aria-pressed:text-white"
          >
            {filter.label}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {shown.length} treatments shown
      </p>

      <ul className="mt-8 grid grid-cols-2 items-start sm:items-stretch gap-x-4 gap-y-10 sm:mt-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
        {shown.map((treatment) => (
          <li key={treatment.id} className="flex flex-col">
            <div className="relative aspect-square sm:aspect-[4/3] overflow-hidden rounded-2xl bg-(--sc-blush)">
              <Image
                src={treatment.image}
                alt={treatment.alt}
                fill
                sizes="(min-width: 1024px) 33vw, 50vw"
                className="object-cover"
              />
            </div>
            <h3 className="mt-4 min-h-[2lh] text-lg font-semibold leading-snug sm:min-h-0 sm:mt-5 sm:text-xl">{treatment.name}</h3>
            <ExpandableText
              text={treatment.description}
              about={treatment.name}
              className="leading-normal sm:mt-2 sm:leading-relaxed"
            />
            <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row sm:pt-4 sm:items-center sm:justify-between sm:gap-4">
              <p>
                <span className="font-semibold">{formatPrice(treatment.price)}</span>
                <span className="text-(--sc-text)">, {treatment.minutes} min</span>
              </p>
              <a
                href="#book"
                onClick={() => {
                  setTreatmentId(treatment.id);
                  setPlan("single");
                }}
                aria-label={`Book ${treatment.name}`}
                className="flex min-h-12 items-center justify-center rounded-full border border-(--sc-plum) px-6 font-semibold sm:min-h-11 transition-colors hover:bg-(--sc-plum) hover:text-white"
              >
                Book
              </a>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
