"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Ruler,
  Share2,
  SlidersHorizontal,
  Star,
  Trees,
  Truck,
} from 'lucide-react';
import { specsOf, type CatalogProduct } from '@/lib/adminProducts';
import { categoryLabel, subcategoryLabel } from '@/lib/taxonomy';
import { TRUST_POINTS, WHATSAPP_MESSAGES, formatINR, hasPrice } from './data';
import ImageViewer, { rememberImageSize } from './ImageViewer';
import { storeUrlFor } from '@/lib/catalogDomain';
import {
  ProductVisual,
  SaveButton,
  WhatsAppIcon,
  productSubPath,
  useCatalog,
} from './shared';

const MAX_HIGHLIGHTS = 3;
const MAX_SIMILAR = 8;

// "Similar products" at the end of the page: a swipeable row of small cards. The same
// product type first, then the rest of its category, then anything else.
function SimilarProducts({ product }: { product: CatalogProduct }) {
  const { products, href, embedded } = useCatalog();
  const similar = useMemo(() => {
    const others = products.filter((p) => p.id !== product.id);
    const rank = (p: CatalogProduct) =>
      p.categoryName === product.categoryName
        ? product.subcategoryName && p.subcategoryName === product.subcategoryName
          ? 0
          : 1
        : 2;
    return others
      .map((p, i) => ({ p, i, r: rank(p) }))
      .sort((a, b) => a.r - b.r || a.i - b.i)
      .slice(0, MAX_SIMILAR)
      .map(({ p }) => p);
  }, [products, product]);

  if (!similar.length) return null;
  const sameKind = similar[0].categoryName === product.categoryName;

  return (
    <section aria-label="Similar products" className="-mx-4 border-t border-neutral-100 pt-4 md:mx-0 md:pt-6">
      <h2 className="px-4 text-[13px] font-bold text-[#111111] md:px-0 md:text-[15px]">
        {sameKind ? 'Similar products' : 'You may also like'}
      </h2>
      <ul className="mt-2.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1 no-scrollbar md:mt-3 md:gap-4 md:scroll-px-0 md:px-0">
        {similar.map((p) => {
          const photo = p.mainImageUrl || p.images[0];
          return (
            <li key={p.id} className="w-[38%] shrink-0 snap-start md:w-[calc((100%-5*1rem)/6)]">
              <Link href={href(productSubPath(p.id))} scroll={false} replace={embedded} className="group block">
                <span className="relative block aspect-square overflow-hidden bg-neutral-100">
                  {photo ? (
                    <Image src={photo} alt="" fill sizes="(min-width: 768px) 200px, 38vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <ProductVisual product={p} sizes="160px" />
                  )}
                </span>
                <span className="mt-1.5 line-clamp-1 text-[10px] font-medium text-neutral-600 md:text-[11px]">{p.productName}</span>
                {hasPrice(p) && (
                  <span className="block text-xs font-bold tabular-nums text-[#111111]">{formatINR(p.price)}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// The product page: a page of its own on phones and desktop, not a dialog. It covers the
// catalog (which stays mounted underneath), so "back" returns to the same tab and scroll
// position. Desktop: a top bar (back, where it sits, share), the photos on the left
// (they stay in view while the page scrolls), the details and the WhatsApp button on
// the right, then similar products across the full width.
export default function ProductDetail({ product }: { product: CatalogProduct }) {
  const { store, whatsAppUrl, closeProduct: goBack, onWhatsAppLinkClick } = useCatalog();

  const images = [...new Set([product.mainImageUrl, ...product.images].filter(Boolean))];
  const [activeImage, setActiveImage] = useState(0);
  // Index of the photo open in the full-screen viewer, or null when it's closed.
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);

  const discount =
    hasPrice(product) && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  // Short, scannable details — no paragraphs on a catalog page. Specs come in
  // between: Wood, Bulb, Width... whatever fits the product.
  const details = [
    { icon: Ruler, label: 'Size', value: product.dimensions },
    ...specsOf(product).map((spec) => ({
      icon: spec.label.toLowerCase() === 'wood' ? Trees : SlidersHorizontal,
      label: spec.label,
      value: spec.value,
    })),
    { icon: Truck, label: 'Delivery', value: product.stockStatus },
  ].filter((detail) => detail.value);
  const highlights = product.highlights.slice(0, MAX_HIGHLIGHTS);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // While the photo viewer is open, Escape closes the viewer (it listens itself).
      if (e.key === 'Escape' && viewerIndex === null) goBack();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.productName, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // Share sheet dismissed or clipboard blocked; nothing to do.
    }
  };

  const handleGalleryScroll = () => {
    const track = galleryRef.current;
    if (track?.clientWidth) setActiveImage(Math.round(track.scrollLeft / track.clientWidth));
  };

  // Keep the gallery on the viewer's photo, so closing shrinks back onto the right one.
  const syncGallery = (idx: number) => {
    const track = galleryRef.current;
    track?.scrollTo({ left: idx * track.clientWidth, behavior: 'instant' });
    setActiveImage(idx);
  };

  // Slides the gallery to a photo (the thumbnails and the desktop arrows).
  const showImage = (idx: number) => {
    const track = galleryRef.current;
    track?.scrollTo({ left: idx * track.clientWidth, behavior: 'smooth' });
  };

  // Desktop arrows (phones swipe). Wraps around at either end.
  const stepImage = (delta: number) => showImage((activeImage + delta + images.length) % images.length);

  // Keep the photo in view's thumbnail visible in the strip. Scrolls only the strip
  // sideways (scrollIntoView could also scroll the page).
  const thumbsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[activeImage] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    const left = thumb.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft) strip.scrollTo({ left: left - 16, behavior: 'smooth' });
    else if (left + thumb.offsetWidth > strip.scrollLeft + strip.clientWidth)
      strip.scrollTo({ left: left + thumb.offsetWidth - strip.clientWidth + 16, behavior: 'smooth' });
  }, [activeImage]);

  const iconButton =
    'flex h-8 w-8 md:h-10 md:w-10 items-center justify-center bg-white/85 backdrop-blur-sm text-neutral-800 shadow-sm active:scale-90 transition-transform hover:bg-white';
  const arrowButton =
    'absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center bg-white/90 text-neutral-800 shadow-md transition hover:bg-white active:scale-95 md:flex';

  // "Get best price": opens WhatsApp with the product's name, price and link.
  const whatsAppHref = whatsAppUrl(
    // The store's public address (the same on the server and in the browser).
    WHATSAPP_MESSAGES.product(store.name, product, `${storeUrlFor(store.slug)}${productSubPath(product.id)}`),
  );
  const whatsAppButton =
    'flex h-11 shrink-0 items-center justify-center gap-1.5 bg-[#25D366] px-5 text-[10px] font-semibold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#1fb855] md:h-12 md:flex-1 md:gap-2 md:text-[11px]';
  const saveButtonClass =
    'h-11 w-11 shrink-0 border border-neutral-200 bg-white hover:border-neutral-400 active:scale-90 md:h-12 md:w-12';

  return (
    // Starts right under the store's top bar (--catalog-header-bottom: its bottom edge on
    // screen), which stays in view above the page. Phones: a column with its own scroll
    // and a sticky footer. Desktop: the whole page scrolls under a sticky bar of its own.
    <div className="fixed inset-x-0 bottom-0 top-[var(--catalog-header-bottom,var(--catalog-header-h,0px))] z-50 flex flex-col bg-white md:block md:overflow-y-auto md:overscroll-contain">
      {/* Desktop top bar */}
      <header className="sticky top-0 z-20 hidden border-b border-neutral-200 bg-white/95 backdrop-blur md:block">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-6">
          <button
            type="button"
            onClick={goBack}
            className="-ml-2 inline-flex h-9 shrink-0 items-center gap-1.5 px-2 text-[13px] font-semibold text-neutral-800 transition-colors hover:bg-neutral-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back
          </button>
          <span className="h-5 w-px shrink-0 bg-neutral-200" aria-hidden />
          <p className="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-neutral-500">
            <span className="truncate">{categoryLabel(product.categoryName)}</span>
            {product.subcategoryName && (
              <>
                <ChevronRight className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">{subcategoryLabel(product.subcategoryName)}</span>
              </>
            )}
          </p>
          <button
            type="button"
            onClick={share}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 px-3 text-[13px] font-medium text-neutral-700 transition-colors hover:bg-neutral-100"
          >
            <Share2 className="h-4 w-4" aria-hidden />
            Share
          </button>
        </div>
      </header>

      <section
        aria-label={product.productName}
        className="fc-page-enter relative flex min-h-0 w-full flex-1 flex-col bg-white md:mx-auto md:block md:max-w-6xl md:px-6 md:py-8"
      >
        {/* One scrolling column on phones; on desktop the page itself scrolls. */}
        <div className="flex-1 overflow-y-auto overscroll-contain md:overflow-visible">
          {/* Desktop: photos | details. Its own grid, so the sticky photos stop at the end of
              the details instead of sliding over the similar products below. */}
          <div className="md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-start md:gap-x-10">
          {/* Photo gallery — swipe when there is more than one image; tap to open full screen.
              Capped at ~55% of the screen height so the name and price show without scrolling.
              Photos are contained (never cropped) on the light grey background. */}
          {/* Photos, then a strip of thumbnails when there's more than one. On desktop the
              two stay in view (sticky under the top bar) while the details scroll. */}
          <div className="md:sticky md:top-[5.5rem]">
          <div ref={heroRef} className="relative aspect-square max-h-[55svh] w-full bg-neutral-100 md:max-h-[70vh]">
            {images.length > 0 ? (
              <div
                ref={galleryRef}
                onScroll={handleGalleryScroll}
                className="flex h-full overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar"
              >
                {images.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setViewerIndex(idx)}
                    aria-label={`View photo ${idx + 1} of ${images.length} full screen`}
                    className="relative h-full w-full shrink-0 snap-center cursor-zoom-in"
                  >
                    <Image
                      src={src}
                      alt={idx === 0 ? product.productName : ''}
                      fill
                      sizes="(min-width: 768px) 560px, 100vw"
                      preload={idx === 0}
                      draggable={false}
                      onLoad={(e) => rememberImageSize(src, e.currentTarget)}
                      className="object-contain"
                    />
                  </button>
                ))}
              </div>
            ) : (
              <ProductVisual product={product} sizes="(min-width: 768px) 560px, 100vw" />
            )}

            {/* Phones: back and share over the photo (desktop has them in the top bar) */}
            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2.5 md:hidden">
              <button onClick={goBack} className={iconButton} aria-label="Back">
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button onClick={share} className={iconButton} aria-label="Share product">
                <Share2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </button>
            </div>

            {images.length > 1 && (
              <>
                <button type="button" onClick={() => stepImage(-1)} className={`${arrowButton} left-4`} aria-label="Previous photo">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button type="button" onClick={() => stepImage(1)} className={`${arrowButton} right-4`} aria-label="Next photo">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}

          </div>

          {images.length > 1 && (
            // Thumbnails: the photo in view has a dark outline; a tap slides to that photo.
            <div
              ref={thumbsRef}
              className="flex gap-2 overflow-x-auto px-4 pt-2.5 no-scrollbar md:px-0 md:pt-3"
            >
              {images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => showImage(idx)}
                  aria-label={`Show photo ${idx + 1} of ${images.length}`}
                  aria-current={idx === activeImage}
                  // The outline is drawn on ::after, over the photo (an inset ring on the
                  // button itself would sit under it).
                  className={`relative h-12 w-12 shrink-0 overflow-hidden bg-neutral-100 transition after:pointer-events-none after:absolute after:inset-0 after:ring-inset md:h-16 md:w-16 ${
                    idx === activeImage
                      ? 'after:ring-2 after:ring-neutral-900'
                      : 'opacity-70 after:ring-1 after:ring-neutral-200 hover:opacity-100'
                  }`}
                >
                  <Image src={src} alt="" fill sizes="64px" draggable={false} className="object-cover" />
                </button>
              ))}
            </div>
          )}
          </div>

          <div className="space-y-3.5 px-4 pt-3.5 pb-5 md:space-y-5 md:p-0">
            {/* Type, rating, name & price */}
            <div>
              <p className="flex min-w-0 items-center gap-1.5 text-[10px] font-medium text-neutral-500 md:text-[10px]">
                <span className="truncate font-semibold uppercase tracking-[0.06em] text-primary">
                  {product.subcategoryName ? subcategoryLabel(product.subcategoryName) : categoryLabel(product.categoryName)}
                </span>
                {product.rating > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <Star className="h-2.5 w-2.5 shrink-0 fill-amber-400 text-amber-400 md:h-3 md:w-3" />
                    <span className="font-semibold text-neutral-700">{product.rating}</span>
                    {product.reviewCount > 0 && <span>({product.reviewCount})</span>}
                  </>
                )}
              </p>
              <h1 className="mt-1 text-sm font-semibold leading-snug break-words text-[#111111] md:mt-2 md:text-[22px] md:font-bold md:leading-tight">
                {product.productName}
              </h1>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums md:mt-3">
                {hasPrice(product) && (
                  <span className="text-[17px] font-bold text-[#111111] md:text-[26px]">{formatINR(product.price)}</span>
                )}
                {discount > 0 && (
                  <>
                    <span className="text-[11px] text-neutral-400 line-through md:text-[13px]">{formatINR(product.originalPrice)}</span>
                    <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 md:px-2 md:text-[11px]">
                      {discount}% off
                    </span>
                  </>
                )}
              </p>
            </div>

            {/* Desktop has room for the description (phones keep to the short rows below) */}
            {product.description && (
              <p className="hidden whitespace-pre-line text-[13px] leading-relaxed text-neutral-600 md:block">
                {product.description}
              </p>
            )}

            {/* Key details — one short row each. Long values (sizes, fabric blends) wrap
                instead of being cut off on narrow phones. */}
            {details.length > 0 && (
              <dl className="divide-y divide-neutral-100 border border-neutral-200 bg-white px-3 md:px-4">
                {details.map(({ icon: Icon, label, value }, i) => (
                  <div key={`${label}-${i}`} className="flex items-start gap-2.5 py-2 text-[10px] leading-snug md:gap-3 md:py-2.5 md:text-xs">
                    <Icon className="mt-px h-3.5 w-3.5 shrink-0 text-neutral-500 md:h-4 md:w-4" />
                    <dt className="w-[72px] shrink-0 truncate text-neutral-500 md:w-24">{label}</dt>
                    <dd className="min-w-0 flex-1 break-words font-medium text-neutral-800">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {/* A few highlights, up to two lines each */}
            {highlights.length > 0 && (
              <ul className="space-y-1.5">
                {highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2 text-[10px] leading-snug text-neutral-700 md:text-xs">
                    <span className="mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-50">
                      <Check className="h-2 w-2 text-emerald-600" strokeWidth={3} />
                    </span>
                    <span className="line-clamp-2 min-w-0">{highlight}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Desktop: the main action sits with the details (phones have the sticky footer) */}
            <div className="hidden gap-3 md:flex">
              <a href={whatsAppHref} onClick={onWhatsAppLinkClick} target="_blank" rel="noopener noreferrer" className={whatsAppButton}>
                <WhatsAppIcon className="h-4 w-4" />
                Get best price
              </a>
              <SaveButton
                product={product}
                className={saveButtonClass}
                savedClassName="border-red-200 bg-red-50 hover:border-red-300"
                iconClassName="h-5 w-5"
              />
            </div>

            {/* Store promises (the demo's sample furniture promises) */}
            {store.isDemo && (
              <div className="grid grid-cols-3 gap-2 text-center">
                {TRUST_POINTS.map(({ icon: Icon, title }) => (
                  <div key={title} className="bg-neutral-100 px-1.5 py-2.5">
                    <Icon className="mx-auto h-4 w-4 text-neutral-600" />
                    <p className="mt-1 text-[10px] font-semibold leading-tight text-neutral-800">{title}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>

          {/* Similar products: after the details on phones, full width below on desktop */}
          <div className="px-4 pb-5 md:px-0 md:pb-0 md:pt-8">
            <SimilarProducts product={product} />
          </div>
        </div>

        {/* Phones: sticky footer with name & price on the left, WhatsApp and the save heart
            on the right. Flat buttons of one height with square corners. */}
        <div className="flex items-center gap-2 border-t border-neutral-200 bg-white px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
          <div className="min-w-0 flex-1 pr-1">
            <p className="truncate text-[10px] text-neutral-500">{product.productName}</p>
            <p className="flex min-w-0 items-baseline gap-1.5 tabular-nums">
              {hasPrice(product) && (
                <span className="shrink-0 text-sm font-bold leading-tight text-[#111111]">{formatINR(product.price)}</span>
              )}
              {discount > 0 && (
                <>
                  <span className="truncate text-[10px] text-neutral-400 line-through">{formatINR(product.originalPrice)}</span>
                  <span className="shrink-0 text-[10px] font-semibold text-emerald-700">{discount}% off</span>
                </>
              )}
            </p>
          </div>
          {/* The main action. Kept 44px tall: the main tap target on the page. Saving is the
              heart to its right. */}
          <a href={whatsAppHref} onClick={onWhatsAppLinkClick} target="_blank" rel="noopener noreferrer" className={whatsAppButton}>
            <WhatsAppIcon className="h-4 w-4" />
            Get best price
          </a>
          <SaveButton
            product={product}
            className={saveButtonClass}
            savedClassName="border-red-200 bg-red-50 hover:border-red-300"
            iconClassName="h-5 w-5"
          />
        </div>
      </section>

      {/* Full-screen photos: in <body>, so the store's top bar (above this page) can't
          cover them. The wrapper brings the catalog's styles along. */}
      {viewerIndex !== null &&
        createPortal(
          <div className="furniture-catalog">
            <ImageViewer
              images={images}
              alt={product.productName}
              startIndex={viewerIndex}
              getOriginRect={() => heroRef.current?.getBoundingClientRect() ?? null}
              onIndexChange={syncGallery}
              onClose={() => setViewerIndex(null)}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
