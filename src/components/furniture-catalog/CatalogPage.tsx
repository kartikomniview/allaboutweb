"use client";

import { useMemo, useState, type ReactNode } from "react";
import Image from "next/image";
import {
  Archive,
  ArrowLeft,
  BedDouble,
  Check,
  ChevronDown,
  DoorClosed,
  IndianRupee,
  Layers,
  LayoutGrid,
  Package,
  Palette,
  Rows3,
  Ruler,
  Settings2,
  Shapes,
  ShieldCheck,
  SlidersHorizontal,
  Sofa,
  Square,
  SwatchBook,
  Tag,
  Users,
  Weight,
  X,
  type LucideIcon,
} from "lucide-react";
import { WHATSAPP_MESSAGES, formatINR } from "./data";
import { categoryLabel, findCategory, sortCategoryNames, subcategoryLabel } from "@/lib/taxonomy";
import { swatchBackground } from "@/lib/colors";
import CatalogFilterSheet from "./CatalogFilterSheet";
import QuickFilterSheet, { type QuickOption } from "./QuickFilterSheet";
import {
  EMPTY_REFINE,
  activeRefineCount,
  applyRefine,
  filterOptions,
  priceBuckets,
  toggleKey,
  type RefineFilters,
} from "./filters";
import ProductGrid from "./ProductGrid";
import { CategoryBox, ProductPlaceholder, ProductRail, SECTION_PANEL, WhatsAppIcon, useCatalog } from "./shared";
import { recentListKey, useStoredList } from "./storedList";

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
const MAX_RECENT = 6;

// Subcategory chip colours. Light fills (never solid black) so the white-backed
// thumbnails can blend in; the selected chip is a shade darker, with a check badge.
const chipActive = "bg-neutral-200 font-semibold text-neutral-900";
const chipIdle = "bg-neutral-100 font-medium text-neutral-700 hover:bg-neutral-200";

function SubcategoryChip({
  category,
  name,
  image,
  photo,
  active,
  onClick,
}: {
  category: string;
  name: string;
  /** A cut-out on white that pops out over the chip (furniture subcategories). */
  image?: string;
  /** Otherwise a product photo, shown as a small square thumbnail. */
  photo?: string;
  active: boolean;
  onClick: () => void;
}) {
  // The cut-out file can be missing: show the placeholder instead.
  const [missing, setMissing] = useState(false);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={subcategoryLabel(name)}
      className={`relative flex h-11 w-[140px] shrink-0 items-center pl-[62px] pr-2 text-left text-[10px] leading-tight transition-colors active:scale-95 ${
        active ? chipActive : chipIdle
      }`}
    >
      {/* The cut-out is taller than the chip and pops out over its top edge.
          multiply turns the photo's white background into the chip/page colour;
          the brightness lift first pushes off-white backgrounds to pure white. */}
      {image && !missing ? (
        <span className="pointer-events-none absolute bottom-0.5 left-0.5 h-[58px] w-[58px]">
          <Image
            src={image}
            alt=""
            fill
            sizes="58px"
            className="object-contain object-bottom brightness-[1.08] contrast-[1.05] mix-blend-multiply"
            onError={() => setMissing(true)}
          />
        </span>
      ) : photo ? (
        <span className="pointer-events-none absolute bottom-1 left-1.5 h-9 w-12 overflow-hidden bg-white">
          <Image src={photo} alt="" fill sizes="48px" className="object-cover" />
        </span>
      ) : (
        <span className="absolute bottom-1 left-1.5 h-9 w-12 overflow-hidden">
          <ProductPlaceholder category={category} subCategory={name} />
        </span>
      )}
      <span className="line-clamp-2 min-w-0 flex-1">{subcategoryLabel(name)}</span>
      {active && (
        <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-neutral-900 text-white shadow-sm ring-2 ring-white">
          <Check className="h-2.5 w-2.5" strokeWidth={3.5} aria-hidden />
        </span>
      )}
    </button>
  );
}

// "Under â‚¹10,000", "â‚¹10,000 â€“ â‚¹20,000", "â‚¹40,000+".
const priceLabel = (min: number | null, max: number | null) =>
  min !== null && max !== null ? `${formatINR(min)} â€“ ${formatINR(max)}` : max !== null ? `Under ${formatINR(max)}` : `${formatINR(min ?? 0)}+`;

