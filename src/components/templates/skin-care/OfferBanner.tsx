import Link from "next/link";
import { ChevronRight, Tag } from "lucide-react";
import { MAX_COMBO_PERCENT, ROUTES } from "./content";

/** Slim link to the Offers page, for the treatments and prices pages. */
export default function OfferBanner() {
  if (!MAX_COMBO_PERCENT) return null;
  return (
    <Link
      href={ROUTES.offers}
      transitionTypes={["sc-forward"]}
      className="sc-on-dark flex min-h-11 items-center gap-2.5 rounded-xl bg-(--sc-plum) px-3 text-white transition hover:bg-(--sc-plum-deep) active:scale-[0.98] sm:min-h-16 sm:gap-4 sm:rounded-2xl sm:px-6"
    >
      <Tag className="h-4 w-4 shrink-0 text-(--sc-petal) sm:h-5 sm:w-5" aria-hidden="true" />
      <span className="flex-1 text-[0.8125rem] font-semibold sm:text-lg">Combos up to {MAX_COMBO_PERCENT}% off</span>
      <span className="flex items-center gap-0.5 text-xs font-medium text-(--sc-petal) sm:text-base">
        See offers
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </Link>
  );
}
