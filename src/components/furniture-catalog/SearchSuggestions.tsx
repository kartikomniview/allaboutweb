'use client';

import { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import CategoryIcon from '@/components/CategoryIcon';
import type { CatalogProduct } from '@/lib/adminProducts';
import { matchesWords, queryWords, textWords } from '@/lib/search';
import { categoryLabel, searchTerms, sortCategoryNames, subcategoryLabel, subcategorySearchText } from '@/lib/taxonomy';
import { WHATSAPP_MESSAGES, formatINR, hasPrice } from './data';
import { WhatsAppIcon, productSubPath, useCatalog } from './shared';

/** A category, or one type of product in it (`subCategory`), that the search matches. */
export type SearchGroup = { category: string; subCategory: string; count: number; photo: string };

// Products listed in the dropdown; the rest are a tap away ("See all").
const MAX_ROWS = 6;
const MAX_GROUPS = 5;

/**
 * The store's categories and product types that the typed words point at, e.g. "almari"
 * -> Wardrobes, "l shape" -> L-Shape Sofa. Categories first. A type is only listed when
 * a typed word is about the type itself (so "sofa" doesn't list every kind of sofa).
 */
export function useSearchGroups(products: readonly CatalogProduct[], query: string): SearchGroup[] {
  return useMemo(() => {
    const words = queryWords(query);
    if (!words.length) return [];
    const byKey = new Map<string, SearchGroup>();
    const add = (category: string, subCategory: string, photo: string) => {
      const key = `${category}|${subCategory}`;
      const group = byKey.get(key);
      if (group) {
        group.count++;
        if (!group.photo) group.photo = photo;
      } else byKey.set(key, { category, subCategory, count: 1, photo });
    };

    const categoryWords = new Map<string, string[]>();
    const wordsOf = (category: string) => {
      let list = categoryWords.get(category);
      if (!list) categoryWords.set(category, (list = textWords(category, ...searchTerms(category, ''))));
      return list;
    };

    for (const p of products) {
      if (!p.categoryName) continue;
      const photo = p.mainImageUrl || p.images[0] || '';
      const own = wordsOf(p.categoryName);
      if (matchesWords(own, words)) add(p.categoryName, '', photo);
      if (p.subcategoryName) {
        const subWords = textWords(p.subcategoryName, subcategorySearchText(p.subcategoryName));
        if (words.some((w) => matchesWords(subWords, [w])) && matchesWords([...subWords, ...own], words)) {
          add(p.categoryName, p.subcategoryName, photo);
        }
      }
    }

    const order = sortCategoryNames([...byKey.values()].map((g) => g.category));
    return [...byKey.values()]
      .sort(
        (a, b) =>
          Number(!!a.subCategory) - Number(!!b.subCategory) ||
          order.indexOf(a.category) - order.indexOf(b.category) ||
          b.count - a.count,
      )
      .slice(0, MAX_GROUPS);
  }, [products, query]);
}

// Tappable chips for the matching categories and product types: their name (a type also
// says which category it's in), a photo or icon, and how many products it has.
export function SearchGroupChips({
  groups,
  onPick,
  className = '',
}: {
  groups: SearchGroup[];
  onPick: (group: SearchGroup) => void;
  className?: string;
}) {
  if (!groups.length) return null;
  return (
    <div className={`flex gap-2 overflow-x-auto no-scrollbar ${className}`}>
      {groups.map((g) => (
        <button
          key={`${g.category}|${g.subCategory}`}
          type="button"
          onClick={() => onPick(g)}
          className="flex h-11 shrink-0 items-center gap-2 bg-neutral-100 pl-1.5 pr-3 text-left transition-colors hover:bg-neutral-200 active:scale-[0.98]"
        >
          <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden bg-white text-neutral-500">
            {g.photo ? (
              <Image src={g.photo} alt="" fill sizes="32px" className="object-cover" />
            ) : (
              <CategoryIcon category={g.category} className="h-4 w-4" strokeWidth={1.75} />
            )}
          </span>
          <span className="leading-tight">
            <span className="block text-[12px] font-semibold text-neutral-900">
              {g.subCategory ? subcategoryLabel(g.subCategory) : categoryLabel(g.category)}
            </span>
            <span className="block text-[10px] text-neutral-500">
              {g.subCategory ? `in ${categoryLabel(g.category)} · ` : ''}
              {g.count} {g.count === 1 ? 'item' : 'items'}
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

// The dropdown under the search box while typing: matching categories and product types
// as chips, then the first matching products with their photos, then "See all".
export default function SearchSuggestions({
  query,
  results,
  groups,
  onPickGroup,
  onPickProduct,
  onSeeAll,
}: {
  query: string;
  results: CatalogProduct[];
  groups: SearchGroup[];
  onPickGroup: (group: SearchGroup) => void;
  onPickProduct: () => void;
  onSeeAll: () => void;
}) {
  const { store, href, embedded, whatsAppUrl, onWhatsAppLinkClick, markInAppNavigation } = useCatalog();
  const rows = results.slice(0, MAX_ROWS);

  return (
    <div
      role="listbox"
      aria-label="Search suggestions"
      className="max-h-[min(70vh,560px)] overflow-y-auto overscroll-contain border border-neutral-200 bg-white shadow-[0_16px_40px_-12px_rgba(0,0,0,0.25)]"
    >
      <SearchGroupChips groups={groups} onPick={onPickGroup} className="border-b border-neutral-100 px-3 py-2.5" />

      {rows.length > 0 ? (
        <ul className="py-1">
          {rows.map((p) => {
            const photo = p.mainImageUrl || p.images[0];
            const kind = [subcategoryLabel(p.subcategoryName), categoryLabel(p.categoryName)].filter(Boolean).join(' · ');
            return (
              <li key={p.id} role="option" aria-selected={false}>
                <Link
                  href={href(productSubPath(p.id))}
                  scroll={false}
                  replace={embedded}
                  onClick={() => {
                    markInAppNavigation();
                    onPickProduct();
                  }}
                  className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-neutral-50 active:bg-neutral-100"
                >
                  <span className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden bg-neutral-100 text-neutral-400">
                    {photo ? (
                      <Image src={photo} alt="" fill sizes="56px" className="object-cover" />
                    ) : (
                      <CategoryIcon category={p.categoryName} className="h-5 w-5" strokeWidth={1.75} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-neutral-900">{p.productName}</span>
                    {kind && <span className="block truncate text-[11px] text-neutral-500">{kind}</span>}
                  </span>
                  {hasPrice(p) && (
                    <span className="shrink-0 text-[13px] font-bold tabular-nums text-neutral-900">{formatINR(p.price)}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-4 py-6 text-center">
          <Search className="mx-auto h-6 w-6 text-neutral-300" aria-hidden />
          <p className="mt-2 text-[13px] font-semibold text-neutral-900">No products found for &ldquo;{query.trim()}&rdquo;</p>
          <p className="mt-0.5 text-[11px] text-neutral-500">Send us a message, we may have it.</p>
          <a
            href={whatsAppUrl(WHATSAPP_MESSAGES.searchNotFound(store.name, query.trim()))}
            onClick={onWhatsAppLinkClick}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex h-10 items-center gap-1.5 bg-[#25D366] px-4 text-xs font-semibold text-white"
          >
            <WhatsAppIcon className="h-3.5 w-3.5" />
            Ask on WhatsApp
          </a>
        </div>
      )}

      {results.length > 0 && (
        <button
          type="button"
          onClick={onSeeAll}
          className="flex h-11 w-full items-center justify-center gap-1.5 border-t border-neutral-100 text-[12px] font-semibold text-neutral-900 transition-colors hover:bg-neutral-50"
        >
          {results.length > MAX_ROWS ? `See all ${results.length} results` : 'Show as grid'}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </div>
  );
}
