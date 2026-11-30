"use client";

import { useRef, useState } from "react";
import { ArrowLeft, Check, ImagePlus, RotateCcw, TriangleAlert, X } from "lucide-react";
import {
  IMAGE_TYPES,
  checkImageFile,
  checkImageSize,
  requestImageUploads,
  uploadToS3,
  type Product,
  type ProductInput,
} from "@/lib/adminProducts";
import { toWebP } from "@/lib/imageToWebp";
import { authButtonClass, authSecondaryButtonClass } from "../AuthLayout";
import { hapticTick, ripple } from "../ripple";
import { Spinner } from "../ui";

/** Products added in one go (one photo each). */
export const MAX_BULK_PRODUCTS = 30;
// Products uploaded and saved at the same time.
const PARALLEL = 3;
// The S3 folder for photos of products that have no category yet.
const BULK_FOLDER = { categoryName: "uncategorised", subcategoryName: "quick-add" };

type Status = "waiting" | "working" | "done" | "error";
type Item = { id: string; file: File; preview: string; code: string; status: Status; error?: string };

/**
 * A short code from the store name, for naming quick-added products: the initials
 * of a name with 3 or more words ("Sharma Home Decor Studio" -> "SHDS"), or else its
 * first 4 letters ("Sharma Furniture" -> "SHAR"). "ITEM" when the name has no Latin letters.
 */
export function storeCode(storeName: string): string {
  const words = storeName
    .normalize("NFKD")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean);
  const code = words.length >= 3 ? words.map((w) => w[0]).join("").slice(0, 4) : words.join("").slice(0, 4);
  return code.length >= 2 ? code : "ITEM";
}

// The next free number after the store's existing "CODE-12" style names.
function nextNumber(code: string, products: readonly Product[]): number {
  const re = new RegExp(`^${code}-(\\d+)$`);
  return products.reduce((max, p) => Math.max(max, Number(re.exec(p.productName.trim())?.[1] ?? 0)), 0) + 1;
}

// A product with just a name and its photo: the owner adds the rest later.
const quickProduct = (productName: string, url: string): ProductInput => ({
  productName,
  categoryName: "",
  subcategoryName: "",
  price: 0,
  originalPrice: 0,
  tags: [],
  keywords: [],
  rating: 0,
  reviewCount: 0,
  colors: [],
  material: "",
  dimensions: "",
  woodType: "",
  specs: [],
  stockStatus: "In Stock",
  description: "",
  highlights: [],
  isActive: true,
  mainImageUrl: url,
  plainImageUrl: "",
  images: [url],
});

