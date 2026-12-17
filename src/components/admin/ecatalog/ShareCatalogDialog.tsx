"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  Eye,
  LayoutGrid,
  Link2,
  ListChecks,
  Search,
  Share2,
  Store,
  Tag,
  X,
} from "lucide-react";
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
import { ProductThumb } from "./ProductTable";
import { useOverlay } from "./useOverlay";

type Choice = "all" | "category" | "subcategory" | "products";

const items = (n: number) => `${n} ${n === 1 ? "product" : "products"}`;

// Share the live catalog with customers: everything, one category, one type of product
// (a subcategory), or products the owner picks. Built like a phone's share sheet: a
// bottom sheet on phones (a centred card on desktop) with big tap targets, and the send
// buttons pinned at the bottom. Only published products are on the live catalog, so only
// they count and can be picked. Sent on WhatsApp, as a copied link, or with another app.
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
  const inCategory = (category: string, sub?: string) =>
    published.filter((p) => p.categoryName === category && (sub === undefined || p.subcategoryName === sub));
  const countIn = (category: string, sub?: string) => inCategory(category, sub).length;
  const startsInCategory = !!initialCategory && categories.includes(initialCategory);

  const [choice, setChoice] = useState<Choice>(startsInCategory ? "category" : "all");
  const [step, setStep] = useState<"main" | "pick">("main");
  const [category, setCategory] = useState(startsInCategory ? initialCategory! : (categories[0] ?? ""));
  const subCategories = useMemo(
    () => [...new Set(published.filter((p) => p.categoryName === category).map((p) => p.subcategoryName).filter(Boolean))],
    [published, category],
  );
  const [subPick, setSubPick] = useState("");
  const subCategory = subCategories.includes(subPick) ? subPick : (subCategories[0] ?? "");
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const nativeShare = canShareNatively();

  const scope: ShareScope =
    choice === "category"
      ? { kind: "category", category }
      : choice === "subcategory"
        ? { kind: "subcategory", category, subCategory }
        : choice === "products"
          ? { kind: "products", ids: picked }
          : { kind: "all" };
  const count =
    choice === "category"
      ? countIn(category)
      : choice === "subcategory"
        ? subCategory
          ? countIn(category, subCategory)
          : 0
        : choice === "products"
          ? picked.length
          : published.length;
  const ready = count > 0;
  const url = new URL(scopeSubPath(scope) || "/", liveUrl).toString();
  const message = shareMessage(storeName, scope, count, url);

  const choose = (next: Choice) => {
    hapticTick();
    setChoice(next);
    if (next === "products") setStep("pick");
  };
  const pickCategory = (name: string) => {
    hapticTick();
    setCategory(name);
    setSubPick("");
  };

  const copy = async () => {
    if (await copyText(url)) {
      hapticTick();
      setCopied(true);
      onShared?.();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Published products, searchable by name and by category in plain or Hindi words.
  const words = queryWords(query);
  const listed = words.length
    ? published.filter((p) =>
        matchesWords(textWords(p.productName, p.subcategoryName, ...searchTerms(p.categoryName, p.subcategoryName)), words),
      )
    : published;
  const full = picked.length >= MAX_PICKS;
  const pickedProducts = published.filter((p) => picked.includes(p.id));
  const sendingProducts =
    choice === "category"
      ? inCategory(category)
      : choice === "subcategory"
        ? inCategory(category, subCategory)
        : choice === "products"
          ? pickedProducts
          : published;
  const togglePick = (id: string) => {
    hapticTick();
    setPicked((list) => (list.includes(id) ? list.filter((i) => i !== id) : list.length < MAX_PICKS ? [...list, id] : list));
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
        className="admin-pop-in flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-lg bg-white shadow-2xl focus:outline-none sm:max-h-[86dvh] sm:max-w-[440px] sm:rounded-lg"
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
                  ? `That's the most for one link (${MAX_PICKS})`
                  : `${picked.length} picked · up to ${MAX_PICKS}`
                : "Send your catalog link on WhatsApp"}
            </p>
          </div>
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
            <div role="radiogroup" aria-label="What to send" className="grid grid-cols-4 gap-2">
              <OptionTile
                cover={<Cover products={published} collage />}
                title="Full catalog"
                detail={String(published.length)}
                selected={choice === "all"}
                onClick={() => choose("all")}
              />
              <OptionTile
                cover={<Cover products={inCategory(category)} fallback={<LayoutGrid className={FALLBACK_ICON} strokeWidth={1.75} />} />}
                title="Category"
                detail={String(countIn(category))}
                selected={choice === "category"}
                onClick={() => choose("category")}
              />
              <OptionTile
                cover={<Cover products={subCategory ? inCategory(category, subCategory) : []} fallback={<Tag className={FALLBACK_ICON} strokeWidth={1.75} />} />}
                title="Type"
                detail={subCategory ? String(countIn(category, subCategory)) : "–"}
                selected={choice === "subcategory"}
                onClick={() => choose("subcategory")}
              />
              <OptionTile
                cover={<Cover products={pickedProducts} collage fallback={<ListChecks className={FALLBACK_ICON} strokeWidth={1.75} />} />}
                title="Pick"
                detail={picked.length ? `${picked.length} ›` : `Up to ${MAX_PICKS}`}
                selected={choice === "products"}
                onClick={() => choose("products")}
              />
            </div>

            {(choice === "category" || choice === "subcategory") && (
              <div className="admin-fade-in mt-4">
                <SectionLabel>Category</SectionLabel>
                <Rail label="Category">
                  {categories.map((name) => (
                    <RailItem
                      key={name}
                      cover={<Cover products={inCategory(name)} fallback={<CategoryIcon category={name} className={FALLBACK_ICON} strokeWidth={1.75} />} />}
                      label={categoryLabel(name)}
                      count={countIn(name)}
                      selected={name === category}
                      onClick={() => pickCategory(name)}
                    />
                  ))}
                </Rail>

                {choice === "subcategory" && (
                  <div className="admin-fade-in mt-3">
                    <SectionLabel>Type of {categoryLabel(category).toLowerCase()}</SectionLabel>
                    {subCategories.length ? (
                      <Rail label="Type">
                        {subCategories.map((name) => (
                          <RailItem
                            key={name}
                            cover={<Cover products={inCategory(category, name)} fallback={<Tag className={FALLBACK_ICON} strokeWidth={1.75} />} />}
                            label={subcategoryLabel(name)}
                            count={countIn(category, name)}
                            selected={name === subCategory}
                            onClick={() => {
                              hapticTick();
                              setSubPick(name);
                            }}
                          />
                        ))}
                      </Rail>
                    ) : (
                      <p className="rounded-md bg-paper px-3 py-2.5 text-[13px] text-slate">
                        These products don&apos;t have a type yet. Send the whole category instead.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 px-5 pb-2 pt-2 sm:px-6">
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
            <ul className="flex-1 overflow-y-auto px-3 pb-2 sm:px-4">
              {listed.map((p) => {
                const on = picked.includes(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      disabled={!on && full}
                      onClick={() => togglePick(p.id)}
                      onPointerDown={ripple}
                      className={`relative flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-md px-2 py-2 text-left transition-colors disabled:opacity-40 ${
                        on ? "bg-tint/60" : "hover:bg-paper"
                      }`}
                    >
                      <ProductThumb product={p} className="h-12 w-12" rounded="rounded-md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-semibold text-ink">
                          {p.productName || "Untitled product"}
                        </span>
                        <span className="block truncate text-[13px] text-slate">
                          {[categoryLabel(p.categoryName), subcategoryLabel(p.subcategoryName)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span
                        className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                          on ? "border-primary bg-primary text-white" : "border-line bg-white"
                        }`}
                        aria-hidden
                      >
                        {on && <Check className="admin-pop-check h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </button>
                  </li>
                );
              })}
              {listed.length === 0 && (
                <li className="px-4 py-10 text-center text-sm text-slate">No products found. Try another word.</li>
              )}
            </ul>
          </div>
        )}

        {/* Send */}
        {published.length > 0 && (
          <footer className="shrink-0 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur sm:px-6 sm:pb-5">
            <div className="mb-2.5 flex min-h-11 items-center gap-2.5">
              {ready && (
                <span className="h-10 w-10 shrink-0 overflow-hidden rounded-md">
                  <Cover products={sendingProducts} collage={choice === "all" || choice === "products"} />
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
                <span className="text-[14px]" aria-live="polite">{copied ? "Copied" : "Copy"}</span>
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

// The check badge on a selected photo.
function PickedBadge() {
  return (
    <span className="admin-pop-check absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-white ring-2 ring-white" aria-hidden>
      <Check className="h-3 w-3" strokeWidth={3.5} />
    </span>
  );
}

// One of the four "what to send" choices, like an app's share-sheet row: a square
// photo, a short title and a count under it.
function OptionTile({
  cover,
  title,
  detail,
  selected,
  onClick,
}: {
  cover: ReactNode;
  title: string;
  detail: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      onPointerDown={ripple}
      className="relative flex min-w-0 flex-col items-center gap-1 overflow-hidden rounded-md pb-1 text-center transition-transform duration-150 active:scale-[0.97]"
    >
      <span
        className={`relative aspect-square w-full overflow-hidden rounded-md transition-shadow ${
          selected ? "ring-2 ring-primary ring-offset-2" : "ring-1 ring-inset ring-ink/[0.08]"
        }`}
      >
        {cover}
        {selected && <PickedBadge />}
      </span>
      <span className={`mt-1 w-full truncate text-[12.5px] leading-tight ${selected ? "font-bold text-ink" : "font-semibold text-ink"}`}>
        {title}
      </span>
      <span className={`w-full truncate text-[11px] leading-none tabular-nums ${selected ? "text-primary" : "text-slate"}`}>{detail}</span>
    </button>
  );
}

// A row of photo choices that scrolls sideways, edge to edge, like an app's category rail.
function Rail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 pt-0.5 sm:-mx-6 sm:px-6">
      {children}
    </div>
  );
}

// A category or type in a rail: its photo with the product count on it, and the name.
function RailItem({
  cover,
  label,
  count,
  selected,
  onClick,
}: {
  cover: ReactNode;
  label: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${label}, ${items(count)}`}
      onClick={onClick}
      onPointerDown={ripple}
      className="relative flex w-[72px] shrink-0 snap-start flex-col items-center gap-1.5 overflow-hidden rounded-md pb-0.5 transition-transform duration-150 active:scale-[0.97]"
    >
      <span
        className={`relative mt-0.5 h-16 w-16 overflow-hidden rounded-md transition-shadow ${
          selected ? "ring-2 ring-primary ring-offset-2" : "ring-1 ring-inset ring-ink/[0.08]"
        }`}
      >
        {cover}
        <span className="absolute bottom-1 left-1 rounded-full bg-white/90 px-1.5 text-[10.5px] font-semibold leading-4 tabular-nums text-ink">
          {count}
        </span>
        {selected && <PickedBadge />}
      </span>
      <span className={`w-full truncate text-center text-[12px] leading-tight ${selected ? "font-bold text-ink" : "font-medium text-slate"}`}>
        {label}
      </span>
    </button>
  );
}
