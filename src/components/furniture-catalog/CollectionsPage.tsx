'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { categoryLabel, sortCategoryNames, storeTypeLabel } from '@/lib/taxonomy';
import { categorySubPath } from './categoryPath';
import { ProductPlaceholder, WhatsAppIcon, useCatalog } from './shared';

// The welcome banner at the top of the Catalog tab: the store's cover photo (or a dark
// panel without one), with "Welcome to <store>", its tagline and a WhatsApp button.
// Phones: edge to edge under the header.
function WelcomeBanner() {
  const { store, products, whatsAppUrl, openWhatsApp } = useCatalog();
  const subtitle = store.tagline || storeTypeLabel(store.category, store.businessTypes);
  const cover = store.coverImage || products.find((p) => p.mainImageUrl)?.mainImageUrl || '';

  return (
    <section
      aria-label={`Welcome to ${store.name}`}
      className="relative col-span-2 -mx-3 -mt-2 overflow-hidden bg-neutral-900 md:col-span-4 md:mx-0 md:mt-0"
    >
      {cover && (
        <Image
          src={cover}
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 1280px) 1232px, 100vw"
          className="object-cover"
        />
      )}
      {/* Darker towards the bottom left, so the white text reads on any photo */}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10 md:bg-gradient-to-r md:from-black/75 md:via-black/35 md:to-transparent" />

      <div className="relative flex min-h-[200px] flex-col justify-end gap-3 p-4 md:min-h-[300px] md:max-w-xl md:justify-center md:p-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75 md:text-xs">Welcome to</p>
          <h1 className="mt-0.5 text-[22px] font-bold leading-tight text-white md:text-4xl">{store.name}</h1>
          {subtitle && <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-white/85 md:text-base">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={() => openWhatsApp(whatsAppUrl())}
          className="inline-flex h-10 w-fit items-center gap-2 bg-[#25D366] px-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-white transition-colors hover:bg-[#1fb855] md:h-11 md:text-[13px]"
        >
          <WhatsAppIcon className="h-4 w-4" />
          Chat with us
        </button>
      </div>
    </section>
  );
}

type CategoryCard = { category: string; subCategory: string; photo: string };

// One category: a photo, then its name. `wide`: it has the row to itself (the last of an
// odd number on phones), so the frame is landscape and shows the whole photo inside it.
function CategoryTile({ href, replace, card, wide }: {
  href: string;
  replace: boolean;
  card: CategoryCard;
  wide: boolean;
}) {
  return (
    <Link
      href={href}
      replace={replace}
      className={`group flex min-w-0 flex-col transition-transform active:scale-[0.98] ${wide ? 'col-span-2 md:col-span-1' : ''}`}
    >
      <span
        className={`relative block overflow-hidden bg-neutral-100 ${wide ? 'aspect-[2/1] md:aspect-square' : 'aspect-square'}`}
      >
        {card.photo && wide ? (
          // Full width on phones: the whole photo, centred, over a blurred copy of itself
          // that fills the sides (cropping it to the wide frame would cut off the product).
          // Desktop: a normal square tile.
          <>
            <Image
              src={card.photo}
              alt=""
              aria-hidden
              fill
              sizes="64px"
              className="scale-110 object-cover blur-xl brightness-95 md:hidden"
            />
            <Image
              src={card.photo}
              alt=""
              fill
              sizes="(min-width: 1024px) 300px, (min-width: 768px) 25vw, 50vw"
              className="object-contain transition-transform duration-500 ease-out group-hover:scale-105 md:object-cover"
            />
          </>
        ) : card.photo ? (
          <Image
            src={card.photo}
            alt=""
            fill
            sizes="(min-width: 1024px) 300px, (min-width: 768px) 25vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <ProductPlaceholder category={card.category} subCategory={card.subCategory} className="h-full w-full" />
        )}
      </span>
      <span className="mt-2 flex items-center gap-1">
        <span className="min-w-0 flex-1 truncate text-[14px] font-bold leading-tight text-neutral-900 md:text-[15px]">
          {categoryLabel(card.category)}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />
      </span>
    </Link>
  );
}

// The Catalog tab (the start page): the welcome banner, a "Browse our collections" heading, then one card per category on a
// plain white page (2 per row on phones, 4 on desktop). A tap opens the Products tab
// filtered to that category.
export default function CollectionsPage() {
  const { products, href, embedded, markFromCatalog } = useCatalog();

  const cards = useMemo<CategoryCard[]>(() => {
    const byCategory = new Map<string, CategoryCard>();
    for (const p of products) {
      if (!p.categoryName) continue;
      const photo = p.mainImageUrl || p.images[0] || '';
      const card = byCategory.get(p.categoryName);
      if (!card) byCategory.set(p.categoryName, { category: p.categoryName, subCategory: p.subcategoryName, photo });
      else if (!card.photo) card.photo = photo;
    }
    return sortCategoryNames(byCategory.keys()).map((name) => byCategory.get(name)!);
  }, [products]);

  if (!products.length) {
    return (
      <div className="border border-neutral-200 p-6 text-center md:mx-auto md:my-10 md:max-w-md">
        <p className="text-xs font-semibold text-neutral-800">No products yet.</p>
        <p className="mt-1 text-[11px] text-neutral-500">Check back soon, or message us on WhatsApp.</p>
      </div>
    );
  }

  // With an odd number of categories, the last card takes the full row on phones so no gap is left.
  const lastWide = cards.length % 2 === 1 ? cards[cards.length - 1].category : null;

  return (
    // A tap on any category is remembered, so the Products tab's back button returns here.
    <div
      onClickCapture={(e) => (e.target as HTMLElement).closest('a') && markFromCatalog()}
      className="grid grid-cols-2 gap-x-3 gap-y-6 pt-2 md:grid-cols-4 md:gap-x-5 md:gap-y-8 md:pt-0">
      <WelcomeBanner />
      <h2 className="col-span-2 -mb-2 pt-1 text-[17px] font-bold leading-tight text-neutral-900 md:col-span-4 md:-mb-3 md:text-xl">
        Browse our collections
      </h2>
      {cards.map((card) => (
        <CategoryTile
          key={card.category}
          href={href(categorySubPath(card.category))}
          replace={embedded}
          card={card}
          wide={card.category === lastWide}
        />
      ))}
    </div>
  );
}
