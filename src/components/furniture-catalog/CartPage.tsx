"use client";

import Link from 'next/link';
import { ArrowRight, ShoppingCart, Trash2 } from 'lucide-react';
import { discountPercent } from '@/lib/adminProducts';
import { categoryLabel, subcategoryLabel } from '@/lib/taxonomy';
import { PRICE_ON_REQUEST, WHATSAPP_MESSAGES, formatINR, formatPrice, hasPrice } from './data';
import { ProductVisual, WhatsAppIcon, productSubPath, useCatalog } from './shared';

// Flat, bordered panels with barely-rounded corners (matches the product page footer).
// On desktop they also get the soft shadow of the catalog's section panels.
const panel = 'rounded-md border border-neutral-200 bg-white md:rounded-lg md:shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.04)]';

// The Cart tab (/app/catalog/furniture/cart): the products the shopper added, a price
// breakdown and one WhatsApp button that asks the store for its best price on everything.
export default function CartPage({ onBrowse }: { onBrowse: () => void }) {
  const {
    store,
    whatsAppUrl,
    products,
    href,
    embedded,
    cart,
    removeFromCart,
    clearCart,
    markInAppNavigation,
    onWhatsAppLinkClick,
  } = useCatalog();

  // Products can be unpublished while they sit in a cart; those are skipped.
  const items = cart.flatMap((id) => products.find((p) => p.id === id) ?? []);
  const itemCount = items.length;
  const itemsLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  // Products without a price (price on request) are left out of the totals.
  const priced = items.filter(hasPrice);
  const onRequest = itemCount - priced.length;
  const pricedLabel = `${priced.length} ${priced.length === 1 ? 'item' : 'items'}`;
  const mrpTotal = priced.reduce((sum, p) => sum + Math.max(p.originalPrice, p.price), 0);
  const total = priced.reduce((sum, p) => sum + p.price, 0);
  const savings = mrpTotal - total;

  if (items.length === 0) {
    return (
      <div className={`${panel} my-6 space-y-3 px-6 py-10 text-center md:mx-auto md:my-12 md:max-w-md`}>
        <ShoppingCart className="mx-auto h-8 w-8 text-neutral-300" strokeWidth={1.5} />
        <h2 className="text-sm font-semibold text-[#111111]">Your cart is empty</h2>
        <p className="mx-auto max-w-xs text-xs leading-relaxed text-neutral-500">
          Open any product and tap Add to cart. Then ask for the best price on everything in one WhatsApp message.
        </p>
        <button
          onClick={onBrowse}
          className="mt-1 h-10 rounded-[4px] bg-[#111111] px-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#2b2b2b]"
        >
          Browse catalog
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-1 md:space-y-5 md:pt-2">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-semibold text-[#111111] md:text-2xl md:font-bold">
          Cart <span className="text-xs font-normal text-neutral-500 md:text-sm">· {itemsLabel}</span>
        </h2>
        <button
          onClick={clearCart}
          className="text-[11px] font-medium uppercase tracking-[0.06em] text-neutral-500 transition-colors hover:text-red-600"
        >
          Clear all
        </button>
      </div>

      {/* Phones: one column, with the WhatsApp button sticking above the tab bar.
          Desktop: items on the left, the price summary pinned on the right.
          (`contents` keeps the button's sticky range the whole cart on phones.) */}
      <div className="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-start md:gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Items — one panel, rows split by hairlines */}
      <ul className={`${panel} divide-y divide-neutral-100`}>
        {items.map((product) => {
          const off = discountPercent(product.price, product.originalPrice);
          return (
            <li key={product.id} className="flex items-center gap-3 p-3 md:gap-4 md:p-4">
              <Link
                href={href(productSubPath(product.id))}
                scroll={false}
                replace={embedded}
                onClick={markInAppNavigation}
                className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[4px] bg-neutral-100 md:h-24 md:w-24"
                aria-label={product.productName}
              >
                <ProductVisual product={product} sizes="96px" />
              </Link>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-medium uppercase tracking-[0.06em] text-neutral-500">
                  {product.subcategoryName ? subcategoryLabel(product.subcategoryName) : categoryLabel(product.categoryName)}
                </p>
                <h3 className="mt-0.5 line-clamp-2 text-[13px] font-medium leading-snug text-[#111111] md:text-sm">
                  {product.productName}
                </h3>
                <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
                  <span className="text-sm font-semibold text-[#111111] md:text-[15px]">{formatPrice(product.price)}</span>
                  {off > 0 && (
                    <>
                      <span className="text-[11px] text-neutral-400 line-through">{formatINR(product.originalPrice)}</span>
                      <span className="text-[11px] font-semibold text-emerald-700">{off}% off</span>
                    </>
                  )}
                </p>
              </div>

              <button
                onClick={() => removeFromCart(product.id)}
                aria-label={`Remove ${product.productName}`}
                title="Remove"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 md:h-10 md:w-10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="contents md:sticky md:top-[calc(var(--catalog-header-h,0px)+1.25rem)] md:flex md:flex-col md:gap-3">
      {/* Price breakdown */}
      <section aria-label="Price details" className={`${panel} p-3.5 md:p-5`}>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Price details</h3>
        <dl className="mt-3 space-y-2 text-[13px] tabular-nums">
          {priced.length > 0 && (
            <div className="flex justify-between text-neutral-600">
              <dt>Price ({pricedLabel})</dt>
              <dd>{formatINR(mrpTotal)}</dd>
            </div>
          )}
          {onRequest > 0 && (
            <div className="flex justify-between text-neutral-600">
              <dt>{PRICE_ON_REQUEST}</dt>
              <dd>
                {onRequest} {onRequest === 1 ? 'item' : 'items'}
              </dd>
            </div>
          )}
          {savings > 0 && (
            <div className="flex justify-between text-neutral-600">
              <dt>Discount</dt>
              <dd className="text-emerald-700">− {formatINR(savings)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-neutral-200 pt-2.5 text-[15px] font-semibold text-[#111111]">
            <dt>{onRequest > 0 && total > 0 ? 'Listed total' : 'Total amount'}</dt>
            <dd>{formatPrice(total)}</dd>
          </div>
        </dl>
        {savings > 0 && (
          <p className="mt-3 rounded-[4px] bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            You save {formatINR(savings)} on listed prices
          </p>
        )}
      </section>

      {/* Best-price button — stays visible above the bottom navigation (phones) */}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 md:static">
        <a
          href={whatsAppUrl(WHATSAPP_MESSAGES.cartEnquiry(store.name, items, total))}
          onClick={onWhatsAppLinkClick}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-between gap-3 rounded-[4px] bg-[#25D366] px-4 text-white shadow-[0_4px_12px_-4px_rgba(0,0,0,0.25)] transition-colors hover:bg-[#1fb855]"
        >
          <span className="leading-tight tabular-nums">
            <span className={`block font-bold ${total > 0 ? 'text-[15px]' : 'text-[13px]'}`}>{formatPrice(total)}</span>
            <span className="block text-[10px] text-white/85">{itemsLabel}</span>
          </span>
          <span className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em]">
            <WhatsAppIcon className="h-4 w-4" />
            Get Best Price
            <ArrowRight className="h-4 w-4" />
          </span>
        </a>
      </div>
      </div>
      </div>
    </div>
  );
}
