import { ChevronDown } from "lucide-react";
import { FAQS } from "./content";

export default function Questions() {
  return (
    <section
      id="questions"
      className="mx-auto grid max-w-7xl gap-8 px-4 pb-16 sm:px-8 sm:pb-24 lg:grid-cols-[1fr_2fr] lg:gap-16"
    >
      <h2 className="text-3xl font-medium sm:text-5xl">Questions</h2>
      <div className="border-t border-(--sc-plum)">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group border-b border-(--sc-line)">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold leading-snug [&::-webkit-details-marker]:hidden">
              {faq.q}
              <ChevronDown
                className="h-5 w-5 shrink-0 text-(--sc-rose) transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-2xl pb-6 leading-relaxed text-(--sc-text)">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
