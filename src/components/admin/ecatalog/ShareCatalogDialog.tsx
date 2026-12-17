"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Check, ChevronRight, Eye, Link2, ListChecks, Search, Share2, Store, X } from "lucide-react";
import CategoryIcon from "@/components/CategoryIcon";
import {
  MAX_PICKS,
  canShareNatively,
  copyText,
  scopeSubPath,
  scopeTitle,
  shareMessage,
  shareNatively,
  whatsAppShareUrl,
  type ShareScope,
} from "@/components/furniture-catalog/shareLinks";
import { WhatsAppIcon } from "@/components/furniture-catalog/shared";
import type { Product } from "@/lib/adminProducts";
import { matchesWords, queryWords, textWords } from "@/lib/search";
import { categoryLabel, searchTerms, sortCategoryNames, subcategoryLabel } from "@/lib/taxonomy";
import { authInputClass, authInputIconClass, authSecondaryButtonClass } from "../AuthLayout";
import { hapticTick, ripple } from "../ripple";
import { useOverlay } from "./useOverlay";

type Choice = "all" | "category" | "products";

/** The "Picked" filter chip on the pick screen (not a category name). */
const PICKED_FILTER = "\u0000picked";

const items = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

// Share the live catalog with customers: everything, one category, or products the owner
// picks. Built like a phone's share sheet: a bottom sheet on phones (a centred card on
// desktop) with photo tiles from the store's own products, and the send buttons pinned at
// the bottom. Picking opens a photo grid with search, category and type filters, and
// "Select all". Only published products are on the live catalog, so only they count and
// can be picked. Sent on WhatsApp, as a copied link, or with another app.
export default function ShareCatalogDialog({
  products,
  storeName,
  liveUrl,
  initialCategory,
  onShared,
  onClose,
}: {
  products: Product[];
  storeName: string;
  /** The store's live catalog, e.g. https://demostore.catalog24.in */
  liveUrl: string;
  /** The category filtered on the products page, preselected when it has published products. */
  initialCategory?: string;
  /** Called once something was sent or copied (the dashboard ticks off "Share your catalog link"). */
  onShared?: () => void;
  onClose: () => void;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onClose);
  const published = useMemo(() => products.filter((p) => p.isActive), [products]);
  const categories = useMemo(
    () => sortCategoryNames(published.map((p) => p.categoryName).filter(Boolean)),
    [published],
  );
  const inCategory = (category: string) => published.filter((p) => p.categoryName === category);
  const startsInCategory = !!initialCategory && categories.includes(initialCategory);

  const [choice, setChoice] = useState<Choice>(startsInCategory ? "category" : "all");
  const [category, setCategory] = useState(startsInCategory ? initialCategory! : (categories[0] ?? ""));
  const [step, setStep] = useState<"main" | "pick">("main");
  const [picked, setPicked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const nativeShare = canShareNatively();

  // Pick screen filters: search words, a category chip (or "Picked"), and a type chip.
  const [query, setQuery] = useState("");
  const [filterPick, setFilterPick] = useState("");
  const [filterType, setFilterType] = useState("");

  const pickedProducts = published.filter((p) => picked.includes(p.id));
  // "Picked" with nothing left picked (its chip is gone) shows everything.
  const filterCategory = filterPick === PICKED_FILTER && !picked.length ? "" : filterPick;
  const sending = choice === "category" ? inCategory(category) : choice === "products" ? pickedProducts : published;
  const scope: ShareScope =
    choice === "category"
      ? { kind: "category", category }
      : choice === "products"
        ? { kind: "products", ids: picked }
        : { kind: "all" };
  const count = sending.length;
  const ready = count > 0;
  const url = new URL(scopeSubPath(scope) || "/", liveUrl).toString();
  const message = shareMessage(storeName, scope, count, url);

  const chooseAll = () => {
    hapticTick();
    setChoice("all");
  };
  const chooseCategory = (name: string) => {
    hapticTick();
    setChoice("category");
    setCategory(name);
  };
  const openPicker = () => {
    hapticTick();
    setChoice("products");
    setStep("pick");
  };

  const copy = async () => {
    if (await copyText(url)) {
      hapticTick();
      setCopied(true);
      onShared?.();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // --- Pick screen ---
  const filterTypes = useMemo(
    () =>
      filterCategory && filterCategory !== PICKED_FILTER
        ? [...new Set(published.filter((p) => p.categoryName === filterCategory).map((p) => p.subcategoryName).filter(Boolean))]
        : [],
    [published, filterCategory],
  );
  const words = queryWords(query);
  const listed = published.filter(
    (p) =>
      (filterCategory === PICKED_FILTER
        ? picked.includes(p.id)
        : !filterCategory || (p.categoryName === filterCategory && (!filterType || p.subcategoryName === filterType))) &&
      (!words.length ||
        matchesWords(textWords(p.productName, p.subcategoryName, ...searchTerms(p.categoryName, p.subcategoryName)), words)),
  );
  const full = picked.length >= MAX_PICKS;
  const room = MAX_PICKS - picked.length;
  const listedUnpicked = listed.filter((p) => !picked.includes(p.id));
  const allListedPicked = listed.length > 0 && listedUnpicked.length === 0;

  const togglePick = (id: string) => {
    hapticTick();
    setPicked((list) => (list.includes(id) ? list.filter((i) => i !== id) : list.length < MAX_PICKS ? [...list, id] : list));
  };
  const selectListed = () => {
    hapticTick();
    if (allListedPicked) {
      const off = new Set(listed.map((p) => p.id));
      setPicked((list) => list.filter((id) => !off.has(id)));
    } else {
      setPicked((list) => [...list, ...listedUnpicked.slice(0, MAX_PICKS - list.length).map((p) => p.id)]);
    }
  };
  const pickType = (name: string) => {
    hapticTick();
    setFilterType(name);
  };
  const filterBy = (name: string) => {
    hapticTick();
    setFilterPick(name);
    setFilterType("");
  };

  return (
    <div
      className="admin-fade-in fixed inset-0 z-[110] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-catalog-title"
        tabIndex={-1}
        className="admin-pop-in flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg bg-white shadow-2xl focus:outline-none sm:max-h-[86dvh] sm:max-w-[460px] sm:rounded-lg"
      >
        {/* Sheet handle (phones) */}
        <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden />

        {/* Top bar */}
        <header className="flex shrink-0 items-center gap-1 px-2 pb-1 pt-1 sm:pt-2">
          {step === "pick" ? (
            <IconButton label="Back" onClick={() => setStep("main")}>
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </IconButton>
          ) : (
            <span className="w-3" aria-hidden />
          )}
          <div className="min-w-0 flex-1">
            <h2 id="share-catalog-title" className="truncate text-[17px] font-bold tracking-[-0.01em] text-ink">
              {step === "pick" ? "Pick products" : "Share with customers"}
            </h2>
            <p className="truncate text-[13px] text-slate" aria-live="polite">
              {step === "pick"
                ? full
                  ? `${MAX_PICKS} picked · the most for one link`
                  : `${picked.length} of ${MAX_PICKS} picked`
                : "Send your catalog link on WhatsApp"}
            </p>
          </div>
          {step === "pick" && picked.length > 0 && (
            <button
              type="button"
              onClick={() => {
                hapticTick();
                setPicked([]);
              }}
              onPointerDown={ripple}
              className="relative h-11 shrink-0 overflow-hidden rounded-md px-2.5 text-[14px] font-semibold text-primary hover:bg-paper"
            >
              Clear
            </button>
          )}
          <IconButton label="Close" onClick={onClose}>
            <X className="h-5 w-5" aria-hidden />
          </IconButton>
        </header>

        {published.length === 0 ? (
          <div className="px-5 pb-8 pt-6 text-center sm:px-8">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-tint text-primary">
              <Share2 className="h-5 w-5" aria-hidden />
            </span>
            <p className="mt-3 text-[15px] font-semibold text-ink">No products to share yet</p>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-slate">
              Customers only see published products. Publish a product first, then share it from here.
            </p>
          </div>
        ) : step === "main" ? (
          <div className="flex-1 overflow-y-auto px-4 pb-4 pt-2 sm:px-6">
            <SectionLabel>What do you want to send?</SectionLabel>
            <div role="radiogroup" aria-label="What to send" className="grid grid-cols-4 gap-x-2 gap-y-3">
              <OptionTile
                cover={<Cover products={published} collage />}
                title="Full catalog"
                count={published.length}
                selected={choice === "all"}
                onClick={chooseAll}
              />
              {categories.map((name) => (
                <OptionTile
                  key={name}
                  cover={
                    <Cover
                      products={inCategory(name)}
                      fallback={<CategoryIcon category={name} className={FALLBACK_ICON} strokeWidth={1.75} />}
                    />
                  }
                  title={categoryLabel(name)}
                  count={inCategory(name).length}
                  selected={choice === "category" && category === name}
                  onClick={() => chooseCategory(name)}
                />
              ))}
            </div>

            {/* Hand-picked products: opens the picker */}
            <button
              type="button"
              onClick={openPicker}
              onPointerDown={ripple}
              aria-pressed={choice === "products"}
              className={`relative mt-4 flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-md border p-2 pr-3 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] ${
                choice === "products" ? "border-primary bg-tint/60 ring-1 ring-inset ring-primary" : "border-line bg-white hover:border-slate/35"
              }`}
            >
              <span className="h-12 w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-inset ring-ink/[0.08]">
                <Cover products={pickedProducts} collage fallback={<ListChecks className="h-5 w-5" strokeWidth={1.9} />} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-tight text-ink">Pick products</span>
                <span className="mt-0.5 block truncate text-[12.5px] text-slate">
                  {picked.length ? `${items(picked.length)} picked · tap to change` : `Choose up to ${MAX_PICKS} to send together`}
                </span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate" aria-hidden />
            </button>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            {/* Search and filters */}
            <div className="shrink-0 border-b border-line pb-2">
              <div className="px-4 pt-1 sm:px-6">
                <label className="relative block">
                  <span className="sr-only">Search products</span>
                  <Search className={authInputIconClass} aria-hidden />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name or category"
                    enterKeyHint="search"
                    autoComplete="off"
                    className={authInputClass}
                  />
                </label>
              </div>
              <ChipRail label="Filter by category" className="mt-2">
                <Chip selected={!filterCategory} onClick={() => filterBy("")}>
                  All <ChipCount>{published.length}</ChipCount>
                </Chip>
                {picked.length > 0 && (
                  <Chip selected={filterCategory === PICKED_FILTER} onClick={() => filterBy(PICKED_FILTER)}>
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                    Picked <ChipCount>{picked.length}</ChipCount>
                  </Chip>
                )}
                {categories.map((name) => (
                  <Chip key={name} selected={filterCategory === name} onClick={() => filterBy(name)}>
                    <span className="-ml-1.5 h-6 w-6 shrink-0 overflow-hidden rounded-full ring-1 ring-inset ring-ink/[0.08]">
                      <Cover
                        products={inCategory(name)}
                        fallback={<CategoryIcon category={name} className="h-3.5 w-3.5" strokeWidth={2} />}
                      />
                    </span>
                    {categoryLabel(name)} <ChipCount>{inCategory(name).length}</ChipCount>
                  </Chip>
                ))}
              </ChipRail>
              {filterTypes.length > 1 && (
                <ChipRail label="Filter by type" className="admin-fade-in mt-1.5">
                  <Chip small selected={!filterType} onClick={() => pickType("")}>
                    All types
                  </Chip>
                  {filterTypes.map((name) => (
                    <Chip key={name} small selected={filterType === name} onClick={() => pickType(name)}>
                      {subcategoryLabel(name)}
                    </Chip>
                  ))}
                </ChipRail>
              )}
            </div>

            {/* Count and Select all */}
            <div className="flex shrink-0 items-center gap-2 px-4 pt-1 sm:px-6">
              <p className="min-w-0 flex-1 truncate text-[13px] text-slate" aria-live="polite">
                {items(listed.length)}
              </p>
              {listed.length > 0 && (
                <button
                  type="button"
                  onClick={selectListed}
                  onPointerDown={ripple}
                  disabled={!allListedPicked && room === 0}
                  className="relative -mr-2 inline-flex h-11 shrink-0 items-center gap-1.5 overflow-hidden rounded-md px-2 text-[13.5px] font-semibold text-primary hover:bg-paper disabled:text-slate disabled:opacity-60"
                >
                  <span
                    className={`grid h-[18px] w-[18px] place-items-center rounded-sm border-2 ${
                      allListedPicked ? "border-primary bg-primary text-white" : "border-current"
                    }`}
                    aria-hidden
                  >
                    {allListedPicked && <Check className="h-3 w-3" strokeWidth={3.5} />}
                  </span>
                  {allListedPicked
                    ? "Unselect all"
                    : room === 0
                      ? "Limit reached"
                      : listedUnpicked.length > room
                        ? `Select ${room} more`
                        : "Select all"}
                </button>
              )}
            </div>

            {/* Photo grid */}
            <div className="flex-1 overflow-y-auto px-4 pb-3 pt-1 sm:px-6">
              {listed.length ? (
                <ul className="grid grid-cols-3 gap-x-2.5 gap-y-3 sm:grid-cols-4">
                  {listed.map((p) => (
                    <li key={p.id}>
                      <PickCard product={p} on={picked.includes(p.id)} disabled={full} onToggle={() => togglePick(p.id)} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-4 py-10 text-center text-sm text-slate">
                  {words.length ? "No products found. Try another word." : "No products here."}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Send */}
        {published.length > 0 && (
          <footer className="shrink-0 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur sm:px-6 sm:pb-5">
            <div className="mb-2.5 flex min-h-11 items-center gap-2.5">
              {ready && (
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded-md ring-1 ring-inset ring-ink/[0.08]">
                  <Cover products={sending} collage={choice !== "category"} />
                </span>
              )}
              <span className="min-w-0 flex-1 text-[13px] leading-snug">
                {ready ? (
                  <>
                    <span className="block text-slate">You&apos;re sending</span>
                    <span className="block truncate font-semibold text-ink">
                      {choice === "products" ? `${items(count)} you picked` : `${scopeTitle(scope)} · ${items(count)}`}
                    </span>
                  </>
                ) : (
                  <span className="text-slate">
                    {choice === "products" ? "Pick at least one product to send." : "Nothing to send here yet."}
                  </span>
                )}
              </span>
              {ready && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative -mr-1.5 inline-flex h-11 shrink-0 items-center gap-1.5 overflow-hidden rounded-md px-2 text-[13px] font-semibold text-primary hover:bg-paper"
                  onPointerDown={ripple}
                >
                  <Eye className="h-4 w-4" aria-hidden />
                  See it
                </a>
              )}
            </div>

            <div className="flex gap-2">
              <a
                href={ready ? whatsAppShareUrl(message) : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!ready}
                onPointerDown={ripple}
                onClick={(e) => (ready ? onShared?.() : e.preventDefault())}
                className={`relative flex h-12 min-w-0 flex-1 select-none items-center justify-center gap-2 overflow-hidden rounded-md bg-[#25D366] text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#1fb855] active:scale-[0.98] ${
                  ready ? "" : "pointer-events-none opacity-50"
                }`}
              >
                <WhatsAppIcon className="h-[18px] w-[18px]" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={copy}
                onPointerDown={ripple}
                disabled={!ready}
                aria-label={copied ? "Link copied" : "Copy link"}
                title="Copy link"
                className={`${authSecondaryButtonClass} shrink-0 px-3.5!`}
              >
                {copied ? (
                  <Check className="admin-pop-check h-[18px] w-[18px] text-emerald-600" aria-hidden />
                ) : (
                  <Link2 className="h-[18px] w-[18px]" aria-hidden />
                )}
                <span className="text-[14px]" aria-live="polite">
                  {copied ? "Copied" : "Copy"}
                </span>
              </button>
              {nativeShare && (
                <button
                  type="button"
                  onClick={async () => (await shareNatively(`${storeName} · ${scopeTitle(scope)}`, message)) && onShared?.()}
                  onPointerDown={ripple}
                  disabled={!ready}
                  aria-label="Share with other apps"
                  title="Other apps"
                  className={`${authSecondaryButtonClass} w-12 shrink-0 px-0!`}
                >
                  <Share2 className="h-[18px] w-[18px]" aria-hidden />
                </button>
              )}
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[13px] font-semibold text-ink">{children}</p>;
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={ripple}
      aria-label={label}
      className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-ink/[0.05]"
    >
      {children}
    </button>
  );
}

const FALLBACK_ICON = "h-6 w-6";
const photoOf = (p: Product) => p.mainImageUrl || p.images[0] || "";

// A product photo (or, without one, the category icon on a tint) filling its box.
function Photo({ product }: { product: Product }) {
  const src = photoOf(product);
  if (src) {
    // Plain img: an unexpected URL in Firestore must not crash the dialog the way next/image would.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />;
  }
  return (
    <span className="grid h-full w-full place-items-center bg-tint/70 text-primary">
      <CategoryIcon category={product.categoryName} className="h-1/2 w-1/2" strokeWidth={1.75} />
    </span>
  );
}

// The picture for a choice, from the store's own products (those with photos first):
// one photo, or a 2×2 collage when `collage` and there are 4 or more.
function Cover({
  products,
  collage = false,
  fallback = <Store className={FALLBACK_ICON} strokeWidth={1.75} />,
}: {
  products: Product[];
  collage?: boolean;
  /** Shown when there are no products. */
  fallback?: ReactNode;
}) {
  const shown = [...products.filter((p) => photoOf(p)), ...products.filter((p) => !photoOf(p))].slice(0, collage ? 4 : 1);
  if (!shown.length) {
    return (
      <span className="grid h-full w-full place-items-center bg-paper text-slate" aria-hidden>
        {fallback}
      </span>
    );
  }
  if (collage && shown.length === 4) {
    return (
      <span className="grid h-full w-full grid-cols-2 grid-rows-2 gap-px bg-white" aria-hidden>
        {shown.map((p) => (
          <span key={p.id} className="overflow-hidden">
            <Photo product={p} />
          </span>
        ))}
      </span>
    );
  }
  return (
    <span className="block h-full w-full" aria-hidden>
      <Photo product={shown[0]} />
    </span>
  );
}

// The round check on a photo: filled when selected, an empty ring when it can be.
function CheckDot({ on, empty = false }: { on: boolean; empty?: boolean }) {
  if (!on && !empty) return null;
  return (
    <span
      className={`absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full ring-2 ${
        on ? "admin-pop-check bg-primary text-white ring-white" : "bg-ink/15 ring-white/90"
      }`}
      aria-hidden
    >
      {on && <Check className="h-3 w-3" strokeWidth={3.5} />}
    </span>
  );
}

// A "what to send" choice: a square photo with its product count, and the name under it.
function OptionTile({
  cover,
  title,
  count,
  selected,
  onClick,
}: {
  cover: ReactNode;
  title: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${title}, ${items(count)}`}
      onClick={onClick}
      onPointerDown={ripple}
      className="relative flex min-w-0 flex-col items-center gap-1.5 overflow-hidden rounded-md pt-0.5 text-center transition-transform duration-150 active:scale-[0.97]"
    >
      <span
        className={`relative aspect-square w-[calc(100%-4px)] overflow-hidden rounded-md transition-shadow ${
          selected ? "ring-2 ring-primary ring-offset-2" : "ring-1 ring-inset ring-ink/[0.08]"
        }`}
      >
        {cover}
        <span className="absolute bottom-1 left-1 rounded-full bg-white/90 px-1.5 text-[10.5px] font-semibold leading-4 tabular-nums text-ink">
          {count}
        </span>
        <CheckDot on={selected} />
      </span>
      <span
        className={`line-clamp-2 w-full break-words text-[12px] leading-tight ${selected ? "font-bold text-ink" : "font-medium text-ink/80"}`}
      >
        {title}
      </span>
    </button>
  );
}

// A product in the picker: its photo with a check, and its name.
function PickCard({ product, on, disabled, onToggle }: { product: Product; on: boolean; disabled: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      disabled={!on && disabled}
      onClick={onToggle}
      onPointerDown={ripple}
      className="relative flex w-full flex-col gap-1 overflow-hidden rounded-md pt-0.5 text-left transition-[opacity,transform] duration-150 active:scale-[0.97] disabled:opacity-40"
    >
      <span
        className={`relative mx-auto aspect-square w-[calc(100%-4px)] overflow-hidden rounded-md transition-shadow ${
          on ? "ring-2 ring-primary ring-offset-2" : "ring-1 ring-inset ring-ink/[0.08]"
        }`}
      >
        <Photo product={product} />
        {on && <span className="absolute inset-0 bg-primary/10" aria-hidden />}
        <CheckDot on={on} empty />
      </span>
      <span className="line-clamp-2 px-0.5 text-[12px] font-medium leading-tight text-ink">
        {product.productName || "Untitled product"}
      </span>
    </button>
  );
}

// A row of filter chips that scrolls sideways, edge to edge.
function ChipRail({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className={`no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-1 sm:px-6 ${className}`}>
      {children}
    </div>
  );
}

function ChipCount({ children }: { children: ReactNode }) {
  return <span className="text-[11.5px] font-medium tabular-nums opacity-70">{children}</span>;
}

// A filter chip, orange when on. The tap area reaches 44px above and below the chip.
function Chip({
  selected,
  small = false,
  onClick,
  children,
}: {
  selected: boolean;
  small?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border transition-[background-color,border-color,color,transform] duration-150 after:absolute after:inset-x-0 after:-inset-y-1.5 active:scale-[0.96] ${
        small ? "h-7 px-3 text-[12.5px]" : "h-8 px-3 text-[13px]"
      } ${
        selected
          ? "border-primary bg-tint/60 font-semibold text-ink ring-1 ring-inset ring-primary"
          : "border-line bg-white font-medium text-ink hover:border-slate/40"
      }`}
    >
      {children}
    </button>
  );
}
