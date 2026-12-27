import { ChevronDown } from "lucide-react";
import { FAQS } from "./content";

export default function Faqs() {
  return (
    <div className="border-t border-(--sc-line)">
      {FAQS.map((faq) => (
        // The shared name keeps one answer open at a time
        <details key={faq.q} name="sc-faq" className="sc-faq group border-b border-(--sc-line)">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-[0.8125rem] font-medium leading-snug group-open:font-semibold sm:py-5 sm:text-lg [&::-webkit-details-marker]:hidden">
            {faq.q}
            <ChevronDown
              className="h-4 w-4 shrink-0 text-(--sc-rose) transition-transform duration-300 group-open:rotate-180 sm:h-5 sm:w-5"
              aria-hidden="true"
            />
          </summary>
          <p className="max-w-2xl pb-3 text-xs leading-normal text-(--sc-text) sm:pb-6 sm:text-base sm:leading-relaxed">
            {faq.a}
          </p>
        </details>
      ))}
    </div>
  );
}
