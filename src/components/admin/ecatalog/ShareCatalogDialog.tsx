"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Eye,
  LayoutGrid,
  Link2,
  ListChecks,
  Search,
  Share2,
  Store,
  Tag,
  X,
  type LucideIcon,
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
  const countIn = (category: string, sub?: string) =>
    published.filter((p) => p.categoryName === category && (sub === undefined || p.subcategoryName === sub)).length;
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
          <div className="flex-1 overflow-y-auto px-5 pb-5 pt-3 sm:px-6">
            <SectionLabel>What do you want to send?</SectionLabel>
            <div role="radiogroup" aria-label="What to send" className="grid grid-cols-2 gap-2.5">
              <OptionTile
                icon={Store}
                title="Full catalog"
                detail={items(published.length)}
                selected={choice === "all"}
                onClick={() => choose("all")}
              />
              <OptionTile
                icon={LayoutGrid}
                title="One category"
                detail={choice === "category" ? items(countIn(category)) : "e.g. all sofas"}
                selected={choice === "category"}
                onClick={() => choose("category")}
              />
              <OptionTile
                icon={Tag}
                title="One type"
                detail={choice === "subcategory" ? items(count) : "e.g. L-shape sofas"}
                selected={choice === "subcategory"}
                onClick={() => choose("subcategory")}
              />
              <OptionTile
                icon={ListChecks}
                title="Pick products"
                detail={picked.length ? `${picked.length} picked` : `Up to ${MAX_PICKS}`}
                selected={choice === "products"}
                chevron
                onClick={() => choose("products")}
              />
            </div>

            {(choice === "category" || choice === "subcategory") && (
              <div className="admin-fade-in mt-6">
                <SectionLabel>Which category?</SectionLabel>
                <div role="radiogroup" aria-label="Category" className="flex flex-wrap gap-2">
                  {categories.map((name) => (
                    <Chip
                      key={name}
                      selected={name === category}
                      count={countIn(name)}
                      icon={<CategoryIcon category={name} className="h-4 w-4" strokeWidth={1.9} aria-hidden />}
                      onClick={() => pickCategory(name)}
                    >
                      {categoryLabel(name)}
                    </Chip>
                  ))}
                </div>

                {choice === "subcategory" && (
                  <div className="admin-fade-in mt-6">
                    <SectionLabel>Which type of {categoryLabel(category).toLowerCase()}?</SectionLabel>
                    {subCategories.length ? (
                      <div role="radiogroup" aria-label="Type" className="flex flex-wrap gap-2">
                        {subCategories.map((name) => (
                          <Chip
                            key={name}
                            selected={name === subCategory}
                            count={countIn(category, name)}
                            onClick={() => {
                              hapticTick();
                              setSubPick(name);
                            }}
                          >
                            {subcategoryLabel(name)}
                          </Chip>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-md bg-paper px-3.5 py-3 text-[13px] text-slate">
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
          <footer className="shrink-0 border-t border-line bg-white/95 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6 sm:pb-5">
            <div className="mb-3 flex min-h-11 items-center gap-3 rounded-md bg-paper px-3.5 py-2">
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
                  className="relative -mr-1.5 inline-flex h-11 shrink-0 items-center gap-1.5 overflow-hidden rounded-md px-2 text-[13px] font-semibold text-primary hover:bg-white"
                  onPointerDown={ripple}
                >
                  <Eye className="h-4 w-4" aria-hidden />
                  See it
                </a>
              )}
            </div>

            <a
              href={ready ? whatsAppShareUrl(message) : undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!ready}
              onPointerDown={ripple}
              onClick={(e) => (ready ? onShared?.() : e.preventDefault())}
              className={`relative flex h-12 w-full select-none items-center justify-center gap-2 overflow-hidden rounded-md bg-[#25D366] text-[15px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-[#1fb855] active:scale-[0.98] ${
                ready ? "" : "pointer-events-none opacity-50"
              }`}
            >
              <WhatsAppIcon className="h-[18px] w-[18px]" />
              Send on WhatsApp
            </a>
            <div className={`mt-2 grid gap-2 ${nativeShare ? "grid-cols-2" : "grid-cols-1"}`}>
              <button type="button" onClick={copy} onPointerDown={ripple} disabled={!ready} className={`${authSecondaryButtonClass} w-full`}>
                {copied ? (
                  <Check className="admin-pop-check h-[18px] w-[18px] text-emerald-600" aria-hidden />
                ) : (
                  <Link2 className="h-[18px] w-[18px]" aria-hidden />
                )}
                <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
              </button>
              {nativeShare && (
                <button
                  type="button"
                  onClick={async () => (await shareNatively(`${storeName} · ${scopeTitle(scope)}`, message)) && onShared?.()}
                  onPointerDown={ripple}
                  disabled={!ready}
                  className={`${authSecondaryButtonClass} w-full`}
                >
                  <Share2 className="h-[18px] w-[18px]" aria-hidden />
                  Other apps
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
  return <p className="mb-2.5 text-[13px] font-semibold text-ink">{children}</p>;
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

// A big option card (BusinessTypePicker style, single choice): an icon tile, a title and
// a short detail, with a check badge when selected.
function OptionTile({
  icon: Icon,
  title,
  detail,
  selected,
  chevron = false,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  selected: boolean;
  /** Opens another screen (Pick products). */
  chevron?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      onPointerDown={ripple}
      className={`relative flex min-h-[104px] flex-col items-start gap-2 overflow-hidden rounded-md border p-3 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] ${
        selected ? "border-primary bg-tint/60 ring-1 ring-inset ring-primary" : "border-line bg-white hover:border-slate/35"
      }`}
    >
      <span
        className={`grid h-10 w-10 place-items-center rounded-md transition-colors ${
          selected ? "bg-white text-primary" : "bg-paper text-slate"
        }`}
        aria-hidden
      >
        <Icon className="h-5 w-5" strokeWidth={1.9} />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-0.5 text-[15px] font-semibold leading-tight text-ink">
          {title}
          {chevron && <ChevronRight className="h-4 w-4 shrink-0 text-slate" aria-hidden />}
        </span>
        <span className="mt-0.5 block text-[12.5px] leading-snug text-slate">{detail}</span>
      </span>
      {selected && (
        <span className="admin-pop-check absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-primary text-white" aria-hidden>
          <Check className="h-3 w-3" strokeWidth={3.5} />
        </span>
      )}
    </button>
  );
}

// A tappable chip for a category or type, with how many products it has.
function Chip({
  selected,
  count,
  icon,
  onClick,
  children,
}: {
  selected: boolean;
  count: number;
  icon?: ReactNode;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      onPointerDown={ripple}
      className={`relative inline-flex h-11 max-w-full items-center gap-2 overflow-hidden rounded-md border px-3 text-[14px] transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] ${
        selected
          ? "border-primary bg-tint/60 font-semibold text-ink ring-1 ring-inset ring-primary"
          : "border-line bg-white font-medium text-ink hover:border-slate/35"
      }`}
    >
      {icon && <span className={selected ? "text-primary" : "text-slate"}>{icon}</span>}
      <span className="truncate">{children}</span>
      <span className={`text-[12px] tabular-nums ${selected ? "text-primary" : "text-slate"}`}>{count}</span>
    </button>
  );
}
