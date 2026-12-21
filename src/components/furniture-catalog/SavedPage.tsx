"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Heart, Trash2 } from 'lucide-react';
import { discountPercent, type CatalogProduct } from '@/lib/adminProducts';
import { storeUrlFor } from '@/lib/catalogDomain';
import { categoryLabel, subcategoryLabel } from '@/lib/taxonomy';
import { WHATSAPP_MESSAGES, formatINR, formatPrice } from './data';
import { ProductVisual, WhatsAppIcon, productSubPath, useCatalog } from './shared';

// Flat, bordered panels with square corners (matches Contact).
// On desktop they also get the soft shadow of the catalog's section panels.
const panel = 'border border-neutral-200 bg-white md:shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.04)]';
// Square, dark when ticked (the browser's own box, tinted).
const checkbox = 'h-4 w-4 shrink-0 cursor-pointer accent-neutral-900';

// The Saved tab (/saved): the shopper's wishlist. Each item has its own actions (ask for
// its best price on WhatsApp, remove it). Ticking items, or "Select all", brings up a bar
// that does the same for all of them at once: one WhatsApp message with the whole list.
export default function SavedPage({ onBrowse }: { onBrowse: () => void }) {
  const {
    store,
    whatsAppUrl,
    products,
    href,
    embedded,
    saved,
    removeSaved,
    clearSaved,
    markInAppNavigation,
    onWhatsAppLinkClick,
  } = useCatalog();
  const [ticked, setTicked] = useState<string[]>([]);

  // Products can be unpublished while they sit in the list; those are skipped.
  const items = saved.flatMap((id) => products.find((p) => p.id === id) ?? []);
  const itemsLabel = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;
  // Only items still in the list count as ticked (one may have been removed since).
  const selected = items.filter((p) => ticked.includes(p.id));
  const allTicked = items.length > 0 && selected.length === items.length;

  const toggle = (id: string) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
  const toggleAll = () => setTicked(allTicked ? [] : items.map((p) => p.id));
  const remove = (ids: string[]) => {
    removeSaved(ids);
    setTicked((t) => t.filter((x) => !ids.includes(x)));
  };

  // One product's "best price" message, with the link to its page.
  const productMessage = (p: CatalogProduct) =>
    WHATSAPP_MESSAGES.product(store.name, p, `${storeUrlFor(store.slug)}${productSubPath(p.id)}`);

  if (items.length === 0) {
    return (
      <div className={`${panel} my-6 space-y-3 px-6 py-10 text-center md:mx-auto md:my-12 md:max-w-md`}>
        <Heart className="mx-auto h-8 w-8 text-neutral-300" strokeWidth={1.5} />
        <h2 className="text-[13px] font-semibold text-[#111111]">No saved items yet</h2>
        <p className="mx-auto max-w-xs text-[11px] leading-relaxed text-neutral-500">
          Open any product and tap the heart to save it here. Then ask for the best price on WhatsApp.
        </p>
        <button
          onClick={onBrowse}
          className="mt-1 h-10 bg-[#111111] px-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#2b2b2b]"
        >
          Browse catalog
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-1 md:space-y-4 md:pt-2">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-semibold text-[#111111] md:text-[22px] md:font-bold">
          Saved <span className="text-[11px] font-normal text-neutral-500 md:text-[13px]">· {itemsLabel(items.length)}</span>
        </h2>
        <button
          onClick={() => {
            clearSaved();
            setTicked([]);
          }}
          className="text-[10px] font-medium uppercase tracking-[0.06em] text-neutral-500 transition-colors hover:text-red-600"
        >
          Clear all
        </button>
      </div>

      {/* Select all */}
      <label className={`${panel} flex cursor-pointer items-center gap-3 px-3 py-2.5 md:px-4`}>
        <input type="checkbox" checked={allTicked} onChange={toggleAll} className={checkbox} />
        <span className="flex-1 text-xs font-medium text-[#111111]">Select all</span>
        {selected.length > 0 && <span className="text-[11px] text-neutral-500">{selected.length} selected</span>}
      </label>

      {/* Items — one panel with hairlines on phones; separate cards in two or three columns on desktop */}
      <ul className={`${panel} divide-y divide-neutral-100 md:grid md:grid-cols-2 md:gap-3 md:divide-y-0 md:border-0 md:bg-transparent md:shadow-none xl:grid-cols-3`}>
        {items.map((product) => {
          const off = discountPercent(product.price, product.originalPrice);
          const isTicked = ticked.includes(product.id);
          return (
            <li
              key={product.id}
              className={`flex items-start gap-2.5 p-2 transition-colors md:gap-3 md:border md:p-2.5 md:shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.04)] ${
                isTicked ? 'bg-neutral-50 md:border-neutral-900' : 'md:border-neutral-200 md:bg-white'
              }`}
            >
              {/* Photo with the checkbox on its top-left corner, so the photo gets the row's full left side */}
              <div className="relative shrink-0">
                <Link
                  href={href(productSubPath(product.id))}
                  scroll={false}
                  replace={embedded}
                  onClick={markInAppNavigation}
                  className="relative block h-36 w-36 overflow-hidden bg-neutral-100 min-[400px]:h-40 min-[400px]:w-40 md:h-44 md:w-44"
                  aria-label={product.productName}
                >
                  <ProductVisual product={product} sizes="176px" />
                </Link>
                <label className="absolute left-0 top-0 flex h-9 w-9 cursor-pointer items-start justify-start p-1.5">
                  <span className="flex h-6 w-6 items-center justify-center bg-white/90 shadow-[0_1px_3px_rgba(0,0,0,0.18)] backdrop-blur-sm">
                    <input
                      type="checkbox"
                      checked={isTicked}
                      onChange={() => toggle(product.id)}
                      aria-label={`Select ${product.productName}`}
                      className={checkbox}
                    />
                  </span>
                </label>
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                  {product.subcategoryName ? subcategoryLabel(product.subcategoryName) : categoryLabel(product.categoryName)}
                </p>
                <h3 className="mt-0.5 truncate text-xs font-medium leading-snug text-[#111111]" title={product.productName}>
                  {product.productName}
                </h3>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
                  <span className="text-[13px] font-semibold text-[#111111]">{formatPrice(product.price)}</span>
                  {off > 0 && (
                    <>
                      <span className="text-[10px] text-neutral-400 line-through">{formatINR(product.originalPrice)}</span>
                      <span className="text-[10px] font-semibold text-emerald-700">{off}% off</span>
                    </>
                  )}
                </p>

                {/* This item's actions */}
                <div className="mt-2.5 flex items-center gap-2">
                  <a
                    href={whatsAppUrl(productMessage(product))}
                    onClick={onWhatsAppLinkClick}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap border border-[#25D366] px-2 text-[10px] font-semibold uppercase tracking-[0.02em] text-[#128C4A] transition-colors hover:bg-[#25D366]/10 sm:px-2.5 sm:tracking-[0.04em]"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    Get best price
                  </a>
                  <button
                    type="button"
                    onClick={() => remove([product.id])}
                    aria-label={`Remove ${product.productName} from saved`}
                    title="Remove"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Ticked items: one action for all of them. Stays above the bottom navigation (phones). */}
      {selected.length > 0 && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex items-center gap-2 border border-neutral-200 bg-white p-2 shadow-[0_4px_16px_-6px_rgba(0,0,0,0.25)] animate-in fade-in slide-in-from-bottom-2 duration-200 md:bottom-4">
          <button
            type="button"
            onClick={() => remove(selected.map((p) => p.id))}
            aria-label={`Remove ${itemsLabel(selected.length)} from saved`}
            title="Remove"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-neutral-600 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
          <a
            href={whatsAppUrl(
              selected.length === 1 ? productMessage(selected[0]) : WHATSAPP_MESSAGES.savedList(store.name, selected),
            )}
            onClick={onWhatsAppLinkClick}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap bg-[#25D366] px-3 text-[11px] font-semibold uppercase tracking-[0.03em] text-white transition-colors hover:bg-[#1fb855] sm:px-4 sm:tracking-[0.06em]"
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0" />
            <span className="truncate">Get best price · {itemsLabel(selected.length)}</span>
          </a>
        </div>
      )}
    </div>
  );
}
