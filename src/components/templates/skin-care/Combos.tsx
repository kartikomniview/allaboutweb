import Link from "next/link";
import ComboCard from "./ComboCard";
import { COMBO_SERVICES, ROUTES, type Service } from "./content";
import { H2 } from "./ui";

/** Combo cards: swiped sideways on phones, side by side on larger screens. Nothing when there are none. */
export default function Combos({
  title,
  combos = COMBO_SERVICES,
  seeAll = false,
}: {
  title: string;
  combos?: Service[];
  /** Links to the Offers page */
  seeAll?: boolean;
}) {
  if (!combos.length) return null;
  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h2 className={H2}>{title}</h2>
        {seeAll && (
          <Link
            href={ROUTES.offers}
            transitionTypes={["sc-forward"]}
            className="sc-tap shrink-0 text-xs font-semibold text-(--sc-rose) sm:text-base"
          >
            All offers
          </Link>
        )}
      </div>
      <ul className="no-scrollbar -mx-4 mt-2 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {combos.map((combo) => (
          <li key={combo.id} className={`shrink-0 snap-start sm:w-auto ${combos.length > 1 ? "w-[82%]" : "w-full"}`}>
            <ComboCard combo={combo} />
          </li>
        ))}
      </ul>
    </section>
  );
}
