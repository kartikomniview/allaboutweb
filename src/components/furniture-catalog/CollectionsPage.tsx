'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { categoryLabel, sortCategoryNames, subcategoryLabel } from '@/lib/taxonomy';
import { categorySubPath } from './categoryPath';
import { ProductPlaceholder, useCatalog } from './shared';

type Collection = { category: string; subCategory: string; count: number; photo: string };
type Section = { category: string; count: number; photo: string; items: Collection[] };

const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;
const TILE_SIZES = '(min-width: 1024px) 160px, (min-width: 768px) 20vw, 33vw';
// A white card on the grey page, like a shopping app's sections.
const card = 'bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06),0_1px_3px_rgba(0,0,0,0.04)]';

// A tile inside a category's card: a square photo, then the name and how many items.
function CollectionTile({ href, replace, category, subCategory, title, count, photo }: {
  href: string;
  replace: boolean;
  category: string;
  subCategory: string;
  title: string;
  count: number;
  photo: string;
}) {
  return (
    <Link
      href={href}
      replace={replace}
      className="group flex min-w-0 flex-col transition-transform active:scale-[0.97]"
    >
      <span className="relative block aspect-square overflow-hidden bg-neutral-100">
        {photo ? (
          <Image
            src={photo}
            alt=""
            fill
            sizes={TILE_SIZES}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <ProductPlaceholder category={category} subCategory={subCategory} className="h-full w-full" />
        )}
      </span>
      <span className="mt-1.5 line-clamp-2 text-[12px] font-semibold leading-tight text-neutral-900 md:text-[13px]">{title}</span>
      <span className="mt-0.5 text-[10px] text-neutral-500 md:text-[11px]">{items(count)}</span>
    </Link>
  );
}

