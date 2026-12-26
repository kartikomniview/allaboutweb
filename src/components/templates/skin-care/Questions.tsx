import { ChevronDown } from "lucide-react";
import { FAQS } from "./content";

export default function Questions() {
  return (
    <section
      id="questions"
      className="mx-auto grid max-w-7xl gap-3 px-4 pb-7 sm:px-8 sm:gap-8 sm:pb-24 lg:grid-cols-[1fr_2fr] lg:gap-16"
    >
      <h2 className="text-xl font-semibold sm:text-5xl sm:font-medium">Questions</h2>
      <div className="border-t border-(--sc-plum)">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group border-b border-(--sc-line)">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-semibold leading-snug sm:py-5 sm:text-lg [&::-webkit-details-marker]:hidden">
              {faq.q}
              <ChevronDown
                className="h-5 w-5 shrink-0 text-(--sc-rose) transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-2xl pb-4 text-[0.8125rem] leading-normal sm:pb-6 sm:text-base sm:leading-relaxed text-(--sc-text)">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