// "Different products" in Add product: every photo becomes its own product, named
// with the store's code and a number ("SHAR-1", "SHAR-2"…), published straight away,
// with no AI detection and nothing else to fill in. Up to 30 at a time (fewer when the
// store is close to its product limit). Each one is uploaded, then saved with `onSave`.
export default function BulkAddProducts({
  files,
  storeName,
  products,
  remaining,
  onSave,
  onBack,
  onClose,
  onAddMore,
}: {
  files: File[];
  storeName: string;
  /** The store's products, to carry on the numbering. */
  products: readonly Product[];
  /** How many more products the store may add (its limit), or Infinity. */
  remaining: number;
  onSave: (input: ProductInput) => Promise<Product | void>;
  /** Back to adding one product. */
  onBack: () => void;
  /** Leaves Add product (to the product list). */
  onClose: () => void;
  /** "Add more" on the success screen. */
  onAddMore?: () => void;
}) {
  const max = Math.max(Math.min(MAX_BULK_PRODUCTS, remaining), 0);
  const code = storeCode(storeName);
  // Fixed when the screen opens (the products added here mustn't move it).
  const [firstNumber] = useState(() => nextNumber(code, products));
  const inputRef = useRef<HTMLInputElement>(null);

  const toItems = (list: File[], from: number, first: number): Item[] =>
    list.map((file, i) => {
      const preview = URL.createObjectURL(file);
      return { id: preview, file, preview, code: `${code}-${first + from + i}`, status: "waiting" };
    });

  const [items, setItems] = useState<Item[]>(() => toItems(files.slice(0, max), 0, nextNumber(code, products)));
  const [note, setNote] = useState<string | null>(() => (files.length > max ? tooManyNote(max, remaining) : null));
  const [running, setRunning] = useState(false);

  // The previews are freed when leaving this screen (not in an effect cleanup: the
  // photos are there from the first render, and development's remount would free them).
  const leave = (go: () => void) => {
    items.forEach((i) => URL.revokeObjectURL(i.preview));
    go();
  };

  // Names follow the order on screen, so removing a photo renumbers the rest.
  const renumber = (list: Item[]) => list.map((item, i) => ({ ...item, code: `${code}-${firstNumber + i}` }));

  const patch = (id: string, change: Partial<Item>) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...change } : i)));

  function addMore(list: FileList | null) {
    if (!list?.length) return;
    const problems: string[] = [];
    const accepted = Array.from(list).filter((f) => {
      const problem = checkImageFile(f);
      if (problem) problems.push(problem);
      return !problem;
    });
    const room = max - items.length;
    if (accepted.length > room) problems.push(tooManyNote(max, remaining));
    setNote(problems.length ? problems.join(" ") : null);
    if (room > 0) setItems((current) => renumber([...current, ...toItems(accepted.slice(0, room), current.length, firstNumber)]));
  }

  function remove(id: string) {
    hapticTick();
    URL.revokeObjectURL(id);
    setItems((list) => renumber(list.filter((i) => i.id !== id)));
    setNote(null);
  }

  async function addOne(item: Item) {
    patch(item.id, { status: "working", error: undefined });
    try {
      const file = await toWebP(item.file);
      const tooBig = checkImageSize(file);
      if (tooBig) throw new Error(tooBig);
      const [upload] = await requestImageUploads({ ...BULK_FOLDER, productName: item.code }, [file]);
      const url = await uploadToS3(upload, file);
      await onSave(quickProduct(item.code, url));
      patch(item.id, { status: "done" });
    } catch (err) {
      patch(item.id, { status: "error", error: err instanceof Error && err.message ? err.message : "Couldn't add it." });
    }
  }

  // Adds the waiting (or failed) products, a few at a time.
  async function addAll() {
    const queue = items.filter((i) => i.status === "waiting" || i.status === "error");
    if (!queue.length) return;
    hapticTick();
    setRunning(true);
    setNote(null);
    const next = () => queue.shift();
    await Promise.all(
      Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
        for (let item = next(); item; item = next()) await addOne(item);
      }),
    );
    setRunning(false);
  }

  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error").length;
  const started = running || done > 0 || failed > 0;
  const finished = !running && items.length > 0 && done === items.length;

  const close = () => {
    if (running) return;
    if (!started && items.length && !window.confirm("Discard these photos?")) return;
    leave(onClose);
  };

  return (
    <>
      <header className="shrink-0 border-b border-line bg-white pt-[env(safe-area-inset-top)] sm:pt-0">
        <div className="flex h-12 items-center gap-1 px-1.5 sm:h-14">
          {!started ? (
            <button
              type="button"
              onClick={() => leave(onBack)}
              onPointerDown={ripple}
              aria-label="Back to one product"
              className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-ink/[0.05]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </button>
          ) : (
            <span className="w-11" aria-hidden />
          )}
          <h2 id="product-form-title" className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold text-ink">
            {finished ? "Products added" : "Add many products"}
          </h2>
          <button
            type="button"
            onClick={close}
            onPointerDown={ripple}
            disabled={running}
            aria-label="Close"
            className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full text-slate transition-colors hover:bg-ink/[0.05] hover:text-ink disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      {finished ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto bg-white px-5 py-8 text-center sm:px-6">
          <span className="admin-pop-check grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
            <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden />
          </span>
          <div className="admin-fade-in">
            <p className="text-lg font-bold text-ink">
              {done} {done === 1 ? "product" : "products"} added
            </p>
            <p className="mx-auto mt-1 max-w-xs text-sm leading-relaxed text-slate">
              They&apos;re live on your catalog as {items[0].code}
              {items.length > 1 ? ` to ${items[items.length - 1].code}` : ""}. Add names, categories and prices from
              Products anytime.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto bg-white px-4 pb-6 pt-4 sm:px-6">
          <div className="mb-4">
            <p className="text-[1.125rem] font-bold leading-tight tracking-[-0.02em] text-ink">
              {items.length} {items.length === 1 ? "product" : "products"}, one photo each
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate">
              Each photo becomes its own product, named {code}-{firstNumber}, {code}-{firstNumber + 1}… Add details later.
            </p>
          </div>

          {note && (
            <p role="alert" className="admin-fade-in mb-3 flex items-start gap-2 rounded-md border border-amber-500/25 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-800">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {note}
            </p>
          )}

          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-2.5">
            {items.map((item) => (
              <li key={item.id} className="relative">
                <div
                  className={`relative aspect-square overflow-hidden rounded-md border bg-paper ${
                    item.status === "error" ? "border-red-300" : "border-line"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the photo */}
                  <img src={item.preview} alt="" className="h-full w-full object-cover" />
                  {item.status === "working" && (
                    <span className="absolute inset-0 grid place-items-center bg-white/60">
                      <Spinner className="h-6 w-6 text-primary" />
                    </span>
                  )}
                  {item.status === "done" && (
                    <span className="admin-pop-check absolute bottom-1.5 right-1.5 grid h-6 w-6 place-items-center rounded-full bg-emerald-500 text-white ring-2 ring-white">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
                    </span>
                  )}
                  {item.status === "error" && (
                    <span className="absolute inset-0 grid place-items-center bg-red-50/70 text-red-600">
                      <TriangleAlert className="h-6 w-6" aria-hidden />
                    </span>
                  )}
                  {!started && (
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Remove ${item.code}`}
                      className="absolute right-0 top-0 grid h-11 w-11 place-items-start justify-items-end p-1.5"
                    >
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-ink/60 text-white backdrop-blur-sm">
                        <X className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
                      </span>
                    </button>
                  )}
                </div>
                <p className="mt-1 truncate text-center text-[12px] font-semibold tabular-nums text-ink">{item.code}</p>
                {item.error && (
                  <p className="truncate text-center text-[11px] text-red-600" title={item.error}>
                    {item.error}
                  </p>
                )}
              </li>
            ))}

            {!started && items.length < max && (
              <li>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onPointerDown={ripple}
                  className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-md border border-dashed border-primary/45 bg-tint/40 text-primary transition-colors hover:bg-tint"
                >
                  <span className="flex flex-col items-center gap-1 text-[12px] font-semibold">
                    <ImagePlus className="h-6 w-6" strokeWidth={1.75} aria-hidden />
                    Add photos
                  </span>
                </button>
                <p className="mt-1 text-center text-[11px] text-slate">
                  {items.length} of {max}
                </p>
              </li>
            )}
          </ul>
          <input
            ref={inputRef}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            multiple
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              addMore(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      )}

      <footer className="shrink-0 border-t border-line bg-white/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-6 sm:pb-5">
        {finished ? (
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button type="button" onClick={() => leave(onClose)} onPointerDown={ripple} className={authButtonClass}>
              Go to products
            </button>
            {onAddMore && (
              <button type="button" onClick={() => leave(onAddMore)} onPointerDown={ripple} className={`${authSecondaryButtonClass} w-full`}>
                Add more
              </button>
            )}
          </div>
        ) : (
          <>
            {running && (
              <p className="mb-2 text-center text-[13px] text-slate" aria-live="polite">
                Keep this screen open until all are added.
              </p>
            )}
            {!running && failed > 0 && (
              <p className="mb-2 text-center text-[13px] text-red-600" role="alert">
                {failed} couldn&apos;t be added. Check your internet and try again.
              </p>
            )}
            <button
              type="button"
              onClick={addAll}
              onPointerDown={ripple}
              disabled={running || items.length === 0}
              className={authButtonClass}
            >
              {running ? (
                <>
                  <Spinner className="h-4 w-4" />
                  Adding {done} of {items.length}
                </>
              ) : failed > 0 ? (
                <>
                  <RotateCcw className="h-[18px] w-[18px]" aria-hidden />
                  Try again ({failed})
                </>
              ) : (
                `Add ${items.length} ${items.length === 1 ? "product" : "products"}`
              )}
            </button>
          </>
        )}
      </footer>
    </>
  );
}

function tooManyNote(max: number, remaining: number) {
  return remaining < MAX_BULK_PRODUCTS && max === remaining
    ? `Your plan has room for ${max} more ${max === 1 ? "product" : "products"}, so only the first ${max} photos are kept.`
    : `You can add up to ${MAX_BULK_PRODUCTS} products at a time. Only the first ${MAX_BULK_PRODUCTS} photos are kept.`;
}
