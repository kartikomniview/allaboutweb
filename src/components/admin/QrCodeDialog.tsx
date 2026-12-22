"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Download, Printer, Share2, Store, X } from "lucide-react";
import CategoryIcon from "@/components/CategoryIcon";
import { scopeSubPath } from "@/components/furniture-catalog/shareLinks";
import type { Product } from "@/lib/adminProducts";
import { categoryLabel } from "@/lib/taxonomy";
import { authSecondaryButtonClass } from "./AuthLayout";
import { useOverlay } from "./ecatalog/useOverlay";
import { hapticTick, ripple } from "./ripple";
import { Skeleton } from "./ui";
import { drawPoster, posterBlob, posterFileName } from "./storeQr";

export type QrCategory = { name: string; cover?: Product };

type Poster = { key: string; url: string; file: File; canShareFile: boolean };

// The store's QR code as a ready-to-print poster: for the whole store or one category.
// Download it, share it (as a picture) or print it for the shop counter, visiting cards
// and bills. A bottom sheet on phones, a centred card on desktop.
export default function QrCodeDialog({
  storeName,
  slug,
  liveUrl,
  categories,
  onDone,
  onClose,
}: {
  storeName: string;
  slug: string;
  /** The store's live catalog, e.g. https://demostore.catalog24.in */
  liveUrl: string;
  /** Categories with published products, in display order. */
  categories: QrCategory[];
  /** Called once the poster was downloaded, shared or printed. */
  onDone?: () => void;
  onClose: () => void;
}) {
  const panelRef = useOverlay<HTMLDivElement>(onClose);
  const [category, setCategory] = useState("");
  const [made, setMade] = useState<Poster | null>(null);
  const [failedKey, setFailedKey] = useState("");
  const [saved, setSaved] = useState(false);

  const url = new URL(category ? scopeSubPath({ kind: "category", category }) || "/" : "/", liveUrl).toString();
  const what = category ? categoryLabel(category) : "catalog";
  const fileName = posterFileName(slug, category ? categoryLabel(category) : undefined);
  // The poster for the current choice (a poster still showing an earlier choice is hidden).
  const key = `${url}|${what}|${storeName}`;
  const poster = made?.key === key ? made : null;
  const failed = failedKey === key;

  // Draws the poster again whenever the choice changes.
  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    drawPoster({ storeName, url, what })
      .then(posterBlob)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        const file = new File([blob], fileName, { type: "image/png" });
        const canShareFile = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
        setMade({ key, url: objectUrl, file, canShareFile });
      })
      .catch(() => !cancelled && setFailedKey(key));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [key, storeName, url, what, fileName]);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(timer);
  }, [saved]);

  const choose = (name: string) => {
    hapticTick();
    setCategory(name);
  };

  const share = async () => {
    if (!poster) return;
    try {
      await navigator.share({
        files: [poster.file],
        title: `${storeName} QR code`,
        text: `Scan to see our ${what}: ${url}`,
      });
      onDone?.();
    } catch {
      // Closed, or the app refused the picture: nothing to do.
    }
  };

  // Desktop: a small window with just the poster, sized for one page.
  const print = () => {
    if (!poster) return;
    const win = window.open("", "_blank", "width=640,height=820");
    if (!win) return;
    const img = win.document.createElement("img");
    img.src = poster.url;
    img.alt = `${storeName} QR code`;
    img.style.cssText = "display:block;width:100%;max-width:560px;margin:0 auto";
    img.onload = () => {
      win.focus();
      win.print();
    };
    win.document.title = `${storeName} QR code`;
    win.document.body.style.margin = "24px";
    win.document.body.appendChild(img);
    onDone?.();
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
        aria-labelledby="qr-code-title"
        tabIndex={-1}
        className="admin-pop-in flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-lg bg-white shadow-2xl focus:outline-none sm:max-h-[90dvh] sm:max-w-[440px] sm:rounded-lg"
      >
        <span className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden />

        <header className="flex shrink-0 items-center gap-1 py-1 pl-4 pr-2 sm:pl-6 sm:pt-2">
          <div className="min-w-0 flex-1">
            <h2 id="qr-code-title" className="truncate text-base font-bold tracking-[-0.01em] text-ink">
              Your QR code
            </h2>
            <p className="truncate text-xs text-slate">Customers scan it to open your store</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            onPointerDown={ripple}
            aria-label="Close"
            className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full text-ink transition-colors hover:bg-ink/[0.05]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto pb-3">
          {/* Whole store, or one category */}
          {categories.length > 0 && (
            <div role="radiogroup" aria-label="QR code for" className="no-scrollbar flex gap-1.5 overflow-x-auto px-4 py-1.5 sm:px-6">
              <Chip selected={!category} onClick={() => choose("")} icon={<Store className="h-3.5 w-3.5" aria-hidden />}>
                Whole store
              </Chip>
              {categories.map((c) => (
                <Chip
                  key={c.name}
                  selected={category === c.name}
                  onClick={() => choose(c.name)}
                  icon={
                    c.cover?.mainImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.cover.mainImageUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <CategoryIcon category={c.name} className="h-3.5 w-3.5" aria-hidden />
                    )
                  }
                >
                  {categoryLabel(c.name)}
                </Chip>
              ))}
            </div>
          )}

          {/* The poster */}
          <div className="px-4 pt-2 sm:px-6">
            <div className="mx-auto aspect-[3/4] w-full max-w-[min(100%,46dvh)] overflow-hidden rounded-md bg-paper shadow-[0_6px_24px_-10px_rgba(1,18,60,0.35)] ring-1 ring-ink/[0.06]">
              {poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={poster.url}
                  src={poster.url}
                  alt={`QR code poster: scan to see ${storeName}'s ${what}`}
                  className="admin-fade-in h-full w-full object-contain"
                />
              ) : failed ? (
                <p className="grid h-full place-items-center px-6 text-center text-[13px] text-slate">
                  We couldn&apos;t make the QR code. Please try again.
                </p>
              ) : (
                <Skeleton className="h-full w-full rounded-none" />
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-slate">
              Put it on your counter, visiting cards and bills.
            </p>
          </div>
        </div>

        <footer className="flex shrink-0 gap-2 border-t border-line bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-6 sm:pb-5">
          <a
            href={poster?.url}
            download={fileName}
            aria-disabled={!poster}
            onPointerDown={ripple}
            onClick={(e) => {
              if (!poster) return e.preventDefault();
              setSaved(true);
              onDone?.();
            }}
            className={`relative flex h-12 min-w-0 flex-1 select-none items-center justify-center gap-2 overflow-hidden rounded-md bg-button text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-button-hover active:scale-[0.98] ${
              poster ? "" : "pointer-events-none opacity-50"
            }`}
          >
            {saved ? (
              <Check className="admin-pop-check h-[18px] w-[18px]" strokeWidth={2.5} aria-hidden />
            ) : (
              <Download className="h-[18px] w-[18px]" aria-hidden />
            )}
            <span aria-live="polite">{saved ? "Downloaded" : "Download"}</span>
          </a>
          {poster?.canShareFile && (
            <button
              type="button"
              onClick={share}
              onPointerDown={ripple}
              className={`${authSecondaryButtonClass} shrink-0 px-4!`}
            >
              <Share2 className="h-[18px] w-[18px]" aria-hidden />
              <span className="text-[13px]">Share</span>
            </button>
          )}
          <button
            type="button"
            onClick={print}
            onPointerDown={ripple}
            disabled={!poster}
            aria-label="Print"
            title="Print"
            className={`${authSecondaryButtonClass} hidden w-12 shrink-0 px-0! sm:inline-flex`}
          >
            <Printer className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </footer>
      </div>
    </div>
  );
}

// A choice chip with a small round picture, orange when on.
function Chip({
  selected,
  onClick,
  icon,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border pl-1.5 pr-3 text-xs transition-[background-color,border-color,transform] duration-150 after:absolute after:inset-x-0 after:-inset-y-1 active:scale-[0.96] ${
        selected
          ? "border-primary bg-tint/60 font-semibold text-ink ring-1 ring-inset ring-primary"
          : "border-line bg-white font-medium text-ink hover:border-slate/40"
      }`}
    >
      <span className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-full bg-paper text-slate ring-1 ring-inset ring-ink/[0.08]">
        {icon}
      </span>
      {children}
    </button>
  );
}