// An icon for a spec chip, guessed from the spec's name ("Material", "Seating", "Size"â€¦).
function specIcon(label: string): LucideIcon {
  // Checked in order: "Frame material" is a frame, "Upholstery fabric" is upholstery.
  const l = label.toLowerCase();
  if (/door|shutter/.test(l)) return DoorClosed;
  if (/drawer/.test(l)) return Archive;
  if (/shel(f|ves)|rack|tier/.test(l)) return Rows3;
  if (/frame|structure|body/.test(l)) return Square;
  if (/upholster|cushion|padding|foam/.test(l)) return Sofa;
  if (/finish|polish|paint|coat|laminate/.test(l)) return SwatchBook;
  if (/colou?r|shade/.test(l)) return Palette;
  if (/shape|style|design/.test(l)) return Shapes;
  if (/storage/.test(l)) return Package;
  if (/bed|mattress/.test(l)) return BedDouble;
  if (/recline|mechanism|adjust/.test(l)) return Settings2;
  if (/material|fabric|wood|cloth|leather|texture/.test(l)) return Layers;
  if (/size|dimension|width|length|height|depth/.test(l)) return Ruler;
  if (/seat|seater|capacity|person|people/.test(l)) return Users;
  if (/warranty|guarantee/.test(l)) return ShieldCheck;
  if (/weight|load/.test(l)) return Weight;
  return Tag;
}

// The colour chip's lead: the picked colours' swatches, overlapped, or a colour wheel.
function ColourLead({ swatches, active }: { swatches: string[]; active: boolean }) {
  const ring = active ? "ring-white/70" : "ring-black/15";
  if (!swatches.length) {
    return (
      <span
        className={`h-3.5 w-3.5 shrink-0 rounded-full ring-1 ${ring}`}
        style={{ background: "conic-gradient(#D32F2F, #F57C00, #FBC02D, #388E3C, #1976D2, #7B1FA2, #D32F2F)" }}
        aria-hidden
      />
    );
  }
  return (
    <span className="flex shrink-0 items-center" aria-hidden>
      {swatches.slice(0, 3).map((bg, i) => (
        <span key={i} className={`h-3.5 w-3.5 rounded-full ring-1 ${ring} ${i ? "-ml-1.5" : ""}`} style={{ background: bg }} />
      ))}
    </span>
  );
}

// A quick filter chip: what it filters, or what's picked in it. Opens its QuickFilterSheet.
// `lead` is a small visual before the text: an icon or colour swatches.
function QuickChip({ label, active, onClick, lead }: { label: string; active: boolean; onClick: () => void; lead?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      className={`inline-flex h-7 min-w-[88px] shrink-0 items-center gap-1.5 text-[11px] ring-1 ring-inset transition-colors active:scale-95 md:text-xs ${
        lead ? "pl-2.5 pr-3" : "pl-4 pr-3"
      } ${
        active
          ? "bg-neutral-900 font-semibold text-white ring-neutral-900"
          : "bg-[#f0f0f0] font-medium text-neutral-800 ring-neutral-300 shadow-[0_1px_1px_rgba(0,0,0,0.06)] hover:bg-neutral-200 hover:ring-neutral-400"
      }`}
    >
      {lead}
      <span className="max-w-[150px] flex-1 truncate text-left">{label}</span>
      <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
    </button>
  );
}

