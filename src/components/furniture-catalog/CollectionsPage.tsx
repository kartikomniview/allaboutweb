'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { categoryLabel, sortCategoryNames } from '@/lib/taxonomy';
import { categorySubPath } from './categoryPath';
import { ProductPlaceholder, useCatalog } from './shared';
import { tapRipple } from './tapRipple';

type CategoryCard = {
  category: string;
  subCategory: string;
  photo: string;
  /** The biggest discount on any of its products, in percent. */
  maxOff: number;
};

// A discount smaller than this isn't worth a badge.
const MIN_BADGE_OFF = 5;

// One category, as a framed tile (product cards have no frame, so it reads as a
// collection): a light grey card with the photo inset, then the name and its best offer.
function CategoryTile({ href, replace, card }: { href: string; replace: boolean; card: CategoryCard }) {
  return (
    <Link
      href={href}
      replace={replace}
      onPointerDown={tapRipple}
      className="group relative flex min-w-0 flex-col overflow-hidden bg-neutral-100 p-1.5 transition-[background-color,transform] duration-150 hover:bg-neutral-200/70 active:scale-[0.97] md:p-2">
      <span className="relative block aspect-square overflow-hidden bg-white">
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
      <span className="flex items-center gap-1 px-1 pb-1 pt-2 md:px-1.5 md:pt-2.5">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold leading-tight text-neutral-900 md:text-[15px]">
            {categoryLabel(card.category)}
          </span>
          {card.maxOff >= MIN_BADGE_OFF && (
            <span className="mt-0.5 block truncate text-[11px] font-medium text-emerald-700 md:text-xs">
              Up to {card.maxOff}% off
            </span>
          )}
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-900"
          aria-hidden
        />
      </span>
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
        card = { category: p.categoryName, subCategory: p.subcategoryName, photo, maxOff: 0 };
        byCategory.set(p.categoryName, card);
      } else if (!card.photo) card.photo = photo;
      if (p.price > 0 && p.originalPrice > p.price) {
        card.maxOff = Math.max(card.maxOff, Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100));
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
      className="grid grid-cols-2 gap-2.5 pt-2 md:grid-cols-4 md:gap-4 md:pt-0">
      <h2 className="col-span-2 pt-1 text-base font-bold leading-tight text-neutral-900 md:col-span-4 md:-mb-1 md:text-lg">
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
