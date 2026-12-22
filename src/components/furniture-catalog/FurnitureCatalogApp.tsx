"use client";

import React, { useState, useMemo, useEffect, useRef, useSyncExternalStore } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { catalogSiteOriginFor } from '@/lib/catalogDomain';
import { getOwnerHint } from '@/lib/ownerHint';
import './furniture-catalog.css';
import {
  Search,
  X,
  Check,
  MessageCircle,
  Heart,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Info,
  Package,
  Store as StoreIcon,
} from 'lucide-react';
import { WHATSAPP_MESSAGES } from './data';
import { savedListKey, useStoredList, writeList } from './storedList';
import type { CatalogProduct } from '@/lib/adminProducts';
import type { CatalogStore } from '@/lib/catalogStore';
import { matchesWords, queryWords, textWords } from '@/lib/search';
import { categoryLabel, searchTerms, sortCategoryNames, subcategoryLabel } from '@/lib/taxonomy';
import CatalogPage, { type CatalogFilters } from './CatalogPage';
import CollectionsPage from './CollectionsPage';
import { categorySubPath, findBySlug, parseCategoryPath, type CategoryRoute } from './categoryPath';
import DemoWhatsAppDialog from './DemoWhatsAppDialog';
import { EMPTY_REFINE } from './filters';
import PicksPage from './PicksPage';
import ProductGrid from './ProductGrid';
import SearchSuggestions, { SearchGroupChips, useSearchGroups, type SearchGroup } from './SearchSuggestions';
import SavedPage from './SavedPage';
import { parsePicksPath } from './shareLinks';
import SearchHint from './SearchHint';
import StoreInfoPage from './StoreInfoPage';
import { useVisitTracker } from './useVisitTracker';
import {
  CatalogContext,
  SECTION_PANEL,
  StoreMark,
  WhatsAppIcon,
  catalogBasePath,
  catalogHref,
  catalogRelativePath,
  storeRoutePath,
  whatsAppLink,
  type CatalogContextValue,
} from './shared';

type AppTab = 'catalog' | 'products' | 'saved' | 'contact';

// Each tab has its own route (pages under app/store/[store]/(app)), given relative to the
// catalog's base path. The Catalog tab (the collections gallery) is the start page. The
// Products tab lists every product; its categories and product types have their own pages
// too (/sofa/l-shape), and so do hand-picked products from a shared link
// (/picks/<id>,<id>). Contact keeps the older /help address, so links to it still work.
const TAB_PATHS: Record<AppTab, string> = {
  catalog: '',
  products: '/products',
  saved: '/saved',
  contact: '/help',
};

const tabFromPath = (pathname: string): AppTab | null => {
  const relative = catalogRelativePath(pathname);
  if (parseCategoryPath(relative) || parsePicksPath(relative)) return 'products';
  return (Object.keys(TAB_PATHS) as AppTab[]).find(tab => TAB_PATHS[tab] === relative) ?? null;
};

// The base path never changes while the catalog is open, so there's nothing to subscribe to.
const subscribeToNothing = () => () => {};
const NO_CATEGORY: CategoryRoute = { category: '', subCategory: '' };
const browserBasePath = () => catalogBasePath(window.location.pathname);
const isInIframe = () => window.self !== window.top;

type Toast = { message: string; action?: { label: string; onClick: () => void } };
// How long a toast stays: a plain message, and one with an action button.
const TOAST_MS = 3000;
const TOAST_WITH_ACTION_MS = 6000;
// The most words the search box's hint cycles through.
const MAX_SEARCH_WORDS = 8;

// `products` are the published products from the admin panel (loaded by the layout).
// `children` is the current product page, if any; it renders on top of the catalog.