// A lucide icon sized for a quick chip.
const chipIcon = (Icon: LucideIcon, active: boolean) => (
  <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "" : "text-neutral-500"}`} strokeWidth={2.25} aria-hidden />
);

// The Products tab: a back button, a title saying what's shown, "Filter & sort", then the
// products. Opened from a collection on the Catalog tab (its category and product type are
// in the URL, /sofa/l-shape): just its products. Opened from the tab bar (every
// product): the category boxes and product-type chips too, as toggles that narrow the list
// in place (tapping the selected one clears it).
export default function CatalogPage({ filters }: { filters: CatalogFilters }) {
  const { products, store, backToCatalog, whatsAppUrl, onWhatsAppLinkClick } = useCatalog();
  const [sheetOpen, setSheetOpen] = useState(false);

  const categories = useMemo(() => sortCategoryNames(products.map((p) => p.categoryName).filter(Boolean)), [products]);
  const urlCategory = categories.includes(filters.category) ? filters.category : "";
  // Every product: the boxes and chips pick a category and type here (kept while a product
  // is open, as this page stays mounted underneath).
  const browsing = !urlCategory;
  const [pick, setPick] = useState({ category: "", subCategory: "" });
  const pickedCategory = categories.includes(pick.category) ? pick.category : "";
  const category = browsing ? pickedCategory : urlCategory;
  const subCategory = browsing ? (pickedCategory ? pick.subCategory : "") : filters.subCategory;

  const toggleCategory = (next: string) =>
    setPick((p) => ({ category: p.category === next ? "" : next, subCategory: "" }));
  const toggleSubCategory = (next: string) =>
    setPick((p) => ({ ...p, subCategory: p.subCategory === next ? "" : next }));

  // A product photo for each category box without its own picture.
  const categoryPhotos = useMemo(() => {
    const photos = new Map<string, string>();
    for (const p of products) if (p.mainImageUrl && !photos.has(p.categoryName)) photos.set(p.categoryName, p.mainImageUrl);
    return photos;
  }, [products]);
  // The picked category's product types, in order of first appearance, each with a photo.
  const subCategories = useMemo(() => {
    if (!browsing || !pickedCategory) return [];
    const byName = new Map<string, string>();
    for (const p of products) {
      if (p.categoryName !== pickedCategory || !p.subcategoryName) continue;
      if (!byName.has(p.subcategoryName) || (!byName.get(p.subcategoryName) && p.mainImageUrl)) {
        byName.set(p.subcategoryName, p.mainImageUrl);
      }
    }
    return [...byName.entries()].map(([name, photo]) => ({ name, photo }));
  }, [browsing, pickedCategory, products]);
  const known = findCategory(pickedCategory);
  const cutoutFor = (sub: string) => known?.subcategories.find((s) => s.name === sub)?.image;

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
  const hasOptions = !!options.price || options.types.length > 0 || options.colors.length > 0 || options.specs.length > 0;
  const shown = useMemo(() => applyRefine(collection, refine), [collection, refine]);
  const setRefine = (next: RefineFilters) => setRefineState({ view, refine: next });

  // Quick filter chips under the title, once a category is chosen: Type, Colour, Price and the two most common specs.
  // Type is left out while the product-type chips are on screen (they do the same).
  const buckets = useMemo(() => priceBuckets(collection), [collection]);
  const [quick, setQuick] = useState<string | null>(null);
  const showTypeChip = options.types.length > 1 && subCategories.length === 0;
  const quickSpecs = options.specs.slice(0, 2);
  // Only inside a category: "All products" spans every category, so it has none.
  const hasQuick =
    !!category && (showTypeChip || options.colors.length > 0 || buckets.length > 0 || quickSpecs.length > 0);
  const priceOn = refine.minPrice !== null || refine.maxPrice !== null;
  const pickedLabel = (labels: string[], name: string) =>
    labels.length === 0 ? name : labels.length === 1 ? labels[0] : `${name} (${labels.length})`;

  // The open quick sheet's title and choices, and what tapping one does.
  const quickSheet = (() => {
    if (quick === "type") {
      return {
        title: "Type",
        multiple: true,
        options: options.types.map((t): QuickOption => ({
          key: t.key,
          label: subcategoryLabel(t.label),
          count: t.count,
          on: refine.types.includes(t.key),
        })),
        pick: (k: string) => setRefine({ ...refine, types: toggleKey(refine.types, k) }),
        clear: () => setRefine({ ...refine, types: [] }),
      };
    }
    if (quick === "colour") {
      return {
        title: "Colour",
        multiple: true,
        options: options.colors.map((c): QuickOption => ({
          key: c.key,
          label: c.label,
          count: c.count,
          on: refine.colors.includes(c.key),
          swatch: swatchBackground({ name: c.label, hex: c.hex }),
        })),
        pick: (k: string) => setRefine({ ...refine, colors: toggleKey(refine.colors, k) }),
        clear: () => setRefine({ ...refine, colors: [] }),
      };
    }
    if (quick === "price") {
      const anyKey = "any";
      return {
        title: "Price",
        multiple: false,
        options: [
          { key: anyKey, label: "Any price", on: !priceOn },
          ...buckets.map((b): QuickOption => ({
            key: b.key,
            label: priceLabel(b.min, b.max),
            count: b.count,
            on: refine.minPrice === b.min && refine.maxPrice === b.max,
          })),
        ],
        pick: (k: string) => {
          const b = buckets.find((x) => x.key === k);
          setRefine({ ...refine, minPrice: b?.min ?? null, maxPrice: b?.max ?? null });
          setQuick(null);
        },
        clear: () => {
          setRefine({ ...refine, minPrice: null, maxPrice: null });
          setQuick(null);
        },
      };
    }
    const spec = quick?.startsWith("spec:") ? options.specs.find((s) => `spec:${s.key}` === quick) : undefined;
    if (spec) {
      const selected = refine.specs[spec.key] ?? [];
      return {
        title: spec.label,
        multiple: true,
        options: spec.values.map((v): QuickOption => ({ key: v.key, label: v.label, count: v.count, on: selected.includes(v.key) })),
        pick: (k: string) => setRefine({ ...refine, specs: { ...refine.specs, [spec.key]: toggleKey(selected, k) } }),
        clear: () => setRefine({ ...refine, specs: { ...refine.specs, [spec.key]: [] } }),
      };
    }
    return null;
  })();

  // Only a few products: more to look at under them. A product type shows the rest of its
  // category first; then (or for a whole category) products from the other categories.
  const few = shown.length > 0 && shown.length <= FEW && !!category && !browsing;
  const related = useMemo(() => {
    if (!few) return [];
    const inView = new Set(shown.map((p) => p.id));
    const rest = products.filter((p) => !inView.has(p.id));
    const sameCategory = subCategory ? rest.filter((p) => p.categoryName === category) : [];
    const others = rest.filter((p) => p.categoryName !== category);
    return [...sameCategory, ...others].slice(0, MAX_RELATED);
  }, [few, shown, products, category, subCategory]);
  const relatedTitle = subCategory && related[0]?.categoryName === category ? `More in ${categoryLabel(category)}` : "You may also like";

  // Products this visitor opened lately (newest first), kept in this browser.
  const recentIds = useStoredList(recentListKey(store.slug));
  const recent = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return recentIds.flatMap((id) => byId.get(id) ?? []).slice(0, MAX_RECENT);
  }, [recentIds, products]);

  if (!products.length) {
    return (
      <div className="border border-neutral-200 bg-white p-6 text-center md:mx-auto md:my-10 md:max-w-md">
        <p className="text-[11px] font-semibold text-neutral-800">No products yet.</p>
        <p className="mt-1 text-[10px] text-neutral-500">Check back soon, or message us on WhatsApp.</p>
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
          className="-ml-1.5 grid h-11 w-11 shrink-0 place-items-center text-neutral-900 transition-colors hover:bg-neutral-100 active:bg-neutral-200"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold leading-tight text-[#111111] md:text-lg">{title}</h1>
          <p className="mt-0.5 truncate text-[10px] text-neutral-500 md:text-xs">
            {subCategory && category ? `${categoryLabel(category)} Â· ` : ""}
            {items(shown.length)}
          </p>
        </div>
        {hasOptions && (
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className={`inline-flex h-10 shrink-0 items-center gap-1.5 px-4 text-[11px] font-semibold ring-1 ring-inset transition-colors active:scale-95 md:text-xs ${
              refineCount > 0
                ? "bg-neutral-900 text-white ring-neutral-900"
                : "bg-[#f0f0f0] text-neutral-800 ring-neutral-300 shadow-[0_1px_1px_rgba(0,0,0,0.06)] hover:bg-neutral-200 hover:ring-neutral-400"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filter &amp; sort{refineCount > 0 ? ` (${refineCount})` : ""}
          </button>
        )}
      </div>

      {/* Quick filters: one tap opens a short list for Type, Price or a spec. */}
      {hasQuick && (
        <div
          role="toolbar"
          aria-label="Quick filters"
          className="-mx-3 flex gap-2 overflow-x-auto px-3 py-0.5 no-scrollbar md:mx-0 md:flex-wrap md:overflow-visible md:px-5 md:pt-4"
        >
          {showTypeChip && (
            <QuickChip
              label={pickedLabel(refine.types.map(subcategoryLabel), "Type")}
              active={refine.types.length > 0}
              onClick={() => setQuick("type")}
              lead={chipIcon(LayoutGrid, refine.types.length > 0)}
            />
          )}
          {options.colors.length > 0 && (
            <QuickChip
              label={pickedLabel(refine.colors, "Colour")}
              active={refine.colors.length > 0}
              onClick={() => setQuick("colour")}
              lead={
                <ColourLead
                  active={refine.colors.length > 0}
                  swatches={options.colors
                    .filter((c) => refine.colors.includes(c.key))
                    .map((c) => swatchBackground({ name: c.label, hex: c.hex }))}
                />
              }
            />
          )}
          {buckets.length > 0 && (
            <QuickChip
              label={priceOn ? priceLabel(refine.minPrice, refine.maxPrice) : "Price"}
              active={priceOn}
              onClick={() => setQuick("price")}
              lead={chipIcon(IndianRupee, priceOn)}
            />
          )}
          {quickSpecs.map((spec) => {
            const selected = refine.specs[spec.key] ?? [];
            const labels = spec.values.filter((v) => selected.includes(v.key)).map((v) => v.label);
            return (
              <QuickChip
                key={spec.key}
                label={pickedLabel(labels, spec.label)}
                active={labels.length > 0}
                onClick={() => setQuick(`spec:${spec.key}`)}
                lead={chipIcon(specIcon(spec.label), labels.length > 0)}
              />
            );
          })}
          {refineCount > 0 && (
            <button
              type="button"
              onClick={() => setRefine(EMPTY_REFINE)}
              className="inline-flex h-7 shrink-0 items-center gap-1 px-2.5 text-[11px] font-semibold text-neutral-600 transition-colors hover:text-neutral-900 md:text-xs"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Every product: category boxes, then the picked category's product types */}
      {browsing && categories.length > 1 && (
        <div className="md:px-5 md:pt-4">
          <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 no-scrollbar md:mx-0 md:flex-wrap md:gap-2.5 md:px-0">
            {categories.map((cat) => (
              <div key={cat} className="shrink-0">
                <CategoryBox
                  category={cat}
                  photo={categoryPhotos.get(cat)}
                  active={pickedCategory === cat}
                  onClick={() => toggleCategory(cat)}
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {subCategories.length > 0 && (
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 pt-4 no-scrollbar md:mx-0 md:flex-wrap md:gap-x-2.5 md:gap-y-5 md:overflow-visible md:px-5 md:pt-5">
          {subCategories.map((sub) => (
            <SubcategoryChip
              key={sub.name}
              category={pickedCategory}
              name={sub.name}
              image={cutoutFor(sub.name)}
              photo={sub.photo || undefined}
              active={subCategory === sub.name}
              onClick={() => toggleSubCategory(sub.name)}
            />
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="space-y-2 border border-neutral-200 bg-white p-6 text-center md:border-0 md:py-14">
          <p className="text-[11px] font-semibold text-neutral-800 md:text-[13px]">No products match these filters.</p>
          <button
            type="button"
            onClick={() => setRefineState({ view, refine: EMPTY_REFINE })}
            className="bg-neutral-900 px-4 py-2 text-[11px] font-semibold text-white"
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
              <span className="block text-xs font-semibold text-neutral-900">Looking for more {title.toLowerCase()}?</span>
              <span className="block text-[10px] leading-snug text-neutral-500">
                Ask us on WhatsApp: we can share more designs and sizes.
              </span>
            </span>
          </a>

          {/* Recently viewed, then related products: rows that scroll sideways, running to
              the screen edge on phones. */}
          {[
            { title: 'Recently viewed', items: recent },
            { title: relatedTitle, items: related },
          ].map(({ title: railTitle, items }) => (
            <ProductRail
              key={railTitle}
              title={railTitle}
              products={items}
              className="mt-3 md:mt-0 md:border-t md:border-neutral-100 md:pb-5 md:pt-4"
              titleClassName="px-0.5 md:px-5"
              listClassName="-mx-3 scroll-px-3 px-3 md:mx-0 md:scroll-px-5 md:px-5"
            />
          ))}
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

      {quickSheet && (
        <QuickFilterSheet
          title={quickSheet.title}
          options={quickSheet.options}
          multiple={quickSheet.multiple}
          resultCount={shown.length}
          onPick={quickSheet.pick}
          onClear={quickSheet.clear}
          onClose={() => setQuick(null)}
        />
      )}
    </section>
  );
}
