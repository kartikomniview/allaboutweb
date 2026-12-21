"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  CircleCheck,
  ClipboardPaste,
  GripVertical,
  ImagePlus,
  Images,
  IndianRupee,
  Info,
  LayoutGrid,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  TriangleAlert,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { AuthError } from "@/lib/adminAuth";
import {
  IMAGE_TYPES,
  checkImageFile,
  checkImageSize,
  discardUploads,
  discountPercent,
  MAX_SPECS,
  productToInput,
  requestImageUploads,
  updateProduct,
  uploadToS3,
  type ImageUpload,
  type Product,
  type ProductColor,
  type ProductInput,
  type ProductSpec,
} from "@/lib/adminProducts";
import {
  businessTypeLabel,
  categoryLabel,
  otherCategories,
  storeCategories,
  subcategoryLabel,
  subcategorySearchText,
  type PickerCategory,
} from "@/lib/taxonomy";
import { toWebP } from "@/lib/imageToWebp";
import { MAX_PRODUCT_COLORS, MULTICOLOUR, SIMPLE_COLORS, isLightColor, swatchBackground } from "@/lib/colors";
import {
  detectFromFile,
  detectFromUrl,
  isCategoryMismatch,
  type DetectContext,
  type DetectedProduct,
  type DetectHint,
} from "@/lib/productDetect";
import { useAdminUser, useLiveCatalogUrl } from "../AdminShell";
import { AuthProgress, authButtonClass, authSecondaryButtonClass, useTyping } from "../AuthLayout";
import { hapticTick, ripple } from "../ripple";
import { Button, Spinner } from "../ui";
import { limitState } from "../ProductLimit";
import BulkAddProducts, { MAX_BULK_PRODUCTS } from "./BulkAddProducts";
import ConfirmDialog from "./ConfirmDialog";
import CategoryCombobox, { type ComboOption } from "./CategoryCombobox";
import { useOverlay } from "./useOverlay";

// The edit form's fields. Phones: 40px controls with 16px text (smaller text makes
// iOS zoom in on focus). From sm up: compact, 36px with 13px text.
const fieldBase =
  "w-full rounded-md border border-line bg-white px-3 text-base text-ink transition placeholder:text-slate/55 hover:border-slate/35 focus:border-primary focus:outline-none focus-visible:outline-none! focus:ring-[3px] focus:ring-primary/15 sm:px-2.5 sm:text-xs";
const inputClass = `h-10 sm:h-9 ${fieldBase}`;
const textareaClass = `resize-y py-2 leading-relaxed ${fieldBase}`;

const labelClass = "mb-1 flex items-center gap-0.5 text-[11px] font-semibold text-ink sm:mb-1.5 sm:text-xs";

// Numbers are kept as strings while editing so fields can be empty mid-typing.
type FormState = Omit<ProductInput, "price" | "originalPrice" | "rating" | "reviewCount" | "keywords" | "specs"> & {
  keywords: string[];
  specs: ProductSpec[];
  price: string;
  originalPrice: string;
  rating: string;
  reviewCount: string;
};

// Images with the cover (mainImageUrl) moved to the front.
const coverFirst = (images: string[], cover: string) =>
  cover && images.includes(cover) ? [cover, ...images.filter((u) => u !== cover)] : images;

function toFormState(product: Product | null): FormState {
  if (!product) {
    return {
      productName: "",
      // Empty: the first photo's detection fills it (or the owner picks one).
      categoryName: "",
      subcategoryName: "",
      price: "",
      originalPrice: "",
      tags: [],
      keywords: [],
      rating: "0",
      reviewCount: "0",
      colors: [],
      material: "",
      dimensions: "",
      woodType: "",
      specs: [],
      stockStatus: "In Stock",
      description: "",
      highlights: [],
      isActive: true,
      mainImageUrl: "",
      plainImageUrl: "",
      images: [],
    };
  }
  return {
    productName: product.productName,
    categoryName: product.categoryName,
    subcategoryName: product.subcategoryName,
    // 0 means "no price" (price on request): show an empty field.
    price: product.price > 0 ? String(product.price) : "",
    originalPrice: product.originalPrice > 0 ? String(product.originalPrice) : "",
    tags: product.tags,
    keywords: product.keywords ?? [],
    rating: String(product.rating),
    reviewCount: String(product.reviewCount),
    colors: product.colors,
    material: product.material,
    dimensions: product.dimensions,
    woodType: "", // shown as a "Wood" spec (normalizeProduct)
    specs: product.specs,
    stockStatus: product.stockStatus,
    description: product.description,
    highlights: product.highlights,
    isActive: product.isActive,
    // The first image is the cover; older products may have it elsewhere in the list.
    mainImageUrl: product.mainImageUrl || product.images[0] || "",
    plainImageUrl: product.plainImageUrl,
    images: coverFirst(product.images, product.mainImageUrl),
  };
}

// Returns the API payload, or an error message for the first invalid field.
/**
 * An MRP that puts `offer` about `percent`% off, rounded to a shop-like figure (to the
 * nearest 100, 10 or 1), keeping the discount within 15–35%.
 */
function mrpForDiscount(offer: number, percent: number): number {
  const raw = offer / (1 - percent / 100);
  const inRange = (mrp: number) => {
    const off = ((mrp - offer) / mrp) * 100;
    return off >= 15 && off <= 35;
  };
  for (const step of [100, 10, 1]) {
    if (step * 5 > raw) continue; // rounding by 100 on a ₹300 MRP is too coarse
    const mrp = Math.round(raw / step) * step;
    if (mrp > offer && inRange(mrp)) return mrp;
  }
  return Math.round(raw);
}

function toInput(form: FormState): ProductInput | string {
  // Pricing is optional. With neither price the product shows "Price on
  // request" (stored as 0); with only an MRP, the MRP is the price.
  const offerText = form.price.trim();
  const mrpText = form.originalPrice.trim();
  const offer = Number(offerText || 0);
  const mrp = Number(mrpText || 0);
  const price = offerText ? offer : mrp;
  const originalPrice = mrpText ? mrp : price;
  const rating = Number(form.rating || 0);
  const reviewCount = Number(form.reviewCount || 0);

  if (!form.productName.trim()) return "Enter a product name.";
  if (form.images.length === 0) return "Add at least one product image.";
  if (!form.categoryName) return "Choose a category.";
  if (!form.subcategoryName.trim()) return "Choose a subcategory.";
  if (!Number.isFinite(offer) || offer < 0) return "Enter a valid offer price, or leave it empty.";
  if (!Number.isFinite(mrp) || mrp < 0) return "Enter a valid MRP, or leave it empty.";
  if (originalPrice < price) return "MRP cannot be lower than the price.";
  if (!Number.isFinite(rating) || rating < 0 || rating > 5) return "Rating must be between 0 and 5.";
  if (!Number.isInteger(reviewCount) || reviewCount < 0) return "Review count must be a whole number.";
  if (form.colors.some((c) => !c.name.trim())) return "Every colour needs a name.";
  if (form.specs.some((sp) => sp.value.trim() && !sp.label.trim())) return "Every spec needs a name, e.g. Material or Size.";

  return {
    productName: form.productName,
    categoryName: form.categoryName,
    subcategoryName: form.subcategoryName,
    price,
    originalPrice,
    tags: form.tags,
    keywords: form.keywords,
    rating,
    reviewCount,
    colors: form.colors.map((c) => ({ name: c.name.trim(), hex: c.hex })),
    material: form.material,
    dimensions: form.dimensions,
    woodType: "",
    specs: form.specs
      .map((sp) => ({ label: sp.label.trim(), value: sp.value.trim() }))
      .filter((sp) => sp.label && sp.value),
    stockStatus: form.stockStatus,
    description: form.description,
    highlights: form.highlights.map((h) => h.trim()).filter(Boolean),
    isActive: form.isActive,
    mainImageUrl: form.mainImageUrl,
    plainImageUrl: form.plainImageUrl,
    images: form.images,
  };
}

/* ---------- Layout pieces ---------- */

// The edit form's text levels: section title (13px on phones, 14px from sm; semibold, ink) > field value
// (ink) > field label (12px medium, softer ink) > help text (11px, slate).
const sectionTitleClass = "text-xs font-semibold sm:text-[13px] leading-5 tracking-[-0.01em] text-ink";
const fieldLabelClass = "mb-1 flex min-h-4 items-center gap-0.5 text-[11px] font-medium text-ink/75";

/** Help text on the right of a field's label row (a counter, a short tip). */
function LabelAside({ children }: { children: ReactNode }) {
  return <span className="ml-auto truncate pl-3 text-[10px] font-normal text-slate">{children}</span>;
}

