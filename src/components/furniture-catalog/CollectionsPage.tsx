'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { categoryLabel, sortCategoryNames } from '@/lib/taxonomy';
import { categorySubPath } from './categoryPath';
import { formatINR } from './data';
import { ProductPlaceholder, useCatalog } from './shared';

type CategoryCard = {
  category: string;
  subCategory: string;
  photo: string;
  /** The lowest price, or 0 when none is priced. */
  fromPrice: number;
  /** The biggest discount on any of its products, in percent. */
  maxOff: number;
};

// A discount smaller than this isn't worth a badge.
const MIN_BADGE_OFF = 5;

// One category: a square photo, then its name.
function CategoryTile({ href, replace, card }: { href: string; replace: boolean; card: CategoryCard }) {
  return (
    <Link href={href} replace={replace} className="group flex min-w-0 flex-col transition-transform active:scale-[0.98]">
      <span className="relative block aspect-square overflow-hidden bg-neutral-100">
        {card.photo ? (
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
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium leading-tight text-neutral-800 md:text-[17px]">
          {categoryLabel(card.category)}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
      {/* "From ₹8,999" and, in green, "Up to 25% off" (wraps under it on a narrow card). */}
      {card.fromPrice > 0 && (
        <span className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[11px] md:text-xs">
          <span className="text-neutral-500">From {formatINR(card.fromPrice)}</span>
          {card.maxOff >= MIN_BADGE_OFF && (
            <span className="font-semibold text-emerald-700">Up to {card.maxOff}% off</span>
          )}
        </span>
      )}
    </Link>
  );
}

// The Catalog tab (the start page): a "Browse our collections" heading, then one card per category on a
// plain white page (2 per row on phones, 4 on desktop). A tap opens the Products tab
// filtered to that category.
export default function CollectionsPage() {
  const { products, href, embedded, markFromCatalog } = useCatalog();

  const cards = useMemo<CategoryCard[]>(() => {
    const byCategory = new Map<string, CategoryCard>();
    for (const p of products) {
      if (!p.categoryName) continue;
      const photo = p.mainImageUrl || p.images[0] || '';
      let card = byCategory.get(p.categoryName);
      if (!card) {
        card = { category: p.categoryName, subCategory: p.subcategoryName, photo, fromPrice: 0, maxOff: 0 };
        byCategory.set(p.categoryName, card);
      } else if (!card.photo) card.photo = photo;
      if (p.price > 0) {
        card.fromPrice = card.fromPrice ? Math.min(card.fromPrice, p.price) : p.price;
        if (p.originalPrice > p.price) card.maxOff = Math.max(card.maxOff, Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100));
      }
    }
    return sortCategoryNames(byCategory.keys()).map((name) => byCategory.get(name)!);
  }, [products]);

  if (!products.length) {
    return (
      <div className="border border-neutral-200 p-6 text-center md:mx-auto md:my-10 md:max-w-md">
        <p className="text-[11px] font-semibold text-neutral-800">No products yet.</p>
        <p className="mt-1 text-[10px] text-neutral-500">Check back soon, or message us on WhatsApp.</p>
      </div>
    );
  }

  return (
    // A tap on any category is remembered, so the Products tab's back button returns here.
    <div
      onClickCapture={(e) => (e.target as HTMLElement).closest('a') && markFromCatalog()}
      className="grid grid-cols-2 gap-x-3 gap-y-6 pt-2 md:grid-cols-4 md:gap-x-5 md:gap-y-8 md:pt-0">
      <h2 className="col-span-2 -mb-2 pt-1 text-base font-bold leading-tight text-neutral-900 md:col-span-4 md:-mb-3 md:text-lg">
        Browse our collections
      </h2>
      {cards.map((card) => (
        <CategoryTile
          key={card.category}
          href={href(categorySubPath(card.category))}
          replace={embedded}
          card={card}
        />
      ))}
    </div>
  );
}
