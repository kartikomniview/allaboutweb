'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { categoryLabel, sortCategoryNames, storeTypeLabel, subcategoryLabel } from '@/lib/taxonomy';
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

type Collection = { category: string; subCategory: string; count: number; photo: string };
type Section = { category: string; count: number; photo: string; items: Collection[] };

const items = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;
const TILE_SIZES = '(min-width: 1024px) 160px, (min-width: 768px) 20vw, 33vw';
// A tile in a category's section: a square photo, then the name and how many items.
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

// The Catalog tab (the start page): the store's collections on a plain white page. A
// section per category: its name and count, "See all", and a grid of its product types. A
// category with just one tile takes half the width, paired with another one. A tap opens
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
      <div className="border border-neutral-200 p-6 text-center md:mx-auto md:my-10 md:max-w-md">
        <p className="text-xs font-semibold text-neutral-800">No products yet.</p>
        <p className="mt-1 text-[11px] text-neutral-500">Check back soon, or message us on WhatsApp.</p>
      </div>
    );
  }

  // How many tiles a category shows: one per type, or one for the whole category.
  const tileCount = (s: Section) => Math.max(s.items.length, 1);
  // Categories with a single tile take half the width, two to a row. With an odd number
  // of them, the last one takes the full row (with a wider photo) so no gap is left.
  const singles = sections.filter((s) => tileCount(s) === 1);
  const loneSingle = singles.length % 2 === 1 ? singles[singles.length - 1].category : null;

  return (
    // A 2-column grid (4 on desktop) that packs densely, so half-width sections pair up even
    // when other categories sit between them.
    // A tap on any collection link is remembered, so the Products tab's back button returns here.
    <div
      onClickCapture={(e) => (e.target as HTMLElement).closest("a") && markFromCatalog()}
      className="grid grid-flow-row-dense grid-cols-2 gap-x-3 gap-y-7 pt-2 md:grid-cols-4 md:gap-x-5 md:gap-y-10 md:pt-0">
      <WelcomeBanner />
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
              className={wide ? 'col-span-2 md:col-span-1' : 'col-span-1'}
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
            className="col-span-2 md:col-span-4"
          >
            <Link href={allHref} replace={embedded} className="flex items-center gap-2.5">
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

            <div className={`mt-3 grid gap-x-2.5 gap-y-3.5 md:gap-4 ${gridCols(count)}`}>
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

// A category with a single tile: a compact half-width section: its name, then the photo.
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
    <Link href={href} replace={replace} className="group flex h-full flex-col transition-transform active:scale-[0.98]">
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
