'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { categoryLabel, sortCategoryNames } from '@/lib/taxonomy';
import { categorySubPath } from './categoryPath';
import { ProductPlaceholder, useCatalog } from './shared';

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