export default function FurnitureCatalogApp({
  store,
  products,
  children,
}: {
  store: CatalogStore;
  products: CatalogProduct[];
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  // On catalog24.in the catalog is served at /furniture (see src/proxy.ts). Links render
  // with the internal path on the server and during hydration, then switch to the
  // base path the browser URL actually shows.
  const basePath = useSyncExternalStore(subscribeToNothing, browserBasePath, () => storeRoutePath(store.slug));
  const href = (sub: string) => catalogHref(basePath, sub);
  // Running as a live demo inside another page (an iframe): keep the host page's history
  // clean — navigations replace instead of push.
  const embedded = useSyncExternalStore(subscribeToNothing, isInIframe, () => false);

  // The store's owner, logged in on this browser, gets a strip with links to the admin
  // (not in a live demo preview). The admin is on catalog24.in, also from the store's subdomain.
  const ownerSlug = useSyncExternalStore(subscribeToNothing, getOwnerHint, () => null);
  const isOwner = ownerSlug === store.slug && !embedded;
  const adminOrigin = isOwner ? catalogSiteOriginFor(window.location) : '';
  const navigate = (url: string, options?: { scroll?: boolean }) =>
    embedded ? router.replace(url, options) : router.push(url, options);

  // Counts the visit for the owner's dashboard (not the demo, previews or the owner).
  useVisitTracker(store.slug, !!store.isDemo);

  // The open tab comes from the URL. On other routes (a product page, the promo
  // pop-up) there's no tab in the URL, so the last tab stays visible underneath.
  const routeTab = tabFromPath(pathname);
  // A product page is open: it sits under the store's top bar, which stays on top of it.
  const productOpen = catalogRelativePath(pathname).startsWith('/product/');
  const [activeTab, setActiveTab] = useState<AppTab>(routeTab ?? 'catalog');
  if (routeTab && routeTab !== activeTab) setActiveTab(routeTab);

  // Each tab opens at the top. Next.js can't do this for us: the tab pages
  // render nothing (the catalog lives in the layout), so it finds no element to
  // scroll to and the previous tab's scroll position carried over — landing at
  // the bottom of a shorter tab. Opening/closing a product keeps the tab, so it
  // doesn't reset the scroll.
  // The pinned header's height (owner strip + top bar; it changes when search opens) as
  // --catalog-header-h, so sticky bars further down, like the Catalog tab's filter chips,
  // sit right under it.
  const shellRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const header = headerRef.current;
    const shell = shellRef.current;
    if (!header || !shell) return;
    // Also where the header's bottom edge is on screen (--catalog-header-bottom), for the
    // product page, which starts right under it. That isn't always its height: with
    // anything above the catalog on the page, the header only reaches the top of the
    // screen once that has scrolled away.
    const update = () => {
      shell.style.setProperty('--catalog-header-h', `${header.offsetHeight}px`);
      shell.style.setProperty('--catalog-header-bottom', `${Math.max(0, Math.round(header.getBoundingClientRect().bottom))}px`);
    };
    const observer = new ResizeObserver(update);
    observer.observe(header);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const scrolledTabRef = useRef(activeTab);
  useEffect(() => {
    if (scrolledTabRef.current === activeTab) return;
    scrolledTabRef.current = activeTab;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  // The Products tab's category and product type come from the URL (/sofa/l-shape),
  // as slugs. They're kept while other pages are open, so going back to the tab (or closing
  // a product) shows the same ones. A tap sets them straight away, before the navigation
  // finishes, so the chips respond instantly; the URL takes over again when it changes.
  const [browse, setBrowse] = useState<CategoryRoute>(
    () => (routeTab === 'products' && parseCategoryPath(catalogRelativePath(pathname))) || NO_CATEGORY
  );
  // Hand-picked products (a shared /picks/ link) show on the Products tab instead of the
  // categories, and stay underneath while one of them is open.
  const [picks, setPicks] = useState<string[] | null>(
    () => (routeTab === 'products' ? parsePicksPath(catalogRelativePath(pathname)) : null)
  );
  const [browsePath, setBrowsePath] = useState(pathname);
  if (pathname !== browsePath) {
    setBrowsePath(pathname);
    if (routeTab === 'products') {
      const relative = catalogRelativePath(pathname);
      setBrowse(parseCategoryPath(relative) ?? NO_CATEGORY);
      setPicks(parsePicksPath(relative));
    }
  }

  // The slugs as names. No category (or an unknown one, say its products were unpublished)
  // shows every product.
  const categoryNames = useMemo(
    () => sortCategoryNames([...new Set(products.map(p => p.categoryName).filter(Boolean))]),
    [products]
  );
  const browseCategory = findBySlug(categoryNames, browse.category) ?? '';
  const browseSubCategory = browse.subCategory
    ? (findBySlug(
        new Set(products.filter(p => p.categoryName === browseCategory).map(p => p.subcategoryName).filter(Boolean)),
        browse.subCategory
      ) ?? '')
    : '';

  // What the Products tab shows: the collection in the URL, or every product.
  const catalogFilters: CatalogFilters = {
    category: browseCategory,
    subCategory: browseSubCategory,
    refine: EMPTY_REFINE,
  };

  // Each tab's own page. The Products tab always opens on every product (a collection
  // is picked on the Catalog tab).
  const tabPath = (tab: AppTab) => TAB_PATHS[tab];

  // Unified Search
  const [searchQuery, setSearchQuery] = useState('');
  // The search box has focus (its moving hint hides then).
  const [searchFocused, setSearchFocused] = useState(false);
  // The dropdown under the search box (suggestions while typing). Closed by Enter, a tap
  // outside or a pick; the full results grid stays underneath.
  const [suggestOpen, setSuggestOpen] = useState(false);

  // Toast: a short message at the bottom, with an optional action button.
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  // The page a product was opened from (set by its card), so its back button can return there
  const inAppNavigationRef = useRef<string | null>(null);
  // The Products tab was opened from a collection card (not a shared link): its back button
  // goes back in history, to the same scroll position on the Catalog tab.
  const fromCatalogRef = useRef(false);

  // Switching tabs is a navigation; it also leaves search mode.
  const goToTab = (tab: AppTab) => {
    setSearchQuery('');
    navigate(href(tabPath(tab)));
  };

  // WhatsApp goes to the store's own number. The demo store instead shows the
  // enquiry and asks the visitor for their own number (DemoWhatsAppDialog).
  const whatsAppUrl = (text?: string) => whatsAppLink(store.whatsapp, text ?? WHATSAPP_MESSAGES.general(store.name));
  const [demoWhatsAppMessage, setDemoWhatsAppMessage] = useState<string | null>(null);
  const openWhatsApp = (url: string) => {
    if (store.isDemo) setDemoWhatsAppMessage(new URL(url).searchParams.get('text') ?? '');
    else window.open(url, '_blank', 'noopener,noreferrer');
  };
  const onWhatsAppLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!store.isDemo) return; // a normal link to WhatsApp
    e.preventDefault();
    openWhatsApp(e.currentTarget.href);
  };

  // A new toast replaces the one showing, with its own full time on screen. One with an
  // action stays longer, so there's time to tap it.
  const closeToast = () => {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  };
  const showToast = (message: string, action?: Toast['action']) => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, action });
    toastTimer.current = window.setTimeout(() => setToast(null), action ? TOAST_WITH_ACTION_MS : TOAST_MS);
  };


  // Saved (wishlist): kept in this browser per store, so it survives a refresh and comes
  // back on the next visit. Products the store has since removed are left out.
  const savedKey = savedListKey(store.slug);
  const storedSaved = useStoredList(savedKey);
  const saved = useMemo(() => {
    const ids = new Set(products.map(p => p.id));
    return storedSaved.filter(id => ids.has(id));
  }, [storedSaved, products]);
  const savedCount = saved.length;
  const isSaved = (id: string) => saved.includes(id);

  const toggleSaved = (id: string) => {
    if (isSaved(id)) {
      writeList(savedKey, saved.filter(i => i !== id));
      showToast('Removed from saved');
    } else {
      writeList(savedKey, [...saved, id]);
      showToast('Saved', { label: 'View saved', onClick: () => goToTab('saved') });
    }
  };

  const removeSaved = (ids: readonly string[]) => {
    if (!ids.length) return;
    writeList(savedKey, saved.filter(i => !ids.includes(i)));
    showToast(ids.length === 1 ? 'Removed from saved' : `${ids.length} items removed from saved`);
  };

  const clearSaved = () => {
    writeList(savedKey, []);
    showToast('Saved list cleared');
  };

  // Global search across category and subcategory (with their plain labels and Hindi/local
  // names, e.g. "almari" for a wardrobe), name, tags, search keywords, colours, specs, material
  // and description. Every word typed must start a word somewhere, in any order, so
  // "grey 3 seater sofa" finds a sofa whose words are spread over fields.
  const searchIndex = useMemo(
    () =>
      products.map(item => ({
        item,
        words: textWords(
          item.categoryName,
          item.subcategoryName,
          ...searchTerms(item.categoryName, item.subcategoryName),
          item.productName,
          ...item.tags,
          ...(item.keywords ?? []),
          ...item.colors.map(c => c.name),
          ...(item.specs ?? []).flatMap(s => [s.label, s.value]),
          item.woodType,
          item.material,
          item.description,
        ),
      })),
    [products],
  );

  const searchResults = useMemo(() => {
    const words = queryWords(searchQuery);
    if (!words.length) return null;
    return searchIndex.filter(entry => matchesWords(entry.words, words)).map(entry => entry.item);
  }, [searchIndex, searchQuery]);

  // Categories and product types the search points at ("almari" -> Wardrobes).
  const searchGroups = useSearchGroups(products, searchQuery);

  const closeSuggestions = () => {
    setSuggestOpen(false);
    // Phones: put the keyboard away so the results show.
    (document.activeElement as HTMLElement | null)?.blur();
  };
  // A matching category or product type: open it on the Catalog tab, search cleared.
  const pickSearchGroup = (g: SearchGroup) => {
    closeSuggestions();
    setSearchQuery('');
    const path = categorySubPath(g.category, g.subCategory);
    setBrowse(parseCategoryPath(path) ?? NO_CATEGORY);
    navigate(href(path), { scroll: false });
    window.scrollTo({ top: 0 });
  };

  // A tap outside the search box (and its dropdown) closes the dropdown.
  useEffect(() => {
    if (!suggestOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement | null)?.closest('[data-search-area]')) setSuggestOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [suggestOpen]);

  // The words the search box's hint cycles through ("Search for Sofa", "… Beds"): the
  // store's categories, then product types, at most 8.
  const searchWords = useMemo(() => {
    const words = categoryNames.map(name => categoryLabel(name));
    for (const p of products) {
      if (words.length >= MAX_SEARCH_WORDS) break;
      const label = p.subcategoryName ? subcategoryLabel(p.subcategoryName) : '';
      if (label && !words.includes(label)) words.push(label);
    }
    return words.slice(0, MAX_SEARCH_WORDS);
  }, [categoryNames, products]);

  const catalogContext: CatalogContextValue = {
    store,
    whatsAppUrl,
    products,
    href,
    embedded,
    navigate,
    saved,
    isSaved,
    toggleSaved,
    clearSaved,
    removeSaved,
    markInAppNavigation: () => {
      inAppNavigationRef.current = window.location.pathname;
    },
    // Opened from a card → back in history (or, embedded, back to that page — there's no
    // history entry for it); opened from a shared link → the catalog home.
    closeProduct: () => {
      const openedFrom = inAppNavigationRef.current;
      if (!openedFrom) navigate(href(''), { scroll: false });
      else if (embedded) navigate(openedFrom, { scroll: false });
      else router.back();
    },
    markFromCatalog: () => {
      fromCatalogRef.current = true;
    },
    backToCatalog: () => {
      const fromCatalog = fromCatalogRef.current && !embedded;
      fromCatalogRef.current = false;
      if (fromCatalog) router.back();
      else navigate(href(TAB_PATHS.catalog));
    },
    openWhatsApp,
    onWhatsAppLinkClick,
  };

  // The tab a link points at is "current" unless search results are showing.
  const isCurrent = (tab: AppTab) => activeTab === tab && !searchQuery;

  // Desktop top navigation (phones use the bottom tab bar instead).
  // The same four tabs as the phones' bottom bar.
  const tabs: { tab: AppTab; label: string; icon: typeof LayoutGrid; count?: number }[] = [
    { tab: 'catalog', label: 'Catalog', icon: Layers },
    { tab: 'products', label: 'Products', icon: LayoutGrid },
    { tab: 'saved', label: 'Saved', icon: Heart, count: savedCount },
    { tab: 'contact', label: 'Contact', icon: MessageCircle },
  ];

  // Phones: the search box is open (full width over the top bar) while it has focus or a query.
  const searchWide = searchFocused || !!searchQuery;

  const searchField = (size: 'sm' | 'md') => (
    <div className="relative" data-search-area>
      <Search
        className={`pointer-events-none text-neutral-500 absolute top-1/2 -translate-y-1/2 w-4 h-4 ${size === 'md' ? 'left-3' : 'left-2.5'}`}
      />
      {!searchQuery && !searchFocused && (
        // Phones: a short "Search Sofas" (the box is narrow until it opens).
        <SearchHint
          words={searchWords}
          prefix={size === 'md' ? 'Search for' : 'Search'}
          className={size === 'md' ? 'left-9 right-8 text-xs' : 'left-8 right-2 text-[13px]'}
        />
      )}
      <input
        type="search"
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setSuggestOpen(true);
          // Searching from a product page goes back to the catalog, where the results show.
          if (productOpen && e.target.value) navigate(href(TAB_PATHS[activeTab]), { scroll: false });
        }}
        onFocus={() => {
          setSuggestOpen(true);
          setSearchFocused(true);
        }}
        onBlur={() => setSearchFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape') closeSuggestions();
        }}
        placeholder={searchFocused ? 'What are you looking for?' : ''}
        aria-label="Search products"
        enterKeyHint="search"
        // Phones: 16px text, so iOS doesn't zoom in on focus.
        className={`w-full border border-neutral-200 bg-neutral-100 pr-8 text-[#111111] placeholder:text-neutral-400 transition-all hover:border-neutral-300 focus:border-neutral-900 focus:bg-white focus:outline-none [&::-webkit-search-cancel-button]:hidden ${
          size === 'md' ? 'h-9 pl-9 text-xs' : 'h-9 pl-8 text-base'
        }`}
      />
      {size === 'sm' ? (
        // Phones: while the box is open, ✕ clears the search and closes it. Pressing it
        // mustn't blur the input first (the box would shrink and the ✕ vanish mid-tap).
        searchWide && (
          <button
            type="button"
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => {
              setSearchQuery('');
              closeSuggestions();
            }}
            aria-label="Close search"
            className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center text-neutral-500 animate-in fade-in duration-200 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        )
      ) : (
        searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )
      )}
      {suggestOpen && searchResults !== null && (
        // Phones: as wide as the screen, under the search bar. Desktop: under the box.
        <div className={`absolute top-full z-40 ${size === 'md' ? 'inset-x-0 mt-1.5' : '-inset-x-4 mt-2.5'}`}>
          <SearchSuggestions
            query={searchQuery}
            results={searchResults}
            groups={searchGroups}
            onPickGroup={pickSearchGroup}
            onPickProduct={() => setSuggestOpen(false)}
            onSeeAll={closeSuggestions}
          />
        </div>
      )}
    </div>
  );

  return (
    <CatalogContext.Provider value={catalogContext}>
    <div className="min-h-screen bg-white text-[#111111] font-sans antialiased flex flex-col">

      {/* APP SHELL — the full window: a phone app below md, a website from md up */}
      {/* Desktop: a light grey page, so the white section panels stand apart */}
      {/* overflow-x-clip: nothing too wide can make the page scroll sideways (clip, not
          hidden, so the sticky top bar keeps working). */}
      <div ref={shellRef} className="w-full min-h-screen overflow-x-clip bg-white md:bg-neutral-50 flex flex-col relative">

        {/* PINNED TO THE TOP — the owner strip (if any) and the top bar stick together */}
        {/* Above an open product page (z-50), so its search dropdown shows over the page */}
        <div ref={headerRef} className={`sticky top-0 ${productOpen ? 'z-[55]' : 'z-30'}`}>

        {/* OWNER STRIP — only for this store's owner, logged in on this browser */}
        {isOwner && (
        <div className="bg-[#111111] text-white">
          <div className="mx-auto w-full max-w-7xl px-3 md:px-6 h-11 flex items-center gap-3 text-[11px]">
            <p className="flex min-w-0 flex-1 items-center gap-1.5 text-white/80">
              <StoreIcon className="hidden sm:block h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">You are viewing your store</span>
            </p>
            <nav aria-label="Store owner" className="flex shrink-0 items-center gap-1.5">
              {/* Phones: only the main action fits beside the text. */}
              <a
                href={`${adminOrigin}/admin/ecatalog`}
                className="hidden sm:flex h-8 items-center gap-1.5 px-2.5 font-semibold text-white hover:bg-white/10 transition-colors"
              >
                <Package className="h-3.5 w-3.5" aria-hidden />
                Manage products
              </a>
              <a
                href={`${adminOrigin}/admin/dashboard`}
                className="flex h-8 items-center gap-1.5 bg-primary px-3 font-bold text-white shadow-md shadow-primary/50 hover:bg-primary/90 transition-colors"
              >
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden />
                Open Dashboard
              </a>
            </nav>
          </div>
        </div>
        )}

        {/* TOP BAR — brand and quick actions on phones; brand, search and navigation on desktop */}
        <header className="bg-white/95 backdrop-blur-md shadow-xs md:border-b md:border-neutral-200 md:shadow-[0_4px_16px_-10px_rgba(0,0,0,0.12)]">

          {/* Brand & Action Row */}
          {/* Phones: the right padding keeps the search box's room (its 54% width plus
              the 1rem edge and a 0.75rem gap), so the logo or store name can never run
              under it: both sides are measured against the same row width. */}
          <div className="relative mx-auto w-full max-w-7xl px-4 py-2.5 max-md:pr-[calc(54%+1.75rem)] md:px-6 md:py-2 flex items-center justify-between gap-3 md:gap-6">
            <button
              type="button"
              onClick={() => goToTab('catalog')}
              // Phones: the room the search box leaves (a wide logo shrinks to fit and a
              // long name is cut with "…", instead of pushing the page wider), hidden
              // while the search box is open. Desktop: its own width.
              tabIndex={searchWide ? -1 : undefined}
              className={`flex min-w-0 flex-1 items-center gap-1.5 text-left transition-opacity duration-200 md:flex-none md:shrink-0 md:gap-2.5 ${
                searchWide ? 'max-md:pointer-events-none max-md:opacity-0' : ''
              }`}
            >
              {store.logo ? (
                // The logo stands in for the name, at its own shape (square or wide).
                <Image
                  src={store.logo}
                  alt={store.name}
                  width={512}
                  height={512}
                  sizes="240px"
                  loading="eager"
                  className="h-8 md:h-10 w-auto min-w-0 max-w-[140px] sm:max-w-[180px] md:max-w-[200px] object-contain object-left"
                />
              ) : (
                <StoreMark store={store} sizes="36px" className="w-7 h-7 md:w-8 md:h-8 text-[11px] md:text-xs shadow-xs" />
              )}
              {/* Just the name (no tagline: that's on the store info page). */}
              {!store.logo && (
                <span className="min-w-0 font-bold text-[15px] text-[#111111] tracking-tight leading-none block truncate">
                  {store.name}
                </span>
              )}
            </button>

            {/* Desktop: search always visible */}
            <div className="hidden md:block flex-1 max-w-xl">{searchField('md')}</div>

            {/* Desktop: navigation and WhatsApp */}
            <nav aria-label="Main" className="hidden md:flex shrink-0 items-center gap-1">
              {tabs.map(({ tab, label, icon: Icon, count }) => (
                <Link
                  key={tab}
                  href={href(tabPath(tab))}
                  replace={embedded}
                  onClick={() => setSearchQuery('')}
                  aria-current={isCurrent(tab) ? 'page' : undefined}
                  className={`flex h-9 items-center gap-1.5 px-2.5 text-xs transition-colors ${
                    isCurrent(tab)
                      ? 'bg-neutral-100 font-semibold text-neutral-900'
                      : 'font-medium text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                  }`}
                >
                  <Icon className="h-4 w-4" strokeWidth={isCurrent(tab) ? 2.25 : 1.75} />
                  <span className="hidden lg:inline">{label}</span>
                  <span className="sr-only lg:hidden">{label}</span>
                  {!!count && (
                    <span className="min-w-5 h-5 px-1.5 rounded-full bg-neutral-900 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {count}
                    </span>
                  )}
                </Link>
              ))}
              <button
                onClick={() => openWhatsApp(whatsAppUrl())}
                className="ml-1.5 flex h-9 items-center gap-1.5 bg-[#25D366] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1fb855]"
              >
                <WhatsAppIcon className="h-4 w-4" />
                WhatsApp
              </button>
            </nav>

            {/* Phones: the search box beside the logo. A tap focuses it and it widens
                over the whole row (the logo fades out); emptied and left, it shrinks back. */}
            <div
              className={`absolute inset-y-0 right-4 flex items-center transition-[width] duration-300 ease-out md:hidden ${
                searchWide ? 'w-[calc(100%-2rem)]' : 'w-[54%]'
              }`}
            >
              <div className="w-full">{searchField('sm')}</div>
            </div>
          </div>
        </header>
        </div>

        {/* SCROLLABLE MAIN APP BODY (with pb-24 on phones so content never clips behind the bottom tab bar) */}
        {/* overflow-x-clip, not overflow-auto: the window scrolls, and a scroll
            container here would stop sticky elements inside from sticking. */}
        <main className="flex-1 overflow-x-clip pb-24 md:pb-12 px-3 md:px-6 pt-2 md:pt-5 mx-auto w-full max-w-7xl">

          {/* ACTIVE SEARCH RESULTS SCREEN (When user has typed in search) */}
          {searchResults !== null ? (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between pb-1">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Search Results</span>
                  <h2 className="text-[13px] font-bold text-[#111111]">
                    &ldquo;{searchQuery}&rdquo; ({searchResults.length} product{searchResults.length === 1 ? '' : 's'})
                  </h2>
                </div>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-[11px] text-red-600 font-medium hover:underline"
                >
                  Clear
                </button>
              </div>

              {/* The categories and product types the search points at: a tap opens one. */}
              <SearchGroupChips groups={searchGroups} onPick={pickSearchGroup} className="-mx-3 px-3 md:mx-0 md:px-0" />

              {searchResults.length === 0 ? (
                <div className="bg-white border border-neutral-200 p-8 text-center space-y-3 my-4 md:mx-auto md:max-w-md md:my-10">
                  <Search className="w-8 h-8 text-neutral-400 mx-auto" />
                  <p className="text-[11px] font-semibold text-[#111111]">No products found for &ldquo;{searchQuery}&rdquo;</p>
                  <p className="text-[10px] text-neutral-500">Can&apos;t find it? Send us a photo or a message on WhatsApp.</p>
                  <a
                    href={whatsAppUrl(WHATSAPP_MESSAGES.searchNotFound(store.name, searchQuery))}
                    onClick={onWhatsAppLinkClick}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#25D366] text-white text-[11px] font-semibold shadow-xs"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    <span>Ask on WhatsApp</span>
                  </a>
                </div>
              ) : (
                <ProductGrid
                  products={searchResults}
                  listKey={`search|${searchQuery.trim().toLowerCase()}`}
                  className={`${SECTION_PANEL} md:p-5`}
                />
              )}
            </div>
          ) : (
            <>
              {/* CATALOG (the start page): the collections gallery (CollectionsPage.tsx) */}
              {activeTab === 'catalog' && <CollectionsPage />}

              {/* PRODUCTS: every product, by category and type (CatalogPage.tsx), or a shared pick */}
              {activeTab === 'products' &&
                (picks ? (
                  <PicksPage ids={picks} onBrowse={() => goToTab('products')} />
                ) : (
                  <CatalogPage filters={catalogFilters} />
                ))}

              {/* SAVED (wishlist) — its own component (SavedPage.tsx) */}
              {activeTab === 'saved' && <SavedPage onBrowse={() => goToTab('products')} />}

              {/* CONTACT: the store's details and WhatsApp (StoreInfoPage.tsx) */}
              {activeTab === 'contact' && <StoreInfoPage />}
            </>
          )}

          {/* DEMO DISCLAIMER — the demo store only, at the end of every tab */}
          {store.isDemo && (
            <p className="mt-6 flex items-center justify-center gap-1.5 border border-dashed border-neutral-300 bg-white/70 px-3 py-2.5 text-center text-[10px] font-medium text-neutral-500">
              <Info className="w-3.5 h-3.5 shrink-0 text-neutral-500" />
              <span>This is a furniture e-catalog for demo purposes only.</span>
            </p>
          )}

        </main>

        {/* DESKTOP FOOTER — the store's name and address, and a way to reach it */}
        <footer className="hidden md:block border-t border-neutral-200 bg-white">
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-6 px-6 py-6">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-neutral-900">{store.name}</p>
              {(store.address || store.hours) && (
                <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                  {[store.address, store.hours].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>
            <button
              onClick={() => openWhatsApp(whatsAppUrl())}
              className="flex h-10 shrink-0 items-center gap-2 border border-neutral-200 bg-white px-4 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
              Chat on WhatsApp
            </button>
          </div>
        </footer>

        {/* NATIVE MOBILE BOTTOM NAVIGATION TAB BAR (phones only) */}
        <nav
          aria-label="Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-neutral-200/80 shadow-[0_-4px_24px_rgba(0,0,0,0.06)] px-2 pb-[env(safe-area-inset-bottom)] select-none md:hidden"
        >
          <div className="max-w-md mx-auto h-16 flex items-center justify-around">
            {tabs.map(({ tab, label, icon: Icon, count }) => {
              const current = isCurrent(tab);
              return (
                <Link
                  key={tab}
                  href={href(tabPath(tab))}
                  replace={embedded}
                  onClick={() => {
                    setSearchQuery('');
                    fromCatalogRef.current = false;
                  }}
                  aria-current={current ? 'page' : undefined}
                  aria-label={count ? `${label}, ${count} items` : undefined}
                  className={`flex flex-col items-center justify-center flex-1 h-full min-h-[44px] transition-all active:scale-95 ${
                    current ? 'text-neutral-900' : 'text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  <span className="relative">
                    <Icon
                      className={`w-5 h-5 ${current ? 'stroke-[2.5]' : 'stroke-[1.75]'} ${tab === 'contact' && current ? 'text-[#25D366]' : ''}`}
                    />
                    {!!count && (
                      <span className="absolute -top-1.5 -right-2.5 bg-red-600 text-white text-[9px] font-bold min-w-4 h-4 px-1 rounded-full flex items-center justify-center shadow-xs">
                        {count}
                      </span>
                    )}
                    {tab === 'contact' && (
                      <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-[#25D366] ring-2 ring-white" />
                    )}
                  </span>
                  <span className={`text-[10px] mt-1 ${current ? 'font-bold' : 'font-medium'}`}>{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* PRODUCT PAGE (when a product route is open) */}
        {children}

        {/* DEMO WHATSAPP — asks for the visitor's number, above everything */}
        {demoWhatsAppMessage !== null && (
          <DemoWhatsAppDialog message={demoWhatsAppMessage} onClose={() => setDemoWhatsAppMessage(null)} />
        )}

        {/* FLOATING TOAST NOTIFICATION — above product pages too */}
        {toast && (
          <div
            role="status"
            className="fixed bottom-20 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:w-[380px] z-[60] bg-[#111111] text-white pl-4 pr-1.5 py-1.5 text-[11px] font-medium shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2 py-1">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{toast.message}</span>
            </div>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  closeToast();
                  toast.action?.onClick();
                }}
                className="shrink-0 h-8 px-3 border border-white/30 text-[11px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={closeToast}
              className="grid h-8 w-8 shrink-0 place-items-center text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

      </div>
    </div>
    </CatalogContext.Provider>
  );
}
