"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { WHATSAPP_MESSAGES } from "./data";
import { categoryLabel, sortCategoryNames, subcategoryLabel } from "@/lib/taxonomy";
import CatalogFilterSheet from "./CatalogFilterSheet";
import { EMPTY_REFINE, activeRefineCount, applyRefine, filterOptions, type RefineFilters } from "./filters";
import ProductGrid from "./ProductGrid";
import { SECTION_PANEL, WhatsAppIcon, useCatalog } from "./shared";

export type CatalogFilters = {
  /** A category name, or "" for every product. */
  category: string;
  /** A subcategory name, or "" for every subcategory */
  subCategory: string;
  /** Sort, price and spec filters. */
  refine: RefineFilters;
};

const items = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;
// Up to this many products, the page has room left under them: related products and a
// WhatsApp card fill it.
const FEW = 4;
const MAX_RELATED = 6;

// The Products tab: a back button, a title saying what's shown, "Filter & sort", then the
// products. Opened from a collection on the Catalog tab (its category and product type are
// in the URL, /category/sofa/l-shape), or from the tab bar for every product. Choosing
// another collection happens on the Catalog tab, so there are no category rows here.
export default function CatalogPage({ filters }: { filters: CatalogFilters }) {
  const { products, store, backToCatalog, whatsAppUrl, onWhatsAppLinkClick } = useCatalog();
  const { subCategory } = filters;
  const [sheetOpen, setSheetOpen] = useState(false);

  const categories = useMemo(() => sortCategoryNames(products.map((p) => p.categoryName).filter(Boolean)), [products]);
  const category = categories.includes(filters.category) ? filters.category : "";

  // Filter & sort choices belong to one collection: another one starts without them. Kept
  // while a product is open (this page stays mounted underneath).
  const view = `${category}|${subCategory}`;
  const [refineState, setRefineState] = useState<{ view: string; refine: RefineFilters }>({ view: "", refine: EMPTY_REFINE });
  const refine = refineState.view === view ? refineState.refine : EMPTY_REFINE;
  const refineCount = activeRefineCount(refine);

  const collection = useMemo(
    () =>
      products.filter(
        (p) => (!category || p.categoryName === category) && (!subCategory || p.subcategoryName === subCategory),
      ),
    [products, category, subCategory],
  );
  const options = useMemo(() => filterOptions(collection), [collection]);
  const hasOptions = !!options.price || options.specs.length > 0;
  const shown = useMemo(() => applyRefine(collection, refine), [collection, refine]);

  // Only a few products: more to look at under them. A product type shows the rest of its
  // category first; then (or for a whole category) products from the other categories.
  const few = shown.length > 0 && shown.length <= FEW && !!category;
  const related = useMemo(() => {
    if (!few) return [];
    const inView = new Set(shown.map((p) => p.id));
    const rest = products.filter((p) => !inView.has(p.id));
    const sameCategory = subCategory ? rest.filter((p) => p.categoryName === category) : [];
    const others = rest.filter((p) => p.categoryName !== category);
    return [...sameCategory, ...others].slice(0, MAX_RELATED);
  }, [few, shown, products, category, subCategory]);
  const relatedTitle = subCategory && related[0]?.categoryName === category ? `More in ${categoryLabel(category)}` : "You may also like";

  if (!products.length) {
    return (
      <div className="border border-neutral-200 bg-white p-6 text-center md:mx-auto md:my-10 md:max-w-md">
        <p className="text-xs font-semibold text-neutral-800">No products yet.</p>
        <p className="mt-1 text-[11px] text-neutral-500">Check back soon, or message us on WhatsApp.</p>
      </div>
    );
  }

  // "L-Shape Sofa" in Sofas, "Sofas", or "All products".
  const title = subCategory ? subcategoryLabel(subCategory) : category ? categoryLabel(category) : "All products";

  return (
    <section aria-label={title} className={`flex flex-col gap-2.5 pt-1 md:gap-0 md:pt-0 ${SECTION_PANEL}`}>
      <div className="flex items-center gap-1.5 md:gap-2 md:border-b md:border-neutral-100 md:px-3 md:py-3">
        <button
          type="button"
          onClick={backToCatalog}
          aria-label="Back"
          className="-ml-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-neutral-900 transition-colors hover:bg-neutral-100 active:bg-neutral-200"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-bold leading-tight text-[#111111] md:text-xl">{title}</h1>
          <p className="mt-0.5 truncate text-[11px] text-neutral-500 md:text-[13px]">
            {subCategory && category ? `${categoryLabel(category)} · ` : ""}
            {items(shown.length)}
          </p>
        </div>
        {hasOptions && (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 px-3 text-[12px] font-semibold ring-1 ring-inset transition-colors md:text-[13px] ${
              refineCount > 0
                ? "bg-neutral-900 text-white ring-neutral-900"
                : "bg-white text-neutral-800 ring-neutral-200 hover:ring-neutral-400"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filter &amp; sort{refineCount > 0 ? ` (${refineCount})` : ""}
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="space-y-2 border border-neutral-200 bg-white p-6 text-center md:border-0 md:py-14">
          <p className="text-xs font-semibold text-neutral-800 md:text-sm">No products match these filters.</p>
          <button
            type="button"
            onClick={() => setRefineState({ view, refine: EMPTY_REFINE })}
            className="bg-neutral-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ProductGrid products={shown} listKey={`catalog|${view}|${JSON.stringify(refine)}`} className="md:p-5" />
      )}

      {few && (
        <>
          {/* Ask the store for more options in this collection */}
          <a
            href={whatsAppUrl(WHATSAPP_MESSAGES.moreOptions(store.name, title))}
            onClick={onWhatsAppLinkClick}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex items-center gap-3 border border-neutral-200 bg-neutral-50 p-3.5 transition-colors hover:bg-neutral-100 md:mx-5 md:mt-0 md:mb-5"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center bg-[#25D366] text-white">
              <WhatsAppIcon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-neutral-900">Looking for more {title.toLowerCase()}?</span>
              <span className="block text-[11px] leading-snug text-neutral-500">
                Ask us on WhatsApp: we can share more designs and sizes.
              </span>
            </span>
          </a>

          {related.length > 0 && (
            <div className="mt-3 md:mt-0 md:border-t md:border-neutral-100 md:pt-4">
              <h2 className="px-0.5 text-[15px] font-bold text-[#111111] md:px-5 md:text-base">{relatedTitle}</h2>
              <ProductGrid products={related} listKey={`related|${view}`} className="mt-2.5 md:mt-3 md:p-5 md:pt-0" />
            </div>
          )}
        </>
      )}

      {sheetOpen && (
        <CatalogFilterSheet
          products={collection}
          options={options}
          value={refine}
          onApply={(next) => {
            setRefineState({ view, refine: next });
            setSheetOpen(false);
          }}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </section>
  );
}