// The Catalog tab (the start page): the store's collections, app style. A white card per
// category: its name and count, "See all", and a grid of its product types. A
// category with just one tile is a half-width card, paired with another one. A tap opens
// the Products tab filtered to it.
export default function CollectionsPage() {
  const { products, href, embedded, markFromCatalog } = useCatalog();

  const sections = useMemo<Section[]>(() => {
    const byCategory = new Map<string, Section>();
    for (const p of products) {
      if (!p.categoryName) continue;
      const photo = p.mainImageUrl || p.images[0] || '';
      let section = byCategory.get(p.categoryName);
      if (!section) {
        section = { category: p.categoryName, count: 0, photo, items: [] };
        byCategory.set(p.categoryName, section);
      }
      section.count++;
      if (!section.photo) section.photo = photo;
      if (!p.subcategoryName) continue;
      let item = section.items.find((i) => i.subCategory === p.subcategoryName);
      if (!item) {
        item = { category: p.categoryName, subCategory: p.subcategoryName, count: 0, photo };
        section.items.push(item);
      }
      item.count++;
      if (!item.photo) item.photo = photo;
    }
    return sortCategoryNames(byCategory.keys()).map((name) => byCategory.get(name)!);
  }, [products]);

  if (!products.length) {
    return (
      <div className={`${card} p-6 text-center md:mx-auto md:my-10 md:max-w-md`}>
        <p className="text-xs font-semibold text-neutral-800">No products yet.</p>
        <p className="mt-1 text-[11px] text-neutral-500">Check back soon, or message us on WhatsApp.</p>
      </div>
    );
  }

  // How many tiles a category shows: one per type, or one for the whole category.
  const tileCount = (s: Section) => Math.max(s.items.length, 1);
  // Categories with a single tile are half-width cards, two to a row. With an odd number
  // of them, the last one takes the full row (with a wider photo) so no gap is left.
  const singles = sections.filter((s) => tileCount(s) === 1);
  const loneSingle = singles.length % 2 === 1 ? singles[singles.length - 1].category : null;

  return (
    // Phones: a light grey page from edge to edge, so the white cards stand out. A 2-column
    // grid (4 on desktop) that packs densely, so half-width cards pair up even when other
    // categories sit between them.
    // A tap on any collection link is remembered, so the Products tab's back button returns here.
    <div
      onClickCapture={(e) => (e.target as HTMLElement).closest("a") && markFromCatalog()}
      className="-mx-3 -mt-2 grid min-h-[calc(100dvh-8rem)] grid-flow-row-dense grid-cols-2 content-start gap-2.5 bg-neutral-100 px-2.5 py-2.5 md:mx-0 md:mt-0 md:min-h-0 md:grid-cols-4 md:gap-4 md:bg-transparent md:p-0">
      {sections.map((section) => {
        const allHref = href(categorySubPath(section.category));
        const count = tileCount(section);

        if (count === 1) {
          const wide = section.category === loneSingle;
          const only = section.items[0];
          return (
            <section
              key={section.category}
              aria-label={categoryLabel(section.category)}
              className={`${card} ${wide ? 'col-span-2 md:col-span-1' : 'col-span-1'}`}
            >
              <SingleCard
                href={allHref}
                replace={embedded}
                category={section.category}
                subCategory={only?.subCategory ?? ''}
                count={section.count}
                photo={only?.photo || section.photo}
                wide={wide}
              />
            </section>
          );
        }

        return (
          <section
            key={section.category}
            aria-label={categoryLabel(section.category)}
            className={`${card} col-span-2 py-3 md:col-span-4 md:py-4`}
          >
            <Link href={allHref} replace={embedded} className="flex items-center gap-2.5 px-3 md:px-4">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold leading-tight text-neutral-900 md:text-base">
                  {categoryLabel(section.category)}
                </span>
                <span className="block text-[11px] text-neutral-500">{items(section.count)}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-semibold text-neutral-900">
                See all
                <ChevronRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>

            <div className={`mt-3 grid gap-x-2.5 gap-y-3.5 px-3 md:gap-4 md:px-4 ${gridCols(count)}`}>
              {section.items.map((item) => (
                <CollectionTile
                  key={item.subCategory}
                  href={href(categorySubPath(item.category, item.subCategory))}
                  replace={embedded}
                  category={item.category}
                  subCategory={item.subCategory}
                  title={subcategoryLabel(item.subCategory)}
                  count={item.count}
                  photo={item.photo}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// Columns for a category's tiles, so the last row isn't a lone tile where it can be helped:
// 2 or 4 tiles in rows of 2, otherwise rows of 3. Desktop: one row when they fit, else 5–6.
function gridCols(count: number) {
  const phone = count === 2 || count === 4 ? 'grid-cols-2' : 'grid-cols-3';
  const desktop =
    count <= 4 ? 'md:grid-cols-4' : count === 5 ? 'md:grid-cols-5' : 'md:grid-cols-5 lg:grid-cols-6';
  return `${phone} ${desktop}`;
}

// A category with a single tile: a compact half-width card: its name, then the photo.
// `wide`: it has the row to itself, so the photo is landscape instead of square.
function SingleCard({ href, replace, category, subCategory, count, photo, wide }: {
  href: string;
  replace: boolean;
  category: string;
  subCategory: string;
  count: number;
  photo: string;
  wide: boolean;
}) {
  return (
    <Link href={href} replace={replace} className="group flex h-full flex-col p-2.5 transition-transform active:scale-[0.98] md:p-3">
      <span className="mb-2 flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[14px] font-bold leading-tight text-neutral-900 md:text-[15px]">
          {categoryLabel(category)}
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />
      </span>
      <span
        className={`relative block overflow-hidden bg-neutral-100 ${wide ? 'aspect-[2/1] md:aspect-square' : 'aspect-square'}`}
      >
        {photo ? (
          <Image
            src={photo}
            alt=""
            fill
            sizes={wide ? '(min-width: 768px) 25vw, 100vw' : '(min-width: 768px) 25vw, 50vw'}
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <ProductPlaceholder category={category} subCategory={subCategory} className="h-full w-full" />
        )}
      </span>
      <span className="mt-1.5 truncate text-[12px] text-neutral-500">
        {subCategory ? `${subcategoryLabel(subCategory)} · ` : ''}
        {items(count)}
      </span>
    </Link>
  );
}