// A card with a compact title row. Phones: full-width blocks divided by lines.
// From sm up: white cards on the grey page.
function Section({
  title,
  required = false,
  summary,
  action,
  collapsible = false,
  defaultOpen = true,
  children,
}: {
  title: string;
  required?: boolean;
  /** Shown on the right of a collapsed section's title. */
  summary?: ReactNode;
  /** Shown on the right of the title (non-collapsible sections only). */
  action?: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const titleText = (
    <>
      {title}
      {required && <span className="text-primary" aria-hidden>*</span>}
    </>
  );

  return (
    <section className="shrink-0 overflow-hidden border-b border-line bg-white sm:rounded-lg sm:border sm:shadow-[0_1px_2px_rgba(1,18,60,0.04)]">
      {collapsible ? (
        <h3>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            onPointerDown={ripple}
            aria-expanded={open}
            className="relative flex min-h-10 w-full items-center gap-3 overflow-hidden px-4 py-2 text-left transition-colors hover:bg-paper/60 focus-visible:outline-none! focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-primary/25"
          >
            <span className={sectionTitleClass}>{titleText}</span>
            <span className="ml-auto flex min-w-0 items-center gap-2.5">
              {!open && summary && <span className="truncate text-[10px] text-slate">{summary}</span>}
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate transition-transform ${open ? "rotate-180" : ""}`}
                aria-hidden
              />
            </span>
          </button>
        </h3>
      ) : (
        <div className="flex min-h-5 items-center gap-3 px-4 pt-2.5 sm:pt-3">
          <h3 className={sectionTitleClass}>{titleText}</h3>
          {action && <div className="ml-auto flex min-w-0 shrink-0 items-center gap-2">{action}</div>}
        </div>
      )}
      {open && (
        <div className={`flex flex-col gap-2.5 px-4 pb-3 sm:gap-3 sm:pb-3.5 ${collapsible ? "pt-0.5" : "pt-2.5"}`}>{children}</div>
      )}
    </section>
  );
}

function Field({
  label,
  required,
  aside,
  hint,
  className = "",
  children,
}: {
  label: string;
  required?: boolean;
  /** Shown on the right of the label row. */
  aside?: ReactNode;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className={fieldLabelClass}>
        {label}
        {required && <span className="text-primary" aria-hidden>*</span>}
        {aside && <LabelAside>{aside}</LabelAside>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[10px] leading-snug text-slate sm:mt-1.5 sm:text-[11px]">{hint}</span>}
    </label>
  );
}

function MoneyInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-slate sm:left-2.5 sm:text-xs">₹</span>
      <input
        type="number"
        inputMode="numeric"
        min={0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} pl-7 tabular-nums sm:pl-6`}
        enterKeyHint="next"
        placeholder={placeholder}
      />
    </div>
  );
}

function TagInput({
  tags,
  onChange,
  badge = true,
  maxItems,
  labelledBy,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  /** The first tag is the card badge (marked with a star). */
  badge?: boolean;
  maxItems?: number;
  labelledBy?: string;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const tag = draft.trim().replace(/,$/, "").trim();
    const full = maxItems !== undefined && tags.length >= maxItems;
    if (tag && !full && !tags.some((t) => t.toLowerCase() === tag.toLowerCase())) onChange([...tags, tag]);
    setDraft("");
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      commit();
    } else if (e.key === "Backspace" && !draft && tags.length) {
      onChange(tags.slice(0, -1));
    }
  }

  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-line bg-white px-1.5 py-1 transition hover:border-slate/35 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/15 sm:min-h-9 sm:gap-1 sm:py-[5px]">
      {tags.map((tag, i) => (
        <span
          key={tag}
          className={`inline-flex h-7 items-center gap-1 rounded-[5px] pl-2 pr-0.5 text-[11px] font-semibold ring-1 ring-inset sm:h-6 sm:pl-1.5 sm:text-[10px] ${
            badge && i === 0 ? "bg-tint text-[#c4501a] ring-primary/20" : "bg-ink/[0.04] text-ink ring-ink/10"
          }`}
        >
          {badge && i === 0 && <Star className="h-2.5 w-2.5 fill-current" aria-label="Badge" />}
          {tag}
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            className="grid h-6 w-6 place-items-center rounded hover:bg-ink/10 sm:h-4 sm:w-4"
            aria-label={`Remove ${tag}`}
          >
            <X className="h-3.5 w-3.5 sm:h-3 sm:w-3" aria-hidden />
          </button>
        </span>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
        aria-labelledby={labelledBy}
        enterKeyHint="done"
        placeholder={tags.length ? (badge ? "Add tag…" : "Add keyword…") : "Type and press Enter"}
        className="h-7 min-w-[7rem] flex-1 bg-transparent px-1.5 text-base text-ink placeholder:text-slate/55 focus:outline-none focus-visible:outline-none! sm:h-6 sm:px-1 sm:text-xs"
      />
    </div>
  );
}

const iconBtn =
  "grid h-10 w-10 shrink-0 place-items-center rounded-md text-slate transition-colors hover:bg-red-50 hover:text-red-600 sm:h-9 sm:w-9";

function AddRowButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={ripple}
      className="relative inline-flex h-10 items-center gap-1.5 self-start overflow-hidden rounded-md border border-dashed border-line px-3 text-[11px] font-semibold text-slate transition-colors hover:border-primary/50 hover:text-primary sm:h-8 sm:px-2.5"
    >
      <Plus className="h-3.5 w-3.5" aria-hidden />
      {children}
    </button>
  );
}

/* ---------- Images (uploaded to S3 through signed forms from the Lambda) ---------- */

const MAX_PRODUCT_IMAGES = 20;

type ImageFields = Pick<ProductInput, "images" | "mainImageUrl" | "plainImageUrl">;
type ImageSaveState = "idle" | "saving" | "saved" | "error";

const pickImages = (f: ImageFields): ImageFields => ({
  images: f.images,
  mainImageUrl: f.mainImageUrl,
  plainImageUrl: f.plainImageUrl,
});

// Removes matching items in place (the array is shared with an effect
// cleanup, so it must not be replaced). Returns whether anything matched.
function removeWhere<T>(list: T[], match: (item: T) => boolean): boolean {
  let removed = false;
  for (let i = list.length - 1; i >= 0; i--) {
    if (match(list[i])) {
      list.splice(i, 1);
      removed = true;
    }
  }
  return removed;
}

/** `label` names what the latest save was for; `seq` replays the pop-in on every save. */
type ImageSaveStatus = { state: ImageSaveState; label: string; seq: number };

function AutoSaveStatus({ status: { state, label, seq } }: { status: ImageSaveStatus }) {
  if (state === "saving") {
    return (
      <span role="status" className="inline-flex items-center gap-1 text-slate">
        <Spinner className="h-3 w-3" /> Saving…
      </span>
    );
  }
  if (state === "saved") {
    return (
      <span key={seq} role="status" className="admin-pop-in inline-flex items-center gap-1 font-medium text-emerald-700">
        <CircleCheck className="h-3 w-3" aria-hidden /> {label}
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="font-medium text-red-700">
        Couldn&apos;t save images. Click &ldquo;Save changes&rdquo; to retry.
      </span>
    );
  }
  return <span className="text-slate">Image changes are saved automatically.</span>;
}

// `detecting`: waiting for the product details to be detected from the photo.
// `converting`: true until the file has been resized and converted to WebP.
type PendingUpload = {
  id: string;
  file: File;
  preview: string;
  progress: number;
  error?: string;
  detecting?: boolean;
  converting?: boolean;
};

// A photo waiting for the name, category and subcategory (its S3 folder) before it
// can upload: detection failed or left one out. Not shown as an error.
const NEEDS_DETAILS = "Add the name, category and subcategory, then tap Upload.";

type ImageFolder = Pick<ProductInput, "productName" | "categoryName" | "subcategoryName">;

// Images are stored in S3 folders named after these, so all three are needed to upload.
const isCompleteFolder = (f: ImageFolder) =>
  Boolean(f.productName.trim() && f.categoryName.trim() && f.subcategoryName.trim());

function ImageManager({
  images,
  folder,
  onUploaded,
  onRemove,
  onReorder,
  onBusyChange,
  onDetect,
  onDetectReset,
  autoSave,
  hero = false,
  onManyPicked,
}: {
  /** Step-by-step flow: several photos picked at once can be several products. Asked in a popup;
   *  "Different products" hands them over (BulkAddProducts). */
  onManyPicked?: (files: File[]) => void;
  /** "Upload again" in the detection popup removed the photo: back to the start. */
  onDetectReset?: () => void;
  /** Step-by-step flow: a large empty state with "Take photo" (camera) and "Gallery". */
  hero?: boolean;
  images: string[];
  folder: ImageFolder;
  onUploaded: (url: string) => void;
  onRemove: (url: string) => void;
  /** The images in their new order. The first one is the cover. */
  onReorder: (images: string[]) => void;
  onBusyChange: (busy: boolean) => void;
  /** Detects the details from a photo and fills the empty fields. Resolves with the
   *  folder fields after filling (maybe still incomplete); rejects if detection failed. */
  onDetect: (file: File) => Promise<ImageFolder>;
  /** Auto-save state for an existing product; null for a new one. */
  autoSave: ImageSaveStatus | null;
}) {
  const [pending, setPending] = useState<PendingUpload[]>([]);
  // Brief confirmation shown on the tile whose Main/Plain button was just clicked.
  const [flash, setFlash] = useState<{ url: string; text: string; id: number } | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(flashTimer.current), []);
  const flashTile = (url: string, text: string) => {
    clearTimeout(flashTimer.current);
    setFlash((f) => ({ url, text, id: (f?.id ?? 0) + 1 }));
    flashTimer.current = setTimeout(() => setFlash(null), 1800);
  };
  const [rejected, setRejected] = useState<string[]>([]);
  // Several photos picked for a new product: one product, or several? (the popup)
  const [askMany, setAskMany] = useState<File[] | null>(null);
  // Reordering photos by dragging the handle (pointer events: touch, mouse and pen).
  // The dragged photo follows the pointer exactly (a transform set straight on the
  // element, no re-render per move); the others glide to their new places (FLIP);
  // the scroll area scrolls when the pointer nears its top or bottom edge.
  const [dragging, setDraggingUrl] = useState<string | null>(null);
  const [liveOrder, setLiveOrder] = useState<string[] | null>(null);
  const shownImages = liveOrder ?? images;
  const gridRef = useRef<HTMLDivElement>(null);
  const tileEls = useRef(new Map<string, HTMLDivElement>());
  const slotPos = useRef(new Map<string, { x: number; y: number }>());
  const drag = useRef<{ url: string; grabX: number; grabY: number; x: number; y: number } | null>(null);
  const scrollFrame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(scrollFrame.current), []);

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Keep the dragged photo under the pointer, wherever its slot is now.
  const placeDragged = () => {
    const d = drag.current;
    const grid = gridRef.current;
    const el = d && tileEls.current.get(d.url);
    if (!d || !grid || !el) return;
    const g = grid.getBoundingClientRect();
    const x = d.x - d.grabX - (g.left + el.offsetLeft);
    const y = d.y - d.grabY - (g.top + el.offsetTop);
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.04)`;
  };

  // After the order changes: slide the other photos from their old slot to the new one.
  useLayoutEffect(() => {
    const animate = !reduceMotion();
    for (const [url, el] of tileEls.current) {
      const now = { x: el.offsetLeft, y: el.offsetTop };
      const before = slotPos.current.get(url);
      slotPos.current.set(url, now);
      if (!animate || !before || url === drag.current?.url) continue;
      const dx = before.x - now.x;
      const dy = before.y - now.y;
      if (dx || dy) {
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], {
          duration: 220,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        });
      }
    }
    placeDragged();
  }, [shownImages]);

  const commitOrder = (next: string[]) => {
    if (next.join("\n") === images.join("\n")) return;
    onReorder(next);
    if (next[0] !== images[0]) flashTile(next[0], "Now the cover");
  };

  // Scrolls the drawer while the pointer is near its top or bottom edge.
  const scrollLoop = () => {
    const d = drag.current;
    if (!d) return;
    const scroller = gridRef.current?.closest(".overflow-y-auto") as HTMLElement | null;
    if (scroller) {
      const r = scroller.getBoundingClientRect();
      const edge = 72;
      const dy =
        d.y < r.top + edge ? -Math.ceil((r.top + edge - d.y) / 6) : d.y > r.bottom - edge ? Math.ceil((d.y - (r.bottom - edge)) / 6) : 0;
      if (dy) {
        scroller.scrollTop += dy;
        placeDragged();
      }
    }
    scrollFrame.current = requestAnimationFrame(scrollLoop);
  };

  function startDrag(e: ReactPointerEvent<HTMLButtonElement>, url: string) {
    if (e.button !== 0) return;
    const el = tileEls.current.get(url);
    if (!el) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    drag.current = { url, grabX: e.clientX - r.left, grabY: e.clientY - r.top, x: e.clientX, y: e.clientY };
    setDraggingUrl(url);
    setLiveOrder(images);
    placeDragged();
    cancelAnimationFrame(scrollFrame.current);
    scrollFrame.current = requestAnimationFrame(scrollLoop);
  }

  function moveDrag(e: ReactPointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    const grid = gridRef.current;
    if (!d || !grid || !liveOrder) return;
    d.x = e.clientX;
    d.y = e.clientY;
    placeDragged();
    // Over another photo's slot (slot positions, not the moving elements)?
    const g = grid.getBoundingClientRect();
    for (const [url, el] of tileEls.current) {
      if (url === d.url) continue;
      const left = g.left + el.offsetLeft;
      const top = g.top + el.offsetTop;
      if (d.x >= left && d.x <= left + el.offsetWidth && d.y >= top && d.y <= top + el.offsetHeight) {
        const next = liveOrder.filter((u) => u !== d.url);
        next.splice(liveOrder.indexOf(url), 0, d.url);
        setLiveOrder(next);
        break;
      }
    }
  }

  function endDrag() {
    const d = drag.current;
    if (!d) return;
    cancelAnimationFrame(scrollFrame.current);
    drag.current = null;
    // Settle the dropped photo into its slot.
    const el = tileEls.current.get(d.url);
    if (el) {
      const from = el.style.transform;
      el.style.transform = "";
      if (from && !reduceMotion()) {
        el.animate([{ transform: from }, { transform: "translate3d(0, 0, 0) scale(1)" }], {
          duration: 180,
          easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        });
      }
    }
    if (liveOrder) commitOrder(liveOrder);
    setDraggingUrl(null);
    setLiveOrder(null);
  }

  // Keyboard: arrow keys on the handle move the photo one place.
  function keyMove(e: KeyboardEvent<HTMLButtonElement>, url: string) {
    const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0;
    if (!step) return;
    e.preventDefault();
    const from = images.indexOf(url);
    const to = Math.min(Math.max(from + step, 0), images.length - 1);
    if (to === from) return;
    const next = images.filter((u) => u !== url);
    next.splice(to, 0, url);
    commitOrder(next);
  }
  const [fileOver, setDragging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  // Phones have no Ctrl+V: a Paste button reads a copied photo from the clipboard. Where
  // the browser won't allow that, a box appears to long-press and choose Paste instead
  // (the paste listener below picks the photo up from there).
  const [pasteNote, setPasteNote] = useState<string | null>(null);
  const [pasteBox, setPasteBox] = useState(false);
  async function pasteFromClipboard() {
    setPasteNote(null);
    if (!navigator.clipboard?.read) {
      setPasteBox(true);
      return;
    }
    try {
      const files: File[] = [];
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (!type) continue;
        const blob = await item.getType(type);
        files.push(new File([blob], `pasted-photo-${files.length + 1}.${type.split("/")[1] || "png"}`, { type }));
      }
      if (files.length) addFiles(files);
      else setPasteNote("No photo copied. Copy a photo first, then tap Paste.");
    } catch {
      // Blocked or not allowed: paste by hand.
      setPasteBox(true);
    }
  }
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const previewsRef = useRef(new Set<string>());

  const canUpload = isCompleteFolder(folder);
  // While a detection runs, photos added meanwhile wait for the same result.
  const detection = useRef<Promise<ImageFolder> | null>(null);
  // Detection failed: the popup with Retry and Upload again, for these waiting photos.
  const [detectFailure, setDetectFailure] = useState<{ ids: string[]; message: string } | null>(null);
  const busy = pending.some((p) => !p.error);
  const slotsLeft = MAX_PRODUCT_IMAGES - images.length - pending.length;

  useEffect(() => onBusyChange(busy), [busy, onBusyChange]);
  // Free the local previews when the drawer closes.
  useEffect(() => {
    const previews = previewsRef.current;
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const patch = (id: string, change: Partial<PendingUpload>) =>
    setPending((list) => list.map((p) => (p.id === id ? { ...p, ...change } : p)));

  const dropPending = (id: string) => {
    URL.revokeObjectURL(id);
    previewsRef.current.delete(id);
    setPending((list) => list.filter((p) => p.id !== id));
  };

  async function upload(batch: PendingUpload[], target: ImageFolder) {
    // Resize and convert to WebP first (once: a retry reuses the converted file).
    const optimized = await Promise.all(
      batch.map(async (item) => {
        if (!item.converting) return item;
        const file = await toWebP(item.file);
        patch(item.id, { file, converting: false });
        return { ...item, file, converting: false };
      }),
    );
    const items = optimized.filter((item) => {
      const error = checkImageSize(item.file);
      if (error) patch(item.id, { error });
      return !error;
    });
    if (!items.length) return;

    let targets: ImageUpload[];
    try {
      targets = await requestImageUploads(target, items.map((i) => i.file));
    } catch (err) {
      const error = err instanceof Error ? err.message : "Could not start the upload.";
      items.forEach((i) => patch(i.id, { error }));
      return;
    }
    await Promise.all(
      items.map(async (item, n) => {
        try {
          const url = await uploadToS3(targets[n], item.file, (progress) => patch(item.id, { progress }));
          onUploaded(url);
          dropPending(item.id);
        } catch (err) {
          patch(item.id, { error: err instanceof Error ? err.message : "Upload failed." });
        }
      }),
    );
  }

  // `asked`: the owner already said these photos are of one product.
  function addFiles(list: FileList | File[] | null, asked = false) {
    if (!list?.length) return;
    setPasteBox(false);
    setPasteNote(null);
    const errors: string[] = [];
    const accepted = Array.from(list).filter((file) => {
      const problem = checkImageFile(file);
      if (problem) errors.push(problem);
      return !problem;
    });
    if (!asked && onManyPicked && accepted.length > 1 && images.length === 0 && pending.length === 0) {
      setRejected(errors);
      setAskMany(accepted);
      return;
    }
    if (accepted.length > slotsLeft) errors.push(`Only ${MAX_PRODUCT_IMAGES} images per product.`);
    setRejected(errors);

    const items = accepted.slice(0, Math.max(slotsLeft, 0)).map((file) => {
      const preview = URL.createObjectURL(file);
      previewsRef.current.add(preview);
      return { id: preview, file, preview, progress: 0, detecting: !canUpload, converting: true };
    });
    if (!items.length) return;
    setPending((current) => [...current, ...items]);
    if (canUpload) return uploadAll(items, folder);
    detectThenUpload(items);
  }

  // No name/category/subcategory yet: detect them from the first photo, then upload
  // into the folder they name. If detection fails, the photos wait and a popup offers
  // Retry and Upload again.
  function detectThenUpload(items: PendingUpload[]) {
    detection.current ??= onDetect(items[0].file).finally(() => (detection.current = null));
    detection.current.then(
      (detected) => {
        if (!isCompleteFolder(detected)) {
          items.forEach((i) => patch(i.id, { detecting: false, error: NEEDS_DETAILS }));
          return;
        }
        items.forEach((i) => patch(i.id, { detecting: false }));
        uploadAll(
          items.map((i) => ({ ...i, detecting: false })),
          detected,
        );
      },
      (err) => {
        items.forEach((i) => patch(i.id, { detecting: false, error: NEEDS_DETAILS }));
        // Photos added while it ran join the same popup.
        const ids = items.map((i) => i.id);
        setDetectFailure((f) => ({ ids: [...(f?.ids ?? []), ...ids], message: detectError(err) }));
      },
    );
  }

  // Popup: Retry reads the same photo again.
  function retryDetection() {
    const ids = detectFailure?.ids ?? [];
    setDetectFailure(null);
    const items = pending.filter((p) => ids.includes(p.id)).map((p) => ({ ...p, error: undefined, detecting: true }));
    if (!items.length) return;
    items.forEach((i) => patch(i.id, { error: undefined, detecting: true }));
    detectThenUpload(items);
  }

  // Popup: Upload again removes the photo and opens the picker for another one.
  function uploadAgain() {
    detectFailure?.ids.forEach(dropPending);
    setDetectFailure(null);
    onDetectReset?.();
    inputRef.current?.click();
  }

  // The Lambda signs at most 10 uploads per request.
  function uploadAll(items: PendingUpload[], target: ImageFolder) {
    for (let i = 0; i < items.length; i += 10) upload(items.slice(i, i + 10), target);
  }

  const retry = (item: PendingUpload) => {
    if (!canUpload) return patch(item.id, { error: NEEDS_DETAILS });
    patch(item.id, { error: undefined, progress: 0 });
    upload([{ ...item, error: undefined, progress: 0 }], folder);
  };

  // Paste (Ctrl/Cmd+V) anywhere in the drawer adds copied images, e.g. a
  // screenshot or an image copied from a website. Ordinary text pastes into
  // inputs are left alone.
  const addFilesRef = useRef(addFiles);
  useEffect(() => {
    addFilesRef.current = addFiles;
  });
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (!files.length) return;
      const inTextField = (e.target as HTMLElement | null)?.closest("input, textarea, [contenteditable='true']");
      if (inTextField && e.clipboardData?.getData("text/plain")) return;
      e.preventDefault();
      addFilesRef.current(files);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const dropProps = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setDragging(false);
      addFiles(e.dataTransfer.files);
    },
  };

  const picker = (
    <input
      ref={inputRef}
      type="file"
      accept={IMAGE_TYPES.join(",")}
      multiple
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => {
        addFiles(e.target.files);
        e.target.value = "";
      }}
    />
  );

  // Opens the camera on phones (falls back to the file picker elsewhere).
  const camera = (
    <input
      ref={cameraRef}
      type="file"
      accept="image/*"
      capture="environment"
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => {
        addFiles(e.target.files);
        e.target.value = "";
      }}
    />
  );

  const empty = images.length === 0 && pending.length === 0;
  const tile = "flex flex-col overflow-hidden rounded-md border bg-white transition-shadow";
  const tileFooter = "grid grid-cols-2 gap-1.5 border-t border-line bg-paper/70 p-1.5";
  const footerBtn =
    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[7px] text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25";
  const footerBtnIdle = "bg-white text-slate ring-1 ring-inset ring-line hover:text-ink hover:ring-[#cfd4df]";

  return (
    <>
      {/* Once, outside the layouts below: "Upload again" in the detection popup opens the
          picker as it removes the photo, which switches layouts. An input that unmounted
          while its picker was open would drop the chosen file. */}
      {picker}
      {camera}
      {empty && hero ? (
        <div
          {...dropProps}
          className={`flex flex-col items-center gap-3 rounded-md border border-dashed px-4 py-6 text-center sm:gap-4 sm:px-5 sm:py-9 transition-colors ${
            fileOver ? "border-primary bg-tint/60" : "border-[#cfd4df] bg-paper/40"
          }`}
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-tint text-primary sm:h-14 sm:w-14">
            <ImagePlus className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
          </span>
          <div>
            <p className="text-[13px] font-semibold text-ink sm:text-sm">Add product photos</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate sm:mt-1 sm:text-xs">The first photo is used to fill in the details.</p>
          </div>
          {/* Touch devices: the gallery, the camera and a copied photo, as three equal tiles. */}
          <div className="grid w-full max-w-sm grid-cols-3 gap-2 sm:gap-3 [@media(pointer:fine)]:hidden">
            {[
              { label: "From gallery", icon: Images, input: inputRef },
              { label: "Take a photo", icon: Camera, input: cameraRef },
              { label: "Paste", icon: ClipboardPaste, input: null },
            ].map(({ label, icon: Icon, input }) => (
              <button
                key={label}
                type="button"
                onClick={() => (input ? input.current?.click() : pasteFromClipboard())}
                onPointerDown={ripple}
                className="relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-md border border-slate/40 bg-white px-3 py-3.5 text-xs font-semibold sm:gap-2.5 sm:py-5 sm:text-[13px] text-ink shadow-[0_1px_2px_rgba(1,18,60,0.06),0_6px_16px_-6px_rgba(1,18,60,0.18)] transition-[background-color,border-color,box-shadow,transform] duration-150 hover:border-slate/60 hover:bg-paper active:scale-[0.97] active:shadow-[0_1px_2px_rgba(1,18,60,0.06)] focus-visible:outline-none! focus-visible:ring-[3px] focus-visible:ring-primary/15"
              >
                <Icon className="h-7 w-7 text-primary sm:h-8 sm:w-8" strokeWidth={1.75} aria-hidden />
                {label}
              </button>
            ))}
          </div>
          {/* With a mouse, one button: a camera option would just open the same file picker. */}
          <div className="hidden w-full max-w-xs [@media(pointer:fine)]:block">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onPointerDown={ripple}
              className={`${authButtonClass} whitespace-nowrap`}
            >
              <Images className="h-[18px] w-[18px] shrink-0" aria-hidden />
              Upload photos
            </button>
          </div>
          <p className="hidden text-[10px] text-slate sm:block">or drag and drop, or paste with Ctrl+V</p>
        </div>
      ) : empty ? (
        <div
          {...dropProps}
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed px-4 py-5 text-center sm:py-7 transition-colors ${
            fileOver
              ? "cursor-pointer border-primary bg-tint/60"
              : "cursor-pointer border-[#cfd4df] bg-paper/50 hover:border-primary/50 hover:bg-tint/30"
          }`}
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-primary shadow-[0_1px_2px_rgba(1,18,60,0.08)] ring-1 ring-line">
            <ImagePlus className="h-4 w-4" aria-hidden />
          </span>
          <p className="text-xs text-ink">
            <span className="font-semibold text-primary">Upload images</span>, drag and drop, or paste with{" "}
            <kbd className="rounded border border-line bg-white px-1 py-px font-sans text-[10px] font-semibold">Ctrl</kbd>
            +
            <kbd className="rounded border border-line bg-white px-1 py-px font-sans text-[10px] font-semibold">V</kbd>
          </p>
          <p className="max-w-xs text-[10px] leading-snug text-slate">
            {canUpload
              ? "JPG, PNG, WebP or AVIF · converted to WebP and resized automatically"
              : "The name, category and details are filled in automatically from the first photo."}
          </p>
        </div>
      ) : (
        // Phones: 4 columns. From sm, Add product gets 3 big columns; the edit form 5 smaller ones.
        <div
          ref={gridRef}
          className={`relative grid ${hero ? "grid-cols-4 gap-1.5 sm:grid-cols-3 sm:gap-2.5" : "grid-cols-4 gap-1.5 sm:grid-cols-5"} ${dragging ? "select-none" : ""}`}
          {...dropProps}
        >
          {shownImages.map((url, n) => {
            const isCover = n === 0;
            const isDragged = url === dragging;
            return (
              <div
                key={url}
                ref={(el) => {
                  if (el) tileEls.current.set(url, el);
                  else tileEls.current.delete(url);
                }}
                className={`group ${tile} ${isCover ? "col-span-2 row-span-2" : ""} ${
                  isDragged
                    ? "relative z-20 border-primary shadow-[0_16px_32px_-12px_rgba(1,18,60,0.4)] ring-[3px] ring-primary/20"
                    : isCover
                      ? "border-primary ring-[3px] ring-primary/15"
                      : "border-line hover:shadow-[0_2px_8px_rgba(1,18,60,0.08)]"
                } transition-shadow will-change-transform`}
              >
                <div className="relative aspect-square bg-paper">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img
                    src={url}
                    alt={`Product image ${n + 1}`}
                    className={`h-full w-full object-cover ${isDragged ? "opacity-90" : ""}`}
                    loading="lazy"
                    draggable={false}
                  />
                  {isCover && (
                    <span className="pointer-events-none absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] sm:bottom-2 sm:left-2 sm:px-2.5 sm:py-1 font-semibold text-ink shadow-sm">
                      <Star className="h-3 w-3 fill-primary text-primary" aria-hidden />
                      Cover
                    </span>
                  )}
                  {flash?.url === url && (
                    <div className="pointer-events-none absolute inset-x-2 top-12 flex justify-center">
                      <span
                        key={flash.id}
                        className="admin-pop-in inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-semibold text-white shadow-md"
                      >
                        <CircleCheck className="h-3.5 w-3.5" aria-hidden />
                        {flash.text}
                      </span>
                    </div>
                  )}
                  {/* Drag handle: top-left, always visible */}
                  {shownImages.length > 1 && (
                    <button
                      type="button"
                      onPointerDown={(e) => startDrag(e, url)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={endDrag}
                      onKeyDown={(e) => keyMove(e, url)}
                      aria-label={`Move image ${n + 1}. Use the arrow keys; the first image is the cover.`}
                      title="Drag to reorder"
                      className={`absolute left-1.5 top-1.5 grid h-8 w-8 touch-none place-items-center sm:left-2 sm:top-2 sm:h-9 sm:w-9 rounded-md bg-white/95 text-ink shadow-[0_1px_4px_rgba(1,18,60,0.25)] ring-1 ring-ink/5 transition-colors hover:bg-white ${
                        isDragged ? "cursor-grabbing text-primary" : "cursor-grab"
                      }`}
                    >
                      <GripVertical className="h-[18px] w-[18px]" aria-hidden />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      // A saved product needs an image, and image changes save right away.
                      autoSave && images.length === 1 ? flashTile(url, "Add another image first") : setConfirmRemove(url)
                    }
                    className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full sm:right-2 sm:top-2 sm:h-8 sm:w-8 bg-white/95 text-ink shadow-sm ring-1 ring-ink/5 transition hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                    aria-label={`Remove image ${n + 1}`}
                    title="Remove"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            );
          })}

          {pending.map((item) => {
            // Waiting for the details (not a failure): no red, and one Upload button for
            // once they're filled in. A failed detection is handled by the popup.
            const waiting = item.error === NEEDS_DETAILS;
            if (waiting) {
              return (
                <div key={item.id} className={`${tile} border-line`}>
                  <div className="relative aspect-square bg-paper">
                    {/* eslint-disable-next-line @next/next/no-img-element -- local preview while waiting */}
                    <img src={item.preview} alt="" className="h-full w-full object-cover opacity-40" />
                    <div className="absolute inset-0 grid place-items-center bg-white/60 p-3 text-center">
                      <p className="line-clamp-3 text-[10px] font-medium leading-snug text-slate">
                        {canUpload ? "Details added. Tap Upload." : "Add the product details to upload this photo."}
                      </p>
                    </div>
                  </div>
                  <div className={tileFooter}>
                    <button
                      type="button"
                      onClick={() => retry(item)}
                      disabled={!canUpload}
                      title={canUpload ? "Upload this photo" : NEEDS_DETAILS}
                      className={`${footerBtn} ${canUpload ? "bg-button text-white hover:bg-button-hover" : footerBtnIdle} disabled:opacity-50`}
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => dropPending(item.id)}
                      className={`${footerBtn} ${footerBtnIdle} hover:text-red-600`}
                      aria-label="Remove photo"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                      Remove
                    </button>
                  </div>
                </div>
              );
            }
            return (
            <div key={item.id} className={`${tile} ${item.error ? "border-red-200" : "border-line"}`}>
              <div className="relative aspect-square bg-paper">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview while uploading */}
                <img src={item.preview} alt="" className={`h-full w-full object-cover ${item.error ? "opacity-30" : "opacity-60"}`} />
                {item.error ? (
                  <div className="absolute inset-0 grid place-items-center bg-white/70 p-3 text-center">
                    <p className="line-clamp-3 text-[10px] font-medium leading-snug text-red-700" title={item.error}>
                      {item.error}
                    </p>
                  </div>
                ) : (
                  <div className="absolute inset-0 grid place-items-center">
                    <Spinner className="h-5 w-5 text-primary" />
                  </div>
                )}
              </div>
              {item.error ? (
                <div className={tileFooter}>
                  <button type="button" onClick={() => retry(item)} className={`${footerBtn} ${footerBtnIdle}`}>
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => dropPending(item.id)}
                    className={`${footerBtn} ${footerBtnIdle} hover:text-red-600`}
                    aria-label="Dismiss failed upload"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                    Dismiss
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 border-t border-line bg-paper/70 p-1.5">
                  {item.detecting || item.converting ? (
                    <p className="flex h-8 flex-1 items-center px-1.5 text-[10px] font-semibold text-slate">
                      {item.detecting ? "Detecting product…" : "Optimizing…"}
                    </p>
                  ) : (
                    <div className="flex h-8 flex-1 items-center gap-2 px-1.5">
                      <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
                        role="progressbar"
                        aria-label="Upload progress"
                        aria-valuenow={Math.round(item.progress * 100)}
                      >
                        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.max(item.progress, 0.04) * 100}%` }} />
                      </div>
                      <span className="w-8 text-right text-[10px] font-semibold tabular-nums text-slate">
                        {Math.round(item.progress * 100)}%
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })}

          {slotsLeft > 0 && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              title="Add more photos (or drop / paste them here)"
              className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed text-center transition-colors ${
                fileOver ? "border-primary bg-tint/60 text-primary" : "border-line bg-white text-slate/80 hover:border-slate/40 hover:text-ink"
              }`}
            >
              <Plus className="h-5 w-5" aria-hidden />
              <span className="text-[10px] font-medium">Add more</span>
            </button>
          )}
          {slotsLeft > 0 && (
            <button
              type="button"
              onClick={pasteFromClipboard}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line bg-white text-center text-slate/80 transition-colors hover:border-slate/40 hover:text-ink [@media(pointer:fine)]:hidden"
            >
              <ClipboardPaste className="h-5 w-5" aria-hidden />
              <span className="text-[10px] font-medium">Paste</span>
            </button>
          )}
        </div>
      )}

      {pasteNote && (
        <p role="status" className="admin-fade-in flex items-start gap-1.5 rounded-[7px] bg-paper px-2.5 py-2 text-[11px] leading-snug text-slate ring-1 ring-inset ring-line">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {pasteNote}
        </p>
      )}
      {pasteBox && (
        <div className="admin-fade-in">
          <p className="mb-1.5 text-[11px] font-semibold text-ink">Long-press the box below, then tap Paste</p>
          <div
            contentEditable
            suppressContentEditableWarning
            inputMode="none"
            role="textbox"
            aria-label="Paste a copied photo here"
            onInput={(e) => (e.currentTarget.textContent = "")}
            className="grid h-20 place-items-center rounded-md border-2 border-dashed border-primary/45 bg-tint/40 text-[11px] text-primary caret-transparent focus:outline-none"
          />
          <button type="button" onClick={() => setPasteBox(false)} className="mt-1 h-9 text-[11px] font-semibold text-slate hover:text-ink">
            Cancel
          </button>
        </div>
      )}

      {rejected.length > 0 && (
        <div className="flex items-start gap-1.5 rounded-[7px] bg-red-50 px-2.5 py-2 text-[10px] leading-snug text-red-700 ring-1 ring-inset ring-red-600/15">
          <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          <div className="flex-1">
            {rejected.map((r) => (
              <p key={r}>{r}</p>
            ))}
          </div>
          <button type="button" onClick={() => setRejected([])} aria-label="Dismiss" className="shrink-0 hover:text-red-900">
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] leading-snug">
        {!empty && (
          <p className="text-slate">
            Drag <GripVertical className="inline h-3.5 w-3.5 align-[-2px] text-ink" aria-hidden /> to reorder. The{" "}
            <span className="font-semibold text-ink">first photo</span> is the cover on product cards.
          </p>
        )}
        {autoSave ? (
          <AutoSaveStatus status={autoSave} />
        ) : (
          !empty && <span className="text-slate">Images are saved when you create the product.</span>
        )}
      </div>

      {askMany &&
        createPortal(
          <OneOrManyDialog
            count={askMany.length}
            preview={askMany}
            onOne={() => {
              const files = askMany;
              setAskMany(null);
              addFiles(files, true);
            }}
            onMany={() => {
              const files = askMany;
              setAskMany(null);
              onManyPicked?.(files);
            }}
            onClose={() => setAskMany(null)}
          />,
          document.body,
        )}

      {detectFailure &&
        createPortal(
          <DetectFailedDialog
            preview={pending.find((p) => detectFailure.ids.includes(p.id))?.preview}
            message={detectFailure.message}
            onRetry={retryDetection}
            onUploadAgain={uploadAgain}
            onClose={() => setDetectFailure(null)}
          />,
          document.body,
        )}

      {/* Portaled: the drawer's slide-in transform would otherwise contain the fixed overlay. */}
      {confirmRemove &&
        createPortal(
          <ConfirmDialog
            title="Remove image?"
            confirmLabel="Remove image"
            busy={false}
            onConfirm={() => {
              onRemove(confirmRemove);
              setConfirmRemove(null);
            }}
            onCancel={() => setConfirmRemove(null)}
          >
            <span className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              <img src={confirmRemove} alt="" className="h-16 w-16 shrink-0 rounded-[8px] bg-paper object-contain ring-1 ring-line" />
              <span>
                The image is deleted permanently and can&apos;t be restored.
                {confirmRemove === images[0] && images.length > 1 && " It's the cover, so the next image becomes the cover."}
              </span>
            </span>
          </ConfirmDialog>,
          document.body,
        )}
    </>
  );
}

// AI couldn't read the first photo: Retry reads it again, Upload again swaps it for
// another one. "Fill in the details myself" (or Escape) closes it, and the photo
// waits on its tile until the name, category and subcategory are filled in.
// A bottom sheet on phones.
// Several photos picked for a new product: are they all one product (photos from
// different sides), or different products (each photo its own product)?
function OneOrManyDialog({
  count,
  preview,
  onOne,
  onMany,
  onClose,
}: {
  count: number;
  /** The picked photos; the first few are shown. */
  preview: File[];
  onOne: () => void;
  onMany: () => void;
  onClose: () => void;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onClose);
  const [thumbs, setThumbs] = useState<string[]>([]);
  useEffect(() => {
    const urls = preview.slice(0, 4).map((f) => URL.createObjectURL(f));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- object URLs must be made and freed together
    setThumbs(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [preview]);

  // "Different products" is the usual reason to pick several photos at once.
  const [choice, setChoice] = useState<"one" | "many">("many");

  // A white card with a radio button: the selected one gets a primary border.
  const option = (value: "one" | "many", Icon: typeof Images, title: string, text: string) => {
    const selected = choice === value;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={() => {
          hapticTick();
          setChoice(value);
        }}
        onPointerDown={ripple}
        className={`relative flex w-full items-center gap-3 overflow-hidden rounded-md border bg-white p-3.5 text-left transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.98] ${
          selected ? "border-primary ring-1 ring-inset ring-primary" : "border-line hover:border-slate/35"
        }`}
      >
        <span
          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors ${
            selected ? "border-primary" : "border-line"
          }`}
          aria-hidden
        >
          {selected && <span className="admin-pop-check h-2.5 w-2.5 rounded-full bg-primary" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-xs leading-snug text-slate">{text}</span>
        </span>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-md transition-colors ${
            selected ? "bg-tint text-primary" : "bg-paper text-slate"
          }`}
          aria-hidden
        >
          <Icon className="h-5 w-5" strokeWidth={1.9} />
        </span>
      </button>
    );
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
        aria-labelledby="one-or-many-title"
        tabIndex={-1}
        className="admin-pop-in w-full rounded-t-lg bg-white shadow-2xl focus:outline-none focus-visible:outline-none! sm:max-w-md sm:rounded-lg"
      >
        <span className="mx-auto mt-2 block h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
        <div className="px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-6 sm:pt-6">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex shrink-0 -space-x-3" aria-hidden>
              {thumbs.map((src) => (
                // eslint-disable-next-line @next/next/no-img-element -- local preview of the photo
                <img key={src} src={src} alt="" className="h-11 w-11 rounded-md bg-paper object-cover ring-2 ring-white" />
              ))}
            </span>
            <div className="min-w-0">
              <h2 id="one-or-many-title" className="text-[15px] font-bold leading-snug text-ink">
                One product, or different products?
              </h2>
              <p className="text-xs text-slate">You picked {count} photos.</p>
            </div>
          </div>
          <div role="radiogroup" aria-labelledby="one-or-many-title" className="flex flex-col gap-2.5">
            {option("one", Images, "One product", "All photos show the same product, from different sides.")}
            {option(
              "many",
              LayoutGrid,
              "Different products",
              `Each photo is a separate product. Add up to ${MAX_BULK_PRODUCTS} at once, no details needed.`,
            )}
          </div>
          <button
            type="button"
            onClick={choice === "many" ? onMany : onOne}
            onPointerDown={ripple}
            className={`${authButtonClass} mt-5`}
          >
            Continue
          </button>
          <button type="button" onClick={onClose} className="mt-1 h-11 w-full text-xs font-semibold text-slate hover:text-ink">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function DetectFailedDialog({
  preview,
  message,
  onRetry,
  onUploadAgain,
  onClose,
}: {
  preview?: string;
  message: string;
  onRetry: () => void;
  onUploadAgain: () => void;
  onClose: () => void;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onClose);
  // No closing on a tap outside: on a phone that's easily done by accident, and
  // Retry would be gone with it.
  return (
    <div className="admin-fade-in fixed inset-0 z-[110] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6">
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="detect-failed-title"
        aria-describedby="detect-failed-text"
        tabIndex={-1}
        className="admin-pop-in w-full rounded-t-lg bg-white shadow-2xl focus:outline-none focus-visible:outline-none! sm:max-w-md sm:rounded-lg"
      >
        <div className="flex gap-3 px-4 pb-4 pt-4 sm:gap-4 sm:px-6 sm:pb-5 sm:pt-6">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview of the photo
            <img src={preview} alt="" className="h-16 w-16 shrink-0 rounded-md bg-paper object-cover ring-1 ring-line sm:h-20 sm:w-20" />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-50 text-amber-600">
              <TriangleAlert className="h-5 w-5" aria-hidden />
            </span>
          )}
          <div className="min-w-0">
            <h2 id="detect-failed-title" className="text-sm font-semibold text-ink sm:text-[15px]">
              Couldn&apos;t detect the product
            </h2>
            <div id="detect-failed-text">
              <p className="mt-0.5 text-xs leading-relaxed text-slate sm:mt-1 sm:text-[13px]">{message}</p>
              <p className="mt-1.5 text-[11px] leading-snug text-slate">
                Try again, or upload another photo: the whole product on a plain background works best.
              </p>
            </div>
          </div>
        </div>
        {/* Phones: Retry on top, then Upload again, then the link. From sm: one row. */}
        <div className="flex flex-col-reverse gap-2 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:items-center sm:justify-end sm:px-6 sm:pb-4 sm:pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 text-xs font-semibold text-slate hover:text-ink sm:mr-auto sm:h-auto"
          >
            Fill in the details myself
          </button>
          <button type="button" onClick={onUploadAgain} onPointerDown={ripple} className={`${authSecondaryButtonClass} sm:w-auto sm:px-5`}>
            <ImagePlus className="h-[18px] w-[18px]" aria-hidden />
            Upload again
          </button>
          <button type="button" onClick={onRetry} onPointerDown={ripple} className={`${authButtonClass} sm:w-auto sm:px-5`}>
            <RotateCcw className="h-[18px] w-[18px]" aria-hidden />
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Details detected from a photo ---------- */

const DETECTED_FIELDS = ["productName", "description", "dimensions"] as const;
const DETECTED_LISTS = ["keywords", "specs", "colors", "tags", "highlights"] as const;

// "fill-empty" (automatic, on the first photo) only fills what the admin left
// empty; "replace" (Re-detect) overwrites with everything detected.
//
// `prev` is the previous detection in this form. A value that's still what it put in
// (the owner didn't change it) counts as empty, so a new photo replaces it. Otherwise
// details from an earlier photo would stay: a trousers photo removed and a sofa photo
// added gave a sofa named "Black Formal Trousers" (only the empty category got filled).
// Whatever the owner typed or picked is always kept.
function mergeDetected(
  f: FormState,
  d: DetectedProduct,
  mode: "fill-empty" | "replace",
  prev: DetectedProduct | null,
): FormState {
  const next = { ...f };
  const sameList = (a: unknown[], b: unknown[]) => JSON.stringify(a) === JSON.stringify(b);
  for (const key of DETECTED_FIELDS) {
    const fromPrev = !!prev?.[key] && f[key] === prev[key];
    if (d[key] && (mode === "replace" || !f[key].trim() || fromPrev)) next[key] = d[key];
  }
  for (const key of DETECTED_LISTS) {
    const value = d[key];
    const fromPrev = !!prev?.[key].length && sameList(f[key], prev[key]);
    if (value.length && (mode === "replace" || f[key].filter(Boolean).length === 0 || fromPrev)) {
      (next[key] as typeof value) = value;
    }
  }
  const categoryFromPrev =
    !!prev?.categoryName && f.categoryName === prev.categoryName && f.subcategoryName === prev.subcategoryName;
  if (mode === "replace" && d.categoryName) {
    // Re-detect: the category is the one the owner chose. When AI matched none of its
    // subcategories, the form's one stays if it belongs to it; otherwise the owner picks.
    next.categoryName = d.categoryName;
    next.subcategoryName = d.subcategoryName || (f.categoryName === d.categoryName ? f.subcategoryName : "");
  } else if (
    // Only a full pair is applied, so a new photo never clears a chosen subcategory.
    d.categoryName &&
    d.subcategoryName &&
    (mode === "replace" || !f.categoryName.trim() || !f.subcategoryName.trim() || categoryFromPrev)
  ) {
    next.categoryName = d.categoryName;
    next.subcategoryName = d.subcategoryName;
  } else if (!d.categoryName && categoryFromPrev) {
    // The new photo fits none of the store's categories: drop the earlier photo's
    // category, so the owner is asked to pick one (instead of e.g. trousers under Sofa).
    next.categoryName = "";
    next.subcategoryName = "";
  }
  return next;
}

// "outside": AI recognised the product, but it fits none of the store's categories.
type DetectNote = { kind: "ok" | "outside" | "error"; text: string };

// "Furniture", "Furniture and Lighting", "Furniture, Lighting and Fabrics".
function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

const REDETECT_PROMPT = "Wrong product or category? Re-detect reads the photo again, and you can tell it the category.";

// Errors whose message is written for the store owner. Anything else (setup
// problems like a bad API key, server failures, bad requests) only goes to the
// console: the owner gets the plain message and can fill in the details by hand.
const OWNER_DETECT_ERRORS = new Set(["NOT_DETECTED", "RATE_LIMITED", "NETWORK"]);

function detectError(err: unknown): string {
  if (err instanceof AuthError && OWNER_DETECT_ERRORS.has(err.code) && err.message) return err.message;
  console.error("Photo detection failed:", err instanceof AuthError ? `${err.status} ${err.code}: ${err.message}` : err);
  return "Couldn't detect the product from the photo. Fill in the details by hand.";
}

/* ---------- Steps of "Add product" ---------- */

// Only the essentials. Everything else AI detects from the photo (description,
// specs, tags, search keywords, highlights) is saved too, and can be
// edited later in the full form.
const WIZARD_STEPS = [
  { title: "Add photos", subtitle: "Take or upload photos. AI fills in the details for you.", label: "Photos" },
  { title: "Name & category", subtitle: "Check what AI filled in, or type it yourself.", label: "Details" },
  { title: "Price", subtitle: "Optional. Leave both empty to hide the price.", label: "Price" },
] as const;

// The step of the "Add product" flow in the URL (?step=2), or null without one.
function stepInUrl(): number | null {
  const raw = new URLSearchParams(window.location.search).get("step");
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isInteger(n) ? Math.min(Math.max(n, 0), WIZARD_STEPS.length - 1) : 0;
}

// A new history entry for a step. No custom state: Next.js copies its own into it
// and keeps its router in sync with the URL.
function pushStep(n: number) {
  const url = new URL(window.location.href);
  url.searchParams.set("step", String(n));
  window.history.pushState(null, "", url.pathname + url.search);
}

// "✓ Auto-detected" next to a field label: the value came from the photo and
// hasn't been changed. It goes away as soon as the field is edited.
function AutoDetectedBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="admin-pop-check ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
      Auto-detected
    </span>
  );
}

// AI recognised the product, but it isn't one of the store's kinds of products (a
// jug in a furniture store): asks the owner for the right category before the
// photo is uploaded into that category's folder. A bottom sheet on phones.
function CategoryMismatchDialog({
  productName,
  productType,
  storeLabel,
  error,
  onUse,
  onSkip,
  children,
}: {
  productName: string;
  productType: string;
  /** "Furniture", "Furniture and Lighting". */
  storeLabel: string;
  error: string | null;
  onUse: () => void;
  onSkip: () => void;
  /** The category and subcategory pickers. */
  children: ReactNode;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onSkip);
  return (
    <div
      className="admin-fade-in fixed inset-0 z-[110] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSkip();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="mismatch-title"
        aria-describedby="mismatch-text"
        tabIndex={-1}
        className="admin-pop-in w-full rounded-t-lg bg-white shadow-2xl focus:outline-none focus-visible:outline-none! sm:max-w-md sm:rounded-lg"
      >
        <div className="flex flex-col gap-3 px-4 pb-3 pt-4 sm:gap-4 sm:px-6 sm:pb-4 sm:pt-6">
          <div className="flex gap-3 sm:gap-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full sm:h-10 sm:w-10 bg-amber-50 text-amber-600">
              <TriangleAlert className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 id="mismatch-title" className="text-sm font-semibold text-ink sm:text-[15px]">
                Category doesn&apos;t match
              </h2>
              <p id="mismatch-text" className="mt-0.5 text-xs leading-relaxed text-slate sm:mt-1 sm:text-[13px]">
                <span className="font-semibold text-ink">{productName}</span>
                {productType ? ` looks like a ${productType}, which isn't` : " isn't"} one of your {storeLabel} categories. Choose the
                right category, or type a new one.
              </p>
            </div>
          </div>
          {children}
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
              <TriangleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:justify-end sm:px-6 sm:pb-4 sm:pt-4">
          <button type="button" onClick={onSkip} onPointerDown={ripple} className={`${authSecondaryButtonClass} sm:w-auto sm:px-5`}>
            Skip for now
          </button>
          <button type="button" onClick={onUse} onPointerDown={ripple} className={`${authButtonClass} sm:w-auto sm:px-5`}>
            Use this category
          </button>
        </div>
      </div>
    </div>
  );
}

// Opens RedetectDialog. An accent-tinted button (ink text keeps the contrast up),
// 44px tall on phones and 40px from sm up.
function RedetectButton({
  onClick,
  disabled,
  title,
  compact = false,
  className = "",
}: {
  onClick: () => void;
  disabled: boolean;
  title: string;
  /** Smaller, for a section title row (the edit form). */
  compact?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={ripple}
      disabled={disabled}
      title={title}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-tint font-semibold whitespace-nowrap text-ink shadow-[0_1px_2px_rgba(252,108,38,0.18)] ring-1 ring-inset ring-primary/45 transition-[background-color,box-shadow,transform] hover:bg-primary/15 hover:ring-primary active:scale-[0.98] focus-visible:outline-none! focus-visible:ring-[3px] focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${
        compact
          ? "h-10 gap-1.5 px-3 text-xs sm:h-8 sm:px-2.5 sm:text-[11px]"
          : // The Add product card: small on phones, beside the card's title.
            "h-8 gap-1.5 px-2.5 text-[11px] sm:h-10 sm:gap-2 sm:px-4 sm:text-[13px]"
      } ${className}`}
    >
      <Zap
        className={`${compact ? "h-4 w-4 sm:h-3.5 sm:w-3.5" : "h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]"} text-primary`}
        strokeWidth={2}
        aria-hidden
      />
      Re-detect
    </button>
  );
}

// "Re-detect": AI reads the cover photo again (for when its first guess was wrong).
// The owner can choose the category (optional): AI then reads the photo as that kind
// of product and picks the closest subcategory itself. A bottom sheet on phones.
function RedetectDialog({
  categoryOptions,
  categorySuggestions,
  busy,
  error,
  onDetect,
  onCancel,
}: {
  categoryOptions: ComboOption[];
  categorySuggestions: ComboOption[];
  busy: boolean;
  /** Why the detection failed. */
  error: string | null;
  /** The chosen category, or "" to let AI choose it. */
  onDetect: (categoryName: string) => void;
  onCancel: () => void;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onCancel, busy);
  // Empty: the category may be the wrong guess the owner is re-detecting to fix.
  const [category, setCategory] = useState("");

  return (
    <div
      className="admin-fade-in fixed inset-0 z-[110] flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="redetect-title"
        aria-describedby="redetect-text"
        tabIndex={-1}
        className="admin-pop-in w-full rounded-t-lg bg-white shadow-2xl focus:outline-none focus-visible:outline-none! sm:max-w-md sm:rounded-lg"
      >
        <div className="flex flex-col gap-3 px-4 pb-3 pt-4 sm:gap-4 sm:px-6 sm:pb-4 sm:pt-6">
          <div className="flex items-center gap-3 sm:items-start sm:gap-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full sm:h-10 sm:w-10 bg-tint text-primary">
              <Zap className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 id="redetect-title" className="text-sm font-semibold text-ink sm:text-[15px]">
                Re-detect from photo
              </h2>
              {/* Phones: the title alone keeps the sheet short. */}
              <p id="redetect-text" className="hidden text-slate sm:mt-1 sm:block sm:text-[13px] sm:leading-relaxed">
                AI reads the cover photo again and fills in the name and details. If it got the category wrong, choose the
                right one.
              </p>
            </div>
          </div>
          {/* Not <label>: it would re-open the dropdown when an option is clicked. */}
          <div className="min-w-0">
            <span id="redetect-category-label" className={labelClass}>
              Category
              {category ? (
                <button
                  type="button"
                  onClick={() => setCategory("")}
                  disabled={busy}
                  className="ml-auto text-[11px] font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  Let AI choose
                </button>
              ) : (
                <span className="ml-auto text-[11px] font-normal text-slate">Optional</span>
              )}
            </span>
            <CategoryCombobox
              labelledBy="redetect-category-label"
              value={category}
              options={categoryOptions}
              suggestions={categorySuggestions}
              onChange={(name) => setCategory(name)}
              placeholder="Let AI choose"
              searchPlaceholder="Search or type a new category"
              disabled={busy}
            />
          </div>
          <p className="text-[11px] leading-snug text-slate">
            Replaces the name, description, specs, colours, tags, highlights and search keywords. Prices and photos stay as they are.
          </p>
          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700">
              <TriangleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden />
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-line px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:flex-row sm:justify-end sm:px-6 sm:pb-4 sm:pt-4">
          <button
            type="button"
            onClick={onCancel}
            onPointerDown={ripple}
            disabled={busy}
            className={`${authSecondaryButtonClass} sm:w-auto sm:px-5`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onDetect(category.trim())}
            onPointerDown={ripple}
            disabled={busy}
            className={`${authButtonClass} sm:w-auto sm:px-5`}
          >
            {busy && <Spinner className="h-4 w-4" />}
            {busy ? "Reading photo…" : "Re-detect"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- Drawer ---------- */

export default function ProductFormDrawer({
  product,
  onClose,
  onSave,
  onDelete,
  onImagesSaved,
  onAddAnother,
  products = [],
  layout = "drawer",
}: {
  /** "drawer": slides over the product list. "page": its own route (/admin/ecatalog/new). */
  layout?: "drawer" | "page";
  product: Product | null;
  /** The store's products: their categories are offered in the pickers too. */
  products?: Product[];
  onClose: () => void;
  /** Resolves with the saved product (the step-by-step flow shows it on its success screen). */
  onSave: (input: ProductInput) => Promise<Product | void>;
  /** "Add another product" on the success screen of the step-by-step flow. */
  onAddAnother?: () => void;
  onDelete?: (product: Product) => void;
  onImagesSaved?: (product: Product) => void;
}) {
  // `initial` is the last saved state; image auto-saves move it forward so they
  // don't count as unsaved changes.
  const [initial, setInitial] = useState<FormState>(() => toFormState(product));
  const [form, setForm] = useState<FormState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageSave, setImageSave] = useState<ImageSaveStatus>({ state: "idle", label: "", seq: 0 });
  const [detecting, setDetecting] = useState(false);
  const [detectNote, setDetectNote] = useState<DetectNote | null>(null);
  // "Re-detect" dialog: open, reading the photo, and why it failed.
  const [redetectOpen, setRedetectOpen] = useState(false);
  const [redetecting, setRedetecting] = useState(false);
  const [redetectError, setRedetectError] = useState<string | null>(null);
  // AI recognised the product but it fits none of the store's categories: a popup asks for one.
  const [mismatch, setMismatch] = useState<{ productName: string; productType: string } | null>(null);
  const [mismatchError, setMismatchError] = useState<string | null>(null);
  // The first photo's upload waits for that popup (it goes into the chosen category's
  // folder); this resumes it with the form as the owner left it.
  const mismatchDone = useRef<((folder: ImageFolder) => void) | null>(null);
  // The last details AI detected in this form: a new photo's detection replaces those
  // that are still unchanged (see mergeDetected).
  const lastDetected = useRef<DetectedProduct | null>(null);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  // New products are added step by step (photos, details, price, extras, review);
  // existing products open the full form.
  const wizard = !product;
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<"right" | "left">("right");
  // The first photo's detection has finished (with or without a result).
  const [detectTried, setDetectTried] = useState(false);
  const [created, setCreated] = useState<Product | null>(null);
  // "Different products" in the photos popup: these photos are added as one product each.
  const [bulkFiles, setBulkFiles] = useState<File[] | null>(null);
  // AI recognised the product (name, category and subcategory): skip the steps and
  // show everything on one review screen under the photos.
  const [quick, setQuick] = useState(false);
  // The values AI put in the name, category and subcategory (only those it actually filled).
  const [autoFilled, setAutoFilled] = useState<Partial<Record<"productName" | "categoryName" | "subcategoryName", string>>>({});
  // A field shows "Auto-detected" while its value is still the one AI put in.
  const isAutoFilled = (key: "productName" | "categoryName" | "subcategoryName") =>
    !!autoFilled[key] && form[key] === autoFilled[key];
  // The colours AI put in ("Red|Gold"), so they show "Auto-detected" until the owner changes them.
  const [autoColors, setAutoColors] = useState("");
  const colorNames = (colors: ProductColor[]) => colors.map((c) => c.name).join("|");
  const colorsFromPhoto = !!autoColors && colorNames(form.colors) === autoColors;
  const liveUrl = useLiveCatalogUrl();
  // Phones: while a field is being filled the keyboard takes half the screen, so the
  // button footer steps aside (the keyboard's Next / Go key moves on). It stays when
  // there's an error to read or a save in progress.
  const typing = useTyping();
  const footerAside = typing && !error && !saving ? "hidden sm:block" : "";

  // The latest form, for async detection callbacks that must not use a stale render.
  const formRef = useRef(form);
  useEffect(() => {
    formRef.current = form;
  });

  // The store's categories: its business types' predefined ones, the ones its
  // products use, and whatever this form holds (e.g. a new one just added).
  const { store } = useAdminUser();
  const pickerCategories = useMemo(
    () =>
      storeCategories(store.businessTypes, [
        ...products,
        { categoryName: form.categoryName, subcategoryName: form.subcategoryName },
      ]),
    [store.businessTypes, products, form.categoryName, form.subcategoryName],
  );
  // The AI only suggests the predefined categories of the store's business types
  // (never a custom or new one); the owner can still pick any category by hand.
  const aiCategories = useMemo(() => storeCategories(store.businessTypes, []), [store.businessTypes]);
  const detectContext: DetectContext = { businessTypes: store.businessTypes, categories: aiCategories };
  // What the store sells, for messages: "Furniture", "Furniture and Lighting".
  const storeLabel = joinLabels(store.businessTypes.map(businessTypeLabel));

  function applyDetected(d: DetectedProduct, mode: "fill-empty" | "replace"): FormState {
    const prev = lastDetected.current;
    lastDetected.current = d;
    const next = mergeDetected(formRef.current, d, mode, prev);
    formRef.current = next;
    setForm((f) => mergeDetected(f, d, mode, prev));
    const filled = (key: "productName" | "categoryName" | "subcategoryName") =>
      d[key] && next[key] === d[key] ? d[key] : undefined;
    setAutoFilled({
      productName: filled("productName"),
      categoryName: filled("categoryName"),
      subcategoryName: filled("subcategoryName"),
    });
    setAutoColors(d.colors.length && colorNames(next.colors) === colorNames(d.colors) ? colorNames(d.colors) : "");
    if (isCategoryMismatch(d)) {
      setDetectNote({
        kind: "outside",
        text: `"${d.productName}" doesn't match your ${storeLabel} categories. Pick a category below, or create your own.`,
      });
      // Only when the form has no category yet (one the owner chose is kept).
      if (!next.categoryName.trim()) {
        setMismatchError(null);
        setMismatch({ productName: d.productName, productType: d.productType });
      }
    } else {
      setDetectNote({ kind: "ok", text: "Details filled in from the photo. Review them before saving." });
    }
    return next;
  }

  // A category the owner chose (e.g. before the first photo), not one AI filled in.
  const ownerCategory = (f: FormState) => (f.categoryName.trim() && f.categoryName !== autoFilled.categoryName ? f.categoryName : "");

  // First photo of a product without name/category/subcategory (from ImageManager).
  // With a category the owner chose, AI reads the photo as that kind of product (as
  // Re-detect does); without one it chooses from the store's categories.
  async function detectForUpload(file: File): Promise<ImageFolder> {
    setDetecting(true);
    setDetectNote(null);
    const categoryName = ownerCategory(formRef.current);
    let detected: DetectedProduct;
    let next: FormState;
    try {
      if (categoryName) {
        const chosen = findPickerCategory(categoryName);
        const d = await detectFromFile(file, {
          businessTypes: store.businessTypes,
          categories: chosen ? [chosen] : [],
          hint: { categoryName, subcategoryName: "" },
        });
        // The owner's choice wins, also over an API build that doesn't know hints.
        detected = {
          ...d,
          categoryFit: d.categoryFit === "exact" ? "exact" : "close",
          categoryName,
          subcategoryName: d.categoryName === categoryName ? d.subcategoryName : "",
        };
        next = applyDetected(detected, "fill-empty");
        // The category was picked, not detected: no "Auto-detected" badge on it.
        setAutoFilled((a) => ({ ...a, categoryName: undefined }));
        if (!next.subcategoryName.trim()) {
          setDetectNote({ kind: "ok", text: `Details filled in as ${categoryLabel(categoryName)}. Choose a subcategory.` });
        }
      } else {
        detected = await detectFromFile(file, detectContext);
        next = applyDetected(detected, "fill-empty");
      }
    } catch (err) {
      setDetectNote({ kind: "error", text: detectError(err) });
      // ImageManager shows the popup (Retry / Upload again) and holds the photo.
      throw err;
    } finally {
      setDetecting(false);
      setDetectTried(true);
    }
    // Category mismatch: the upload waits until the owner picks a category in the popup.
    // (Same condition as the popup in applyDetected.)
    if (isCategoryMismatch(detected) && !next.categoryName.trim()) {
      return new Promise((resolve) => (mismatchDone.current = resolve));
    }
    if (wizard && isCompleteFolder(next)) setQuick(true);
    return next;
  }

  // Closes the category popup and lets the waiting upload carry on. Without a full
  // category it uploads nothing, and the photo asks for the details (as before).
  function finishMismatch() {
    const f = formRef.current;
    setMismatch(null);
    setMismatchError(null);
    if (isCompleteFolder(f)) {
      setDetectNote({ kind: "ok", text: "Details filled in from the photo. Review them before saving." });
      if (wizard) setQuick(true);
    }
    mismatchDone.current?.(f);
    mismatchDone.current = null;
  }

  function confirmMismatchCategory() {
    const f = formRef.current;
    if (!f.categoryName.trim()) return setMismatchError("Choose a category.");
    if (!f.subcategoryName.trim()) return setMismatchError("Choose a subcategory.");
    if (!f.productName.trim()) return setMismatchError("Enter a product name first.");
    finishMismatch();
  }

  // "Re-detect": reads the cover photo again and replaces the details. With a category
  // (the owner's choice) AI reads it as that kind of product and picks the closest
  // subcategory; without one it chooses from the store's categories, as on upload.
  // The dialog stays open (with the error) if it fails.
  async function redetect(categoryName: string) {
    const cover = formRef.current.mainImageUrl || formRef.current.images[0];
    if (!cover) return setRedetectError("Upload a photo first.");
    setRedetecting(true);
    setRedetectError(null);
    try {
      if (!categoryName) {
        const d = await detectFromUrl(cover, detectContext);
        // Fits none of the store's categories: the owner chooses one in the dialog.
        if (isCategoryMismatch(d)) {
          setRedetectError(
            `AI sees "${d.productName}", which doesn't match your categories. Choose a category above and re-detect.`,
          );
          return;
        }
        applyDetected(d, "replace");
        setDetectNote({ kind: "ok", text: "Details filled in again from the photo. Review them before saving." });
      } else {
        const hint: DetectHint = { categoryName, subcategoryName: "" };
        const chosen = findPickerCategory(categoryName);
        const d = await detectFromUrl(cover, {
          businessTypes: store.businessTypes,
          categories: chosen ? [chosen] : [],
          hint,
        });
        // The owner's choice wins, also over an API build that doesn't know hints.
        const subcategoryName = d.categoryName === categoryName ? d.subcategoryName : "";
        const next = applyDetected(
          { ...d, categoryFit: d.categoryFit === "exact" ? "exact" : "close", categoryName, subcategoryName },
          "replace",
        );
        // The category was picked, not detected: no "Auto-detected" badge on it.
        setAutoFilled((a) => ({ ...a, categoryName: undefined }));
        setDetectNote({
          kind: "ok",
          text: next.subcategoryName
            ? `Details filled in again as ${categoryLabel(categoryName)}. Review them before saving.`
            : `Details filled in again as ${categoryLabel(categoryName)}. Choose a subcategory, then review them before saving.`,
        });
      }
      setRedetectOpen(false);
    } catch (err) {
      setRedetectError(detectError(err));
    } finally {
      setRedetecting(false);
    }
  }

  function openRedetect() {
    setRedetectError(null);
    setRedetectOpen(true);
  }

  // Images uploaded while this drawer is open that no saved product refers to
  // yet. Whatever is left here when the drawer closes is deleted from S3.
  const sessionUploads = useRef<string[]>([]);
  const saved = useRef(false);
  const imageSaves = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    const uploads = sessionUploads.current;
    const pendingSaves = imageSaves;
    return () => {
      // Wait for in-flight image saves: they remove what they saved from `uploads`.
      pendingSaves.current.then(() => {
        if (!saved.current) discardUploads(uploads).catch(() => {});
      });
    };
  }, []);

  // Warn before a refresh or tab close would lose unsaved work.
  const unsafeToLeave = dirty || uploading || imageSave.state === "saving";
  useEffect(() => {
    if (!unsafeToLeave) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsafeToLeave]);

  // Existing products: image changes are written to Firestore right away, on
  // top of the product as last saved (other unsaved edits stay in the form).
  // Saves run one at a time, each with the newest image list.
  const lastSaved = useRef(product);
  const onImagesSavedRef = useRef(onImagesSaved);
  useEffect(() => {
    onImagesSavedRef.current = onImagesSaved;
  });

  // Saves still queued or running. "Saved" is only shown once the last one lands,
  // so an earlier save finishing can't report success while a newer one is pending.
  const queuedSaves = useRef(0);

  function persistImages(next: ImageFields, label: string) {
    if (!lastSaved.current) return; // new product: saved on "Create product"
    queuedSaves.current += 1;
    setImageSave((s) => ({ ...s, state: "saving" }));
    imageSaves.current = imageSaves.current.then(async () => {
      const base = lastSaved.current!;
      let ok = false;
      try {
        const updated = await updateProduct(base.id, { ...productToInput(base), ...next });
        lastSaved.current = updated;
        removeWhere(sessionUploads.current, (url) => updated.images.includes(url));
        setInitial((i) => ({ ...i, ...pickImages(updated) }));
        onImagesSavedRef.current?.(updated);
        ok = true;
      } catch {
        // Reported below.
      }
      queuedSaves.current -= 1;
      if (!ok) setImageSave((s) => ({ ...s, state: "error" }));
      else if (queuedSaves.current === 0) setImageSave((s) => ({ state: "saved", label, seq: s.seq + 1 }));
    });
  }

  // The latest image fields, kept in a ref so async upload callbacks never
  // work from a stale copy of the form.
  const imagesRef = useRef<ImageFields>(pickImages(initial));
  function changeImages(change: (current: ImageFields) => ImageFields, label: string) {
    const next = change(imagesRef.current);
    imagesRef.current = next;
    setForm((f) => ({ ...f, ...next }));
    persistImages(next, label);
  }

  const addImage = (url: string) => {
    sessionUploads.current.push(url);
    changeImages((c) => ({ ...c, images: [...c.images, url], mainImageUrl: c.mainImageUrl || url }), "Image added");
  };

  const removeImage = (url: string) => {
    changeImages((c) => {
      const images = c.images.filter((u) => u !== url);
      return {
        images,
        mainImageUrl: images[0] ?? "", // the first image is always the cover
        plainImageUrl: c.plainImageUrl === url ? "" : c.plainImageUrl,
      };
    }, "Image removed");
    // Not on any saved product, so it can go right away. Saved images are
    // deleted by the API once the product is saved without them.
    if (removeWhere(sessionUploads.current, (u) => u === url)) discardUploads([url]).catch(() => {});
  };

  const requestClose = () => {
    if (saving) return;
    if (dirty && !created && !window.confirm("Discard your unsaved changes?")) return;
    if (wizard) exit();
    else onClose();
  };
  const panelRef = useOverlay<HTMLDivElement>(requestClose, saving);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // The MRP follows the offer price at a discount picked once per form (15–35%), so a
  // product shows a saving without extra typing. Typing an MRP stops it; emptying the
  // MRP lets it follow again. A product that already has an MRP keeps it.
  const [autoDiscount] = useState(() => 15 + Math.floor(Math.random() * 21));
  const [mrpAuto, setMrpAuto] = useState(() => !initial.originalPrice.trim());
  const setOfferPrice = (value: string) => {
    const offer = Number(value);
    setForm((f) => ({
      ...f,
      price: value,
      ...(mrpAuto && { originalPrice: value.trim() && offer > 0 ? String(mrpForDiscount(offer, autoDiscount)) : "" }),
    }));
  };
  const setMrp = (value: string) => {
    setMrpAuto(!value.trim());
    set("originalPrice", value);
  };

  // Picker options: the store's categories (see pickerCategories), grouped by
  // business type; the store's own ones are listed under "Your categories".
  const toOption = (c: PickerCategory, group = c.group): ComboOption => ({
    value: c.name,
    label: c.label,
    image: c.image,
    icon: c.icon,
    group,
    keywords: c.keywords,
    subs: c.subcategories.map((s) => ({ value: s.name, label: s.label, search: subcategorySearchText(s.name) })),
  });
  const categoryOptions: ComboOption[] = pickerCategories.map((c) => toOption(c));
  // While searching, the other business types' categories are suggested too
  // (a jug in a furniture store finds "Vases & Planters").
  const suggestedCategories = useMemo(() => otherCategories(store.businessTypes), [store.businessTypes]);
  const categorySuggestions: ComboOption[] = suggestedCategories
    .filter((c) => !pickerCategories.some((p) => p.name === c.name))
    .map((c) => toOption(c, `Suggested · ${c.group}`));
  // A category from the pickers, or one of the suggested ones.
  const findPickerCategory = (name: string) =>
    pickerCategories.find((c) => c.name === name) ?? suggestedCategories.find((c) => c.name === name);
  const subcategoryOptionsOf = (name: string): ComboOption[] => {
    const category = findPickerCategory(name);
    return (category?.subcategories ?? []).map((sub) => ({
      value: sub.name,
      label: sub.label,
      image: sub.image,
      icon: category?.icon,
      keywords: subcategorySearchText(sub.name).split(" "),
    }));
  };
  const subcategoryOptions = subcategoryOptionsOf(form.categoryName);

  // A new category clears a subcategory that doesn't belong to it. `pickedSub`: the
  // category was found by searching for one of its subcategories, which is set too.
  const changeCategory = (name: string, pickedSub?: string) =>
    setForm((f) => {
      const subs = findPickerCategory(name)?.subcategories ?? [];
      const keep = subs.some((sub) => sub.name === f.subcategoryName) ? f.subcategoryName : "";
      return {
        ...f,
        categoryName: name,
        subcategoryName: pickedSub && subs.some((sub) => sub.name === pickedSub) ? pickedSub : keep,
      };
    });

  const updateSpec = (i: number, patch: Partial<ProductSpec>) =>
    set("specs", form.specs.map((sp, j) => (j === i ? { ...sp, ...patch } : sp)));
  const off = discountPercent(Number(form.price) || 0, Number(form.originalPrice) || 0);

  const updateColor = (i: number, patch: Partial<ProductColor>) =>
    set("colors", form.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  // A simple colour on or off; a new one goes last (the first is the main colour). At
  // most MAX_PRODUCT_COLORS; Multicolour stands alone (it already means "many colours").
  const toggleColor = (c: ProductColor) => {
    if (form.colors.some((x) => x.name === c.name)) return set("colors", form.colors.filter((x) => x.name !== c.name));
    if (c.name === MULTICOLOUR) return set("colors", [{ ...c }]);
    const rest = form.colors.filter((x) => x.name !== MULTICOLOUR);
    if (rest.length < MAX_PRODUCT_COLORS) set("colors", [...rest, { ...c }]);
  };
  const colorsFull = form.colors.length >= MAX_PRODUCT_COLORS;
  const isSimpleColor = (c: ProductColor) => SIMPLE_COLORS.some((s) => s.name === c.name);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = toInput(form);
    if (typeof input === "string") {
      setError(input);
      return;
    }
    setSaving(true);
    setError(null);
    // Set before awaiting: a successful save closes the drawer, and the unmount
    // cleanup must not discard the images that were just saved.
    saved.current = true;
    try {
      const result = await onSave(input);
      if (wizard && result) {
        setCreated(result);
        setSaving(false);
      }
    } catch (err) {
      saved.current = false;
      setError(err instanceof AuthError ? err.message : "Could not save the product. Please try again.");
      setSaving(false);
    }
  }

  const filledHighlights = form.highlights.filter((h) => h.trim()).length;

  // The first problem in a step, or null when it's done.
  function wizardStepError(i: number): string | null {
    if (i === 0) {
      if (uploading) return "Wait for the photos to finish uploading.";
      if (!form.images.length) return needsIdentityFor(form) ? "Fill in what the product is, then tap Upload on the photo." : "Add at least one photo.";
    }
    if (i === 1) {
      if (!form.productName.trim()) return "Enter a product name.";
      if (!form.categoryName.trim()) return "Choose a category.";
      if (!form.subcategoryName.trim()) return "Choose a subcategory.";
    }
    if (i === 2) {
      const offerText = form.price.trim();
      const mrpText = form.originalPrice.trim();
      const offer = Number(offerText || 0);
      const mrp = Number(mrpText || 0);
      if (!Number.isFinite(offer) || offer < 0) return "Enter a valid offer price, or leave it empty.";
      if (!Number.isFinite(mrp) || mrp < 0) return "Enter a valid MRP, or leave it empty.";
      const price = offerText ? offer : mrp;
      if ((mrpText ? mrp : price) < price) return "The MRP can't be lower than the offer price.";
    }
    if (i === 3) {
      if (form.colors.some((c) => !c.name.trim())) return "Every colour needs a name.";
      if (form.specs.some((sp) => sp.value.trim() && !sp.label.trim())) return "Every spec needs a name, e.g. Material or Size.";
    }
    return null;
  }
  const needsIdentityFor = (f: FormState) => detectTried && !isCompleteFolder(f);

  // Steps live in the URL (?step=2) and the browser history, so the phone's back
  // button or gesture goes back a step. The URL, not history.state: Next.js rewrites
  // the state of the current entry, and would drop a custom field.
  //  - layout "page": the route itself is step 0; each later step is one entry.
  //  - layout "drawer": an extra ?step=0 entry, so back from the first step closes it.
  const stepRef = useRef(step);
  const historyDepth = useRef(0); // entries we've pushed and not yet unwound
  const exiting = useRef(false);
  const restarting = useRef(false);
  const closeRef = useRef<() => void>(() => {});
  const onCloseRef = useRef(onClose);
  const onAddAnotherRef = useRef(onAddAnother);
  useEffect(() => {
    onCloseRef.current = onClose;
    onAddAnotherRef.current = onAddAnother;
    stepRef.current = step;
    closeRef.current = () => {
      if (created || !dirty || window.confirm("Discard this product?")) return onClose();
      // Stay: put the step back on the history.
      pushStep(stepRef.current);
      historyDepth.current = 1;
    };
  });
  useEffect(() => {
    if (!wizard) return;
    if (layout === "drawer") {
      pushStep(0);
      historyDepth.current = 1;
    } else if (stepInUrl() !== null) {
      // Reloaded in the middle of the flow: the form starts over at step 0.
      window.history.replaceState(null, "", window.location.pathname);
    }
    const onPopState = () => {
      const target = stepInUrl();
      // Back on the entry the flow was opened from: finishing an exit / restart, or
      // (drawer only) back past the first step.
      const atBase = target === null;
      if (atBase && (restarting.current || exiting.current || layout === "drawer")) {
        historyDepth.current = 0;
        if (restarting.current) onAddAnotherRef.current?.();
        else if (exiting.current) onCloseRef.current();
        else closeRef.current();
        return;
      }
      const next = target ?? 0;
      historyDepth.current = layout === "page" ? next : next + 1;
      setDirection(next < stepRef.current ? "left" : "right");
      setError(null);
      setStep(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      // The drawer closed another way (X, Escape, Done): drop its steps from the history.
      if (layout === "drawer" && historyDepth.current > 0) window.history.go(-historyDepth.current);
    };
  }, [wizard, layout]);

  // Leaves the flow: back through our step entries to where it was opened, then close.
  // (A route closes with router.replace, so the steps never stay in the history.)
  function exit() {
    if (wizard && historyDepth.current > 0) {
      exiting.current = true;
      window.history.go(-historyDepth.current);
    } else onClose();
  }

  // "Add another product": unwind the steps the same way, then start a fresh flow.
  function startAnother() {
    if (historyDepth.current > 0) {
      restarting.current = true;
      window.history.go(-historyDepth.current);
    } else onAddAnother?.();
  }

  function goForward() {
    const next = Math.min(step + 1, WIZARD_STEPS.length - 1);
    pushStep(next);
    historyDepth.current += 1;
    setDirection("right");
    setError(null);
    setStep(next);
  }

  function handleWizardSubmit(e: FormEvent<HTMLFormElement>) {
    if (quick) {
      e.preventDefault();
      const problem = wizardStepError(0) ?? wizardStepError(1) ?? wizardStepError(2);
      if (problem) return setError(problem);
      return handleSubmit(e);
    }
    if (step < WIZARD_STEPS.length - 1) {
      e.preventDefault();
      const problem = wizardStepError(step);
      if (problem) return setError(problem);
      return goForward();
    }
    handleSubmit(e);
  }


  /* ---------- Form pieces (shared by the full form and the steps) ---------- */

  // Re-detects from the cover photo, so it needs one that's uploaded.
  const redetectButton = (className = "", compact = false) => (
    <RedetectButton
      compact={compact}
      onClick={openRedetect}
      disabled={!form.images.length || uploading || detecting || redetecting}
      title={
        form.images.length
          ? "Wrong product or category? AI reads the photo again"
          : "Upload a photo first"
      }
      className={className}
    />
  );

  // "Add product": what AI made of the photo, with Re-detect as the card's action
  // on the right.
  const redetectCard = (tone: "ok" | "outside" | "error", title: string, text: string) => {
    const look = {
      ok: { box: "border-emerald-600/20 bg-emerald-50/70", icon: "text-emerald-600", Icon: CircleCheck },
      outside: { box: "border-amber-500/25 bg-amber-50", icon: "text-amber-600", Icon: Info },
      error: { box: "border-line bg-paper", icon: "text-primary", Icon: Zap },
    }[tone];
    return (
      <div role="status" className={`admin-fade-in flex items-center gap-2.5 rounded-md border p-3 sm:gap-3 sm:p-3.5 ${look.box}`}>
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:items-start">
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white sm:h-9 sm:w-9 ${look.icon}`}>
            <look.Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink">{title}</p>
            {/* Phones: just the title, so the card stays small. */}
            <p className="mt-0.5 hidden text-[11px] leading-relaxed text-slate sm:block">{text}</p>
          </div>
        </div>
        {redetectButton()}
      </div>
    );
  };

  const imageManager = (
              <ImageManager
                images={form.images}
                folder={form}
                onUploaded={addImage}
                onRemove={removeImage}
                onReorder={(next) => changeImages((c) => ({ ...c, images: next, mainImageUrl: next[0] ?? "" }), "Order updated")}
                onBusyChange={setUploading}
                onDetect={detectForUpload}
                onDetectReset={() => {
                  setDetectNote(null);
                  setDetectTried(false);
                }}
                autoSave={product ? imageSave : null}
                hero={wizard}
                onManyPicked={wizard ? setBulkFiles : undefined}
              />
  );

  const detectNoteBlock = (
    <>
              {detectNote && (
                <p
                  role="status"
                  className={`admin-fade-in flex items-start gap-2 rounded-md py-1 pl-3 pr-1 text-[11px] leading-snug ring-1 ring-inset ${
                    detectNote.kind === "ok"
                      ? "bg-emerald-50 text-emerald-800 ring-emerald-600/15"
                      : detectNote.kind === "outside"
                        ? "bg-amber-50 text-amber-800 ring-amber-500/20"
                        : "bg-red-50 text-red-700 ring-red-600/15"
                  }`}
                >
                  {detectNote.kind === "ok" ? (
                    <Zap className="mt-2 h-3.5 w-3.5 shrink-0" aria-hidden />
                  ) : (
                    <Info className="mt-2 h-3.5 w-3.5 shrink-0" aria-hidden />
                  )}
                  <span className="flex-1 py-1.5">{detectNote.text}</span>
                  <button
                    type="button"
                    onClick={() => setDetectNote(null)}
                    aria-label="Dismiss"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded opacity-70 hover:bg-black/5 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </p>
              )}
    </>
  );

  // The step-by-step flow keeps its bolder labels; the edit form uses the softer ones.
  const pickerLabel = wizard ? labelClass : fieldLabelClass;
  const categoryPickers = (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Not <Field>: its <label> would re-open the dropdown when an option is clicked. */}
                <div className="min-w-0">
                  <span id="category-label" className={pickerLabel}>
                    Category<span className="text-primary" aria-hidden>*</span>
                    <AutoDetectedBadge show={wizard && isAutoFilled("categoryName")} />
                  </span>
                  <CategoryCombobox
                    labelledBy="category-label"
                    compact={!wizard}
                    value={form.categoryName}
                    options={categoryOptions}
                    suggestions={categorySuggestions}
                    onChange={changeCategory}
                    placeholder="Choose or add a category"
                    searchPlaceholder="Search or type a new category"
                  />
                </div>
                <div className="min-w-0">
                  <span id="subcategory-label" className={pickerLabel}>
                    Subcategory<span className="text-primary" aria-hidden>*</span>
                    <AutoDetectedBadge show={wizard && isAutoFilled("subcategoryName")} />
                  </span>
                  <CategoryCombobox
                    labelledBy="subcategory-label"
                    compact={!wizard}
                    value={form.subcategoryName}
                    options={subcategoryOptions}
                    onChange={(v) => set("subcategoryName", v)}
                    placeholder={form.categoryName ? "Choose or add a subcategory" : "Choose a category first"}
                    searchPlaceholder="Search or type a new subcategory"
                    disabled={!form.categoryName}
                  />
                </div>
              </div>
  );

  const tagsBlock = (
              <div>
                <span className={fieldLabelClass}>
                  Tags
                  <LabelAside>
                    <Star className="inline h-3 w-3 fill-current align-[-1px] text-primary" aria-hidden /> First tag is the card
                    badge
                  </LabelAside>
                </span>
                <TagInput tags={form.tags} onChange={(tags) => set("tags", tags)} />
              </div>
  );

  const keywordsBlock = (
              <div>
                <span id="keywords-label" className={fieldLabelClass}>
                  Search keywords
                  <LabelAside>Helps shoppers find it, not shown</LabelAside>
                </span>
                <TagInput
                  tags={form.keywords}
                  onChange={(keywords) => set("keywords", keywords)}
                  badge={false}
                  maxItems={20}
                  labelledBy="keywords-label"
                />
              </div>
  );

  const mediaSection = (
            <Section title="Photos" required action={redetectButton("", true)}>
              {imageManager}
              {detectNoteBlock}
            </Section>
  );

  const basicSection = (
            <Section title="Details">
              <Field label="Product name" required>
                <input
                  value={form.productName}
                  onChange={(e) => set("productName", e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Jaipur Brass Pendant Light"
                  maxLength={120}
                  autoCapitalize="words"
                  enterKeyHint="next"
                />
              </Field>
              {/* The price, right under the name. */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="Offer price">
                  <MoneyInput value={form.price} onChange={setOfferPrice} placeholder="On request" />
                </Field>
                <Field
                  label="MRP"
                  aside={
                    <span aria-live="polite">
                      {off > 0 && (
                        <span className="admin-fade-in inline-flex h-5 items-center rounded-full bg-emerald-50 px-2 font-semibold tabular-nums text-emerald-700 ring-1 ring-inset ring-emerald-600/15">
                          {off}% off
                        </span>
                      )}
                    </span>
                  }
                >
                  <MoneyInput value={form.originalPrice} onChange={setMrp} placeholder="Optional" />
                </Field>
              </div>
              {categoryPickers}
              <Field label="Description" aside={<span className="tabular-nums">{form.description.length}/2000</span>}>
                <textarea
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="What makes this product special?"
                  className={textareaClass}
                />
              </Field>
              <Field label="Stock status">
                <input
                  value={form.stockStatus}
                  onChange={(e) => set("stockStatus", e.target.value)}
                  className={inputClass}
                  placeholder="In Stock · Free Delivery"
                />
              </Field>
            </Section>
  );

  const orgSection = (
            <Section title="Tags & search">
              {tagsBlock}
              {keywordsBlock}
            </Section>
  );

  const specsSection = (
            <Section title="Specifications">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Material">
                  <input
                    value={form.material}
                    onChange={(e) => set("material", e.target.value)}
                    className={inputClass}
                    placeholder="e.g. Solid brass"
                  />
                </Field>
                <Field label="Size">
                  <input
                    value={form.dimensions}
                    onChange={(e) => set("dimensions", e.target.value)}
                    className={inputClass}
                    placeholder="e.g. 6 × 3 ft"
                  />
                </Field>
              </div>
              <div>
                <span className={fieldLabelClass}>
                  More specs
                  <LabelAside>Shown on the product page and in filters</LabelAside>
                </span>
                <div className="flex flex-col gap-2">
                  {form.specs.map((sp, i) => (
                    // min-w-0 columns: the inputs shrink instead of pushing the delete button off a phone screen.
                    <div key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2">
                      <input
                        value={sp.label}
                        onChange={(e) => updateSpec(i, { label: e.target.value })}
                        className={inputClass}
                        placeholder="e.g. Wood"
                        maxLength={40}
                        aria-label={`Spec ${i + 1} name`}
                      />
                      <input
                        value={sp.value}
                        onChange={(e) => updateSpec(i, { value: e.target.value })}
                        className={inputClass}
                        placeholder="e.g. Sheesham"
                        maxLength={120}
                        aria-label={`Spec ${i + 1} value`}
                      />
                      <button
                        type="button"
                        onClick={() => set("specs", form.specs.filter((_, j) => j !== i))}
                        className={iconBtn}
                        aria-label={`Remove spec ${i + 1}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ))}
                  {form.specs.length < MAX_SPECS && (
                    <AddRowButton onClick={() => set("specs", [...form.specs, { label: "", value: "" }])}>
                      Add spec
                    </AddRowButton>
                  )}
                </div>
              </div>
            </Section>
  );

  // The simple colours as tap-to-pick swatches (the names shoppers filter by). The
  // number on a picked one is its order: 1 is the main colour.
  const colorPicker = (
    <div role="group" aria-label="Colours" className="flex flex-wrap gap-1.5 sm:gap-2">
      {SIMPLE_COLORS.map((c) => {
        const order = form.colors.findIndex((x) => x.name === c.name);
        const on = order >= 0;
        // Two colours picked: the others wait until one is removed (Multicolour can
        // still replace them; a Multicolour pick is replaced by the next colour).
        const blocked = !on && colorsFull && c.name !== MULTICOLOUR && !form.colors.some((x) => x.name === MULTICOLOUR);
        return (
          <button
            key={c.name}
            type="button"
            aria-pressed={on}
            disabled={blocked}
            onClick={() => {
              hapticTick();
              toggleColor(c);
            }}
            onPointerDown={ripple}
            className={`relative inline-flex h-9 items-center gap-1.5 overflow-hidden rounded-md border pl-1.5 pr-2.5 text-xs transition-[color,background-color,border-color,opacity] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 ${
              on ? "border-primary bg-tint font-semibold text-ink" : "border-line bg-white font-medium text-ink hover:border-slate/35"
            }`}
          >
            <span
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full ring-1 ring-inset ring-ink/15"
              style={{ background: swatchBackground(c) }}
            >
              {on && (
                <span className={`text-[10px] font-bold tabular-nums ${isLightColor(c.hex) && c.name !== "Multicolour" ? "text-ink" : "text-white"}`}>
                  {order + 1}
                </span>
              )}
            </span>
            {c.name}
          </button>
        );
      })}
    </div>
  );

  const coloursSection = (
            <Section
              title="Colours"
              collapsible
              summary={
                form.colors.length ? (
                  <span className="flex items-center gap-1">
                    {form.colors.slice(0, 6).map((c, i) => (
                      <span
                        key={i}
                        className="h-3.5 w-3.5 rounded-full ring-1 ring-inset ring-ink/15"
                        style={{ background: swatchBackground(c) }}
                      />
                    ))}
                    <span className="ml-1">{form.colors.length}</span>
                  </span>
                ) : (
                  "None"
                )
              }
            >
              <p className="text-[11px] leading-snug text-slate">
                Tap 1 or 2 colours, main colour first (Multicolour for 3 or more). Shoppers filter your catalog by these.
              </p>
              {colorPicker}
              {/* Colours with their own names (added before, e.g. "Warm Cream"): kept and
                  editable. The store's filter groups each one under the closest simple colour. */}
              {form.colors.map((c, i) => isSimpleColor(c) ? null : (
                <div key={i} className="flex items-center gap-2">
                  <label
                    className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-md ring-1 ring-inset ring-ink/15 sm:h-9 sm:w-9"
                    style={{ backgroundColor: c.hex }}
                    title="Pick colour"
                  >
                    <input
                      type="color"
                      value={c.hex}
                      onChange={(e) => updateColor(i, { hex: e.target.value.toUpperCase() })}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      aria-label={`Colour ${i + 1} swatch`}
                    />
                  </label>
                  <input
                    value={c.name}
                    onChange={(e) => updateColor(i, { name: e.target.value })}
                    className={inputClass}
                    placeholder="Colour name, e.g. Teak Brown"
                    aria-label={`Colour ${i + 1} name`}
                  />
                  <span className="hidden w-16 shrink-0 font-mono text-[10px] uppercase text-slate sm:inline">{c.hex}</span>
                  <button
                    type="button"
                    onClick={() => set("colors", form.colors.filter((_, j) => j !== i))}
                    className={iconBtn}
                    aria-label={`Remove colour ${i + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ))}
              {!colorsFull && (
                <AddRowButton onClick={() => set("colors", [...form.colors, { name: "", hex: "#B87C4C" }])}>
                  Add a colour with its own name
                </AddRowButton>
              )}
            </Section>
  );

  const highlightsSection = (
            <Section
              title="Highlights"
              collapsible
              summary={filledHighlights ? `${filledHighlights} point${filledHighlights === 1 ? "" : "s"}` : "None"}
            >
              {form.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-4 shrink-0 text-right text-[10px] font-semibold tabular-nums text-slate">{i + 1}</span>
                  <input
                    value={h}
                    onChange={(e) => set("highlights", form.highlights.map((x, j) => (j === i ? e.target.value : x)))}
                    className={inputClass}
                    placeholder="e.g. Easy to clean"
                    aria-label={`Highlight ${i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => set("highlights", form.highlights.filter((_, j) => j !== i))}
                    className={iconBtn}
                    aria-label={`Remove highlight ${i + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ))}
              {form.highlights.length < 10 && (
                <AddRowButton onClick={() => set("highlights", [...form.highlights, ""])}>Add highlight</AddRowButton>
              )}
            </Section>
  );

  const reviewsSection = (
            <Section
              title="Reviews"
              collapsible
              summary={
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden />
                  {Number(form.rating || 0).toFixed(1)} · {form.reviewCount || 0} reviews
                </span>
              }
            >
              <div className="grid grid-cols-2 gap-3">
                <Field label="Rating (0 – 5)">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={5}
                    step={0.1}
                    value={form.rating}
                    onChange={(e) => set("rating", e.target.value)}
                    className={`${inputClass} tabular-nums`}
                    enterKeyHint="next"
                  />
                </Field>
                <Field label="Review count">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={form.reviewCount}
                    onChange={(e) => set("reviewCount", e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </Field>
              </div>
            </Section>
  );

  const editHeader = (
        <>
        {/* Header */}
        <header className="flex shrink-0 items-center gap-2 border-b border-line bg-white pl-4 pr-2 pt-[env(safe-area-inset-top)] sm:gap-3 sm:pr-3 sm:pt-0">
          <div className="min-w-0 flex-1 py-2.5">
            <p className="text-[10px] font-medium leading-none text-slate">
              {product ? "Edit product" : "New product"}
              {product && <span className="ml-1.5 hidden font-mono text-slate/70 sm:inline">#{product.id}</span>}
            </p>
            <h2 id="product-form-title" className="mt-1 truncate text-sm font-semibold leading-tight text-ink">
              {form.productName.trim() || (product ? "Untitled product" : "Untitled")}
            </h2>
          </div>

          {/* Visibility */}
          <label
            className="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-md border border-line px-2.5"
            title={form.isActive ? "Visible in the catalog" : "Saved, but customers won't see it"}
          >
            <span className={`text-[11px] font-semibold ${form.isActive ? "text-emerald-700" : "text-slate"}`}>
              {form.isActive ? "Published" : "Hidden"}
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={form.isActive}
              onChange={(e) => set("isActive", e.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="relative h-4 w-7 rounded-full bg-[#cfd4df] transition-colors peer-checked:bg-emerald-500 peer-focus-visible:ring-[3px] peer-focus-visible:ring-primary/25 after:absolute after:left-0.5 after:top-0.5 after:h-3 after:w-3 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-3"
            />
          </label>

          <button
            type="button"
            onClick={requestClose}
            disabled={saving}
            aria-label="Close"
            onPointerDown={ripple}
            className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full text-slate transition-colors hover:bg-ink/[0.05] hover:text-ink disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>
        </>
  );

  const editFooter = (
        <>
          {/* Footer */}
          <footer
            className={`shrink-0 border-t border-line bg-white px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-2.5 sm:px-4 sm:pb-2.5 ${footerAside}`}
          >
            {error && (
              <p
                role="alert"
                className="admin-fade-in mb-2 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <TriangleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden />
                {error}
              </p>
            )}
            <div className="flex items-center gap-2">
              {product && onDelete && (
                <Button
                  variant="danger-ghost"
                  onClick={() => onDelete(product)}
                  disabled={saving}
                  aria-label="Delete product"
                  size="touch-icon"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              )}
              <div className="flex flex-1 items-center gap-2 sm:ml-auto sm:flex-none">
                {dirty && !saving && (
                  <span className="hidden items-center gap-1.5 text-[10px] font-medium text-slate sm:inline-flex">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden />
                    Unsaved changes
                  </span>
                )}
                <Button size="touch" onClick={requestClose} disabled={saving} className="flex-1 sm:flex-none">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={saving}
                  disabled={uploading || imageSave.state === "saving" || (!!product && !dirty)}
                  size="touch"
                  className="flex-[2] sm:flex-none"
                >
                  {saving ? "Saving…" : uploading ? "Uploading…" : product ? "Save changes" : "Create product"}
                </Button>
              </div>
            </div>
          </footer>
        </>
  );

  /* ---------- Step-by-step "Add product" (new products) ---------- */

  const stepAnim = direction === "right" ? "admin-step-in-right" : "admin-step-in-left";
  const lastStep = WIZARD_STEPS.length - 1;
  const needsIdentity = detectTried && !detecting && !isCompleteFolder(form);
  const bigInput =
    "h-11 w-full rounded-md border border-line bg-white px-3.5 text-base text-ink transition-[border-color,box-shadow] sm:h-12 placeholder:text-slate/55 hover:border-slate/35 focus:border-primary focus:outline-none focus-visible:outline-none! focus:ring-[3px] focus:ring-primary/15";
  const bigLabel = "mb-1 block text-[11px] font-semibold text-ink sm:mb-1.5 sm:text-xs";

  // The AI's progress on the first photo.
  const aiStatus = detectNote?.kind === "ok" && form.productName.trim() ? (
    <div className="admin-fade-in flex items-start gap-2.5 rounded-md border border-emerald-600/20 bg-emerald-50/70 p-3 sm:gap-3 sm:p-3.5" role="status">
      <span className="admin-pop-check grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white text-emerald-600 sm:h-9 sm:w-9">
        <Zap className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">Filled in by AI</p>
        <p className="mt-0.5 truncate text-[13px] font-medium text-ink">{form.productName}</p>
        {form.categoryName && (
          <p className="mt-0.5 truncate text-[11px] text-slate">
            {categoryLabel(form.categoryName)}
            {form.subcategoryName && ` › ${subcategoryLabel(form.subcategoryName)}`}
          </p>
        )}
        <p className="mt-1.5 text-[11px] text-slate">You can check and change everything in the next steps.</p>
      </div>
    </div>
  ) : detectNote?.kind === "outside" ? (
    <div className="admin-fade-in flex items-start gap-2.5 rounded-md border border-amber-500/25 bg-amber-50 p-3 sm:gap-3 sm:p-3.5" role="status">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white text-amber-600 sm:h-9 sm:w-9">
        <Info className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">Not in your categories</p>
        <p className="mt-0.5 text-[11px] text-slate">{detectNote.text}</p>
      </div>
    </div>
  ) : detectNote?.kind === "error" ? (
    <div className="admin-fade-in flex items-start gap-2.5 rounded-md border border-amber-500/25 bg-amber-50 p-3 sm:gap-3 sm:p-3.5" role="status">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-white text-amber-600 sm:h-9 sm:w-9">
        <Info className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-ink">Couldn&apos;t read this photo</p>
        <p className="mt-0.5 text-[11px] text-slate">{detectNote.text} Fill in what it is below, then tap Upload on the photo.</p>
      </div>
    </div>
  ) : form.images.length === 0 ? (
    <p className="flex items-start gap-2 rounded-md bg-paper px-3 py-2.5 text-[10px] leading-relaxed text-slate sm:px-3.5 sm:py-3 sm:text-[11px]">
      <Zap className="mt-px h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
      Tip: a clear photo of the whole product on a plain background gives the best results.
    </p>
  ) : null;

  // Name, category and subcategory: step 2, or part of the one-screen review (where the
  // price sits right under the name).
  const nameField = (
          <label className="block">
            <span className={`${bigLabel} flex items-center`}>
              Product name<span className="text-primary">*</span>
              <AutoDetectedBadge show={isAutoFilled("productName")} />
            </span>
            <input
              value={form.productName}
              onChange={(e) => set("productName", e.target.value)}
              className={bigInput}
              placeholder="e.g. Jaipur Brass Pendant Light"
              maxLength={120}
              autoCapitalize="words"
              enterKeyHint="next"
            />
          </label>
  );
  const identityFields = (
    <>
          {categoryPickers}
          <div className="min-w-0">
            <span className={`${bigLabel} flex items-center`}>
              Colours
              <AutoDetectedBadge show={colorsFromPhoto} />
              <span className="ml-auto text-[11px] font-normal text-slate">1 or 2, main colour first</span>
            </span>
            {colorPicker}
          </div>
    </>
  );

  // Offer price and MRP: step 3, or part of the one-screen review.
  const priceFields = (
    <>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            <label className="block">
              <span className={bigLabel}>Offer price</span>
              <span className="relative block">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base text-slate">₹</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.price}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className={`${bigInput} pl-8 text-base font-semibold tabular-nums sm:text-[17px]`}
                  placeholder="0"
                  enterKeyHint="next"
                />
              </span>
            </label>
            <label className="block">
              <span className={bigLabel}>MRP</span>
              <span className="relative block">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base text-slate">₹</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={form.originalPrice}
                  onChange={(e) => setMrp(e.target.value)}
                  className={`${bigInput} pl-8 text-base tabular-nums sm:text-[17px]`}
                  placeholder="0"
                  enterKeyHint="done"
                />
              </span>
            </label>
          </div>
          <div
            aria-live="polite"
            className={`flex items-center gap-2 rounded-md px-3 py-2.5 text-xs sm:gap-2.5 sm:px-3.5 sm:py-3 sm:text-[13px] ${
              off > 0 ? "bg-emerald-50 text-emerald-800" : "bg-paper text-slate"
            }`}
          >
            <IndianRupee className="h-4 w-4 shrink-0" aria-hidden />
            {off > 0 ? (
              <span>
                Customers see <span className="font-bold">{off}% off</span>
                {mrpAuto && <span className="text-emerald-700/80">. We filled in the MRP; change it if you like.</span>}
              </span>
            ) : !form.price.trim() && !form.originalPrice.trim() ? (
              <span>No price: customers see no price and can ask on WhatsApp.</span>
            ) : (
              <span>Add an MRP above the offer price to show a discount.</span>
            )}
          </div>
    </>
  );

  const wizardSteps = (
    <>
      {/* Photos: kept mounted (just hidden) on later steps so uploads carry on. */}
      <div className={step === 0 ? `${stepAnim} flex flex-col gap-3 sm:gap-4` : "hidden"}>
        {imageManager}
        {/* Before the first photo: the owner can tell AI the category. Optional. */}
        {!detectTried && !detecting && !uploading && !form.images.length && (
          // Not <label>: it would re-open the dropdown when an option is clicked.
          <div className="min-w-0">
            <span id="upload-category-label" className={labelClass}>
              Category
              {form.categoryName ? (
                <button
                  type="button"
                  onClick={() => changeCategory("")}
                  className="ml-auto text-[11px] font-semibold text-primary hover:underline"
                >
                  Let AI choose
                </button>
              ) : (
                <span className="ml-auto text-[11px] font-normal text-slate">Optional</span>
              )}
            </span>
            <CategoryCombobox
              labelledBy="upload-category-label"
              value={form.categoryName}
              options={categoryOptions}
              suggestions={categorySuggestions}
              onChange={changeCategory}
              placeholder="Let AI choose"
              searchPlaceholder="Search or type a new category"
            />
            <p className="mt-1.5 text-[11px] leading-snug text-slate">
              {form.categoryName
                ? `AI reads the photo as ${categoryLabel(form.categoryName)} and fills in the rest.`
                : "Know the category? Choose it, and AI reads the photo as that kind of product."}
            </p>
          </div>
        )}
        {!quick && aiStatus}
        {step === 0 && needsIdentity && !quick && (
          <div className="admin-fade-in flex flex-col gap-3 rounded-md border border-line p-3 sm:gap-4 sm:p-4">
            <p className="text-xs font-semibold text-ink">What is this product?</p>
            <label className="block">
              <span className={bigLabel}>Product name</span>
              <input
                value={form.productName}
                onChange={(e) => set("productName", e.target.value)}
                className={bigInput}
                placeholder="e.g. Jaipur Brass Pendant Light"
                maxLength={120}
                autoCapitalize="words"
                enterKeyHint="next"
              />
            </label>
            {categoryPickers}
          </div>
        )}

        {/* AI recognised it: everything on one screen, ready to add. */}
        {quick && (
          <div className="admin-step-in-right mt-1 flex flex-col gap-4 border-t border-line pt-4 sm:gap-5 sm:pt-5">
            {redetectCard("ok", "Filled in from your photo", REDETECT_PROMPT)}
            {nameField}
            {/* The price, right under the name. */}
            <div className="flex flex-col gap-3 sm:gap-4">
              <p className="flex items-baseline gap-2 text-[13px] font-semibold text-ink sm:text-sm">
                Price <span className="text-[11px] font-normal text-slate">Optional</span>
              </p>
              {priceFields}
            </div>
            {identityFields}
          </div>
        )}
      </div>

      {step === 1 && (
        <div key="step-details" className={`${stepAnim} flex flex-col gap-4 sm:gap-5`}>
          {detectNote?.kind === "ok" && redetectCard("ok", "Filled in from your photo", REDETECT_PROMPT)}
          {detectNote?.kind === "outside" && redetectCard("outside", "Not in your categories", detectNote.text)}
          {/* Couldn't read the photo the first time: try again with a category. */}
          {detectNote?.kind === "error" &&
            form.images.length > 0 &&
            redetectCard("error", "Couldn't read this photo", "Re-detect reads it again. Choosing the category helps.")}
          {nameField}
          {identityFields}
        </div>
      )}

      {step === 2 && (
        <div key="step-price" className={`${stepAnim} flex flex-col gap-4 sm:gap-5`}>
          {priceFields}
        </div>
      )}
    </>
  );

  const wizardHeader = (
        <header className={`shrink-0 border-b border-line bg-white ${layout === "page" ? "pt-[env(safe-area-inset-top)] sm:pt-0" : ""}`}>
          <div className="flex h-12 items-center gap-1 px-1.5 sm:h-14">
            <button
              type="button"
              onClick={step > 0 && !created ? () => window.history.back() : requestClose}
              onPointerDown={ripple}
              disabled={saving}
              aria-label={step > 0 && !created ? "Back" : "Close"}
              className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-ink/[0.05] disabled:opacity-50"
            >
              {step > 0 && !created ? <ArrowLeft className="h-5 w-5" aria-hidden /> : <X className="h-5 w-5" aria-hidden />}
            </button>
            <h2 id="product-form-title" className="min-w-0 flex-1 truncate text-center text-sm font-semibold text-ink">
              {created ? "Product added" : "Add product"}
            </h2>
            {step > 0 && !created ? (
              <button
                type="button"
                onClick={requestClose}
                onPointerDown={ripple}
                disabled={saving}
                aria-label="Close"
                className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full text-slate transition-colors hover:bg-ink/[0.05] hover:text-ink disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            ) : (
              <span className="w-11" aria-hidden />
            )}
          </div>
          {!created && !quick && (
            <div className="px-4 pb-2.5 sm:px-6 sm:pb-3">
              <AuthProgress current={step} total={WIZARD_STEPS.length} label={WIZARD_STEPS[step].label} />
            </div>
          )}
        </header>
  );

  const wizardBody = created ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 overflow-y-auto bg-white px-5 py-8 text-center sm:gap-5 sm:px-6 sm:py-10">
            {created.mainImageUrl || created.images[0] ? (
              // The product's cover photo, with a tick on its corner.
              <span className="admin-pop-in relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                <img
                  src={created.mainImageUrl || created.images[0]}
                  alt={created.productName}
                  className="h-36 w-36 rounded-lg border border-line bg-paper object-cover sm:h-44 sm:w-44 shadow-[0_12px_32px_-16px_rgba(1,18,60,0.35)]"
                />
                <span className="admin-pop-check absolute -bottom-3 -right-3 grid h-11 w-11 place-items-center rounded-full bg-emerald-500 text-white ring-4 ring-white">
                  <Check className="h-6 w-6" strokeWidth={3} aria-hidden />
                </span>
              </span>
            ) : (
              <span className="admin-pop-check grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
                <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden />
              </span>
            )}
            <div className="admin-fade-in">
              <p className="text-[15px] font-bold text-ink sm:text-[17px]">{created.productName}</p>
              <p className="mt-1 text-[13px] text-slate">
                {created.isActive ? "is now in your catalog." : "is saved as hidden."}
              </p>
            </div>
            <div className="admin-fade-in flex w-full max-w-xs flex-col gap-2.5">
              <button type="button" onClick={onAddAnother ? startAnother : exit} onPointerDown={ripple} className={authButtonClass}>
                <Plus className="h-[18px] w-[18px]" aria-hidden />
                Add another product
              </button>
              {created.isActive && (
                <a
                  href={`${liveUrl}/product/${encodeURIComponent(created.id)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onPointerDown={ripple}
                  className={`${authSecondaryButtonClass} w-full`}
                >
                  View in catalog
                </a>
              )}
              <button type="button" onClick={exit} className="h-11 text-[13px] font-semibold text-slate hover:text-ink">
                Done
              </button>
            </div>
          </div>
  ) : (
          <div className="flex-1 overflow-y-auto bg-white px-4 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5">
            <div key={`title-${step}`} className={`${stepAnim} mb-4 sm:mb-5`}>
              <h3 className="text-[17px] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-lg">
                {quick ? "Review & add" : WIZARD_STEPS[step].title}
              </h3>
              {/* "Review & add" on phones: the title alone (the AI card below says the same). */}
              <p className={`mt-0.5 text-xs leading-relaxed text-slate sm:mt-1 sm:block sm:text-[13px] ${quick ? "hidden" : ""}`}>
                {quick ? "AI filled in the details from your photo. Check them, add a price if you like, and you're done." : WIZARD_STEPS[step].subtitle}
              </p>
            </div>
            {wizardSteps}
          </div>
  );

  const continueLabel =
    step === 0 && detecting
      ? "Reading photo…"
      : step === 0 && uploading
        ? "Uploading photos…"
        : step === lastStep || quick
          ? saving
            ? "Adding product…"
            : "Add product"
          : "Continue";

  const wizardFooter = created ? null : (
          <footer className={`shrink-0 border-t border-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 ${footerAside}`}>
            {error && (
              <p
                role="alert"
                className="admin-fade-in mb-3 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
              >
                <Info className="mt-px h-4 w-4 shrink-0" aria-hidden />
                {error}
              </p>
            )}
            <div className="flex gap-2.5">
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => window.history.back()}
                  onPointerDown={ripple}
                  disabled={saving}
                  aria-label="Back"
                  className={`${authSecondaryButtonClass} hidden w-12 shrink-0 px-0 sm:inline-flex`}
                >
                  <ArrowLeft className="h-[18px] w-[18px]" aria-hidden />
                </button>
              )}
              <button
                type="submit"
                onPointerDown={ripple}
                disabled={saving || (step === 0 && (uploading || detecting))}
                className={authButtonClass}
              >
                {(saving || (step === 0 && (uploading || detecting))) && <Spinner className="h-4 w-4" />}
                {continueLabel}
              </button>
            </div>
          </footer>
  );

  return (
    <div
      className={
        layout === "page"
          ? // Its own route: full screen on phones, a centred card on larger screens. Fixed to
            // the screen so the steps scroll inside it (page scrolling is locked while it's open).
            "fixed inset-0 z-40 flex flex-col bg-white sm:items-center sm:justify-center sm:bg-paper sm:p-6"
          : "admin-fade-in fixed inset-0 z-[100] flex justify-end bg-ink/40 backdrop-blur-[2px]"
      }
      onClick={(e) => {
        if (layout === "drawer" && e.target === e.currentTarget) requestClose();
      }}
    >
      <div
        ref={panelRef}
        role={layout === "page" ? "region" : "dialog"}
        aria-modal={layout === "page" ? undefined : true}
        aria-labelledby="product-form-title"
        tabIndex={-1}
        className={
          layout === "page"
            ? "admin-pop-in flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white focus:outline-none sm:h-[min(880px,100%)] sm:max-w-[560px] sm:flex-none sm:rounded-lg sm:border sm:border-line sm:shadow-[0_1px_2px_rgba(1,18,60,0.04),0_16px_40px_-20px_rgba(1,18,60,0.18)]"
            : `admin-slide-in flex h-full w-full flex-col shadow-2xl focus:outline-none sm:max-w-[640px] ${
                wizard ? "bg-white sm:max-w-[560px]" : "bg-paper"
              }`
        }
      >
        {bulkFiles ? (
          <BulkAddProducts
            files={bulkFiles}
            storeName={store.name}
            products={products}
            remaining={limitState(products.length, store.productLimit).remaining}
            onSave={onSave}
            onBack={() => setBulkFiles(null)}
            onClose={onClose}
            onAddMore={onAddAnother ?? (() => setBulkFiles(null))}
          />
        ) : (
        <>
        {wizard ? wizardHeader : editHeader}

        <form onSubmit={wizard ? handleWizardSubmit : handleSubmit} noValidate className="relative flex min-h-0 flex-1 flex-col">
          {wizard ? (
            wizardBody
          ) : (
            <div className="flex flex-1 flex-col overflow-y-auto bg-white sm:gap-2.5 sm:bg-paper sm:p-3">
              {mediaSection}
              {basicSection}
              {orgSection}
              {specsSection}
              {coloursSection}
              {highlightsSection}
              {reviewsSection}
            </div>
          )}
          {wizard ? wizardFooter : editFooter}
          {wizard && detecting && (
            <div
              role="status"
              aria-live="polite"
              className="admin-fade-in absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-white/90 px-8 sm:gap-5 text-center backdrop-blur-sm"
            >
              <span className="relative grid h-16 w-16 place-items-center sm:h-20 sm:w-20">
                <Spinner className="absolute inset-0 h-16 w-16 text-primary sm:h-20 sm:w-20" />
                <span className="grid h-11 w-11 place-items-center rounded-full bg-tint text-primary sm:h-14 sm:w-14">
                  <Zap className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
                </span>
              </span>
              <div className="max-w-xs">
                <p className="text-sm font-semibold text-ink sm:text-[15px]">Reading your photo…</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate sm:mt-1 sm:text-[13px]">
                  {ownerCategory(form)
                    ? `AI is reading it as ${categoryLabel(form.categoryName)} and finding the name and details. This takes a few seconds.`
                    : "AI is finding the name, category and details. This takes a few seconds."}
                </p>
              </div>
            </div>
          )}
        </form>
        </>
        )}
      </div>


      {redetectOpen && (
        <RedetectDialog
          categoryOptions={categoryOptions}
          categorySuggestions={categorySuggestions}
          busy={redetecting}
          error={redetectError}
          onDetect={redetect}
          onCancel={() => setRedetectOpen(false)}
        />
      )}

      {mismatch && (
        <CategoryMismatchDialog
          productName={mismatch.productName}
          productType={mismatch.productType}
          storeLabel={storeLabel}
          error={mismatchError}
          onUse={confirmMismatchCategory}
          onSkip={finishMismatch}
        >
          <div className="flex flex-col gap-3">
            {/* Not <label>: it would re-open the dropdown when an option is clicked. */}
            <div className="min-w-0">
              <span id="mismatch-category-label" className={labelClass}>
                Category<span className="text-primary" aria-hidden>*</span>
              </span>
              <CategoryCombobox
                labelledBy="mismatch-category-label"
                value={form.categoryName}
                options={categoryOptions}
                suggestions={categorySuggestions}
                onChange={(v, sub) => {
                  setMismatchError(null);
                  changeCategory(v, sub);
                }}
                placeholder="Choose or add a category"
                searchPlaceholder="Search or type a new category"
              />
            </div>
            <div className="min-w-0">
              <span id="mismatch-subcategory-label" className={labelClass}>
                Subcategory<span className="text-primary" aria-hidden>*</span>
              </span>
              <CategoryCombobox
                labelledBy="mismatch-subcategory-label"
                value={form.subcategoryName}
                options={subcategoryOptions}
                onChange={(v) => {
                  setMismatchError(null);
                  set("subcategoryName", v);
                }}
                placeholder={form.categoryName ? "Choose or add a subcategory" : "Choose a category first"}
                searchPlaceholder="Search or type a new subcategory"
                disabled={!form.categoryName}
              />
            </div>
          </div>
        </CategoryMismatchDialog>
      )}
    </div>
  );
}
