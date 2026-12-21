"use client";

// Building blocks shared by the catalog app, the Catalog tab and the product pages:
// routes, the catalog context, WhatsApp links, icons, product and category cards.

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { CATALOG_DEMO_BASE, STORE_ROUTE } from "@/lib/catalogDomain";
import type { CatalogProduct } from "@/lib/adminProducts";
import type { CatalogStore } from "@/lib/catalogStore";
import CategoryIcon from "@/components/CategoryIcon";
import { categoryLabel, findCategory, isFurnitureCategory } from "@/lib/taxonomy";
import { formatINR, hasPrice } from "./data";
import { tapRipple } from "./tapRipple";

/** A wa.me link to the store's WhatsApp with the message filled in. */
export const whatsAppLink = (number: string, text: string) =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;

// A store's catalog is served at the root of its subdomain (demostore.catalog24.in). The
// demo store is also shown at /furniture on catalog24.in and /app/catalog/furniture on
// allaboutw3b.in (see src/proxy.ts), so links are built from a base path held in the
// catalog context. Its internal route is /store/<slug>, which only the server sees.
export const DEMO_PATHS = ['/app/catalog/furniture', CATALOG_DEMO_BASE];
const INTERNAL_BASE_RE = new RegExp(`^${STORE_ROUTE}/[a-z0-9]{3,30}(?=/|$)`);

/** The internal route of a store's catalog. */
export const storeRoutePath = (slug: string) => `${STORE_ROUTE}/${slug}`;

/** The base path in the given pathname: the demo paths, the internal route, or '' at the root. */
export const catalogBasePath = (pathname: string) =>
  DEMO_PATHS.find(b => pathname === b || pathname.startsWith(`${b}/`)) ??
  INTERNAL_BASE_RE.exec(pathname)?.[0] ??
  '';

/** `sub` ('' | '/products' | '/product/…') under the catalog's base path. */
export const catalogHref = (basePath: string, sub: string) => `${basePath}${sub}` || '/';

/** The pathname without the catalog's base path: '' for home, '/products', '/product/…'. */
export const catalogRelativePath = (pathname: string) => {
  const relative = pathname.slice(catalogBasePath(pathname).length);
  return relative === '/' ? '' : relative;
};

export const productSubPath = (id: string) => `/product/${encodeURIComponent(id)}`;

// Shared with the product pages, which render on top of the (still mounted) catalog
// so the saved list, the open tab and the scroll position survive opening a product.
export type CatalogContextValue = {
  /** The store being browsed: its name, WhatsApp number and details. */
  store: CatalogStore;
  /** A WhatsApp link to this store with the message filled in (a general enquiry by default). */
  whatsAppUrl: (text?: string) => string;
  products: CatalogProduct[];
  /** A path inside the catalog for the current domain, e.g. href('/saved'). */
  href: (sub: string) => string;
  /** Saved (wishlist) product ids, in the order they were saved. */
  saved: string[];
  isSaved: (id: string) => boolean;
  /** Saves the product, or removes it when it's already saved. */
  toggleSaved: (id: string) => void;
  clearSaved: () => void;
  /** Takes these products off the Saved list in one go. */
  removeSaved: (ids: readonly string[]) => void;
  /**
   * True when the catalog runs in an iframe (a live demo on a landing page). Navigations then
   * replace the history entry instead of adding one, so the host page's Back closes the demo.
   * Pass it as `replace` on in-catalog Links.
   */
  embedded: boolean;
  /** router.push, or router.replace when embedded. */
  navigate: (url: string, options?: { scroll?: boolean }) => void;
  /** Records that a product page was opened from inside the catalog, so "back" returns there. */
  markInAppNavigation: () => void;
  /** The product page's back button: to where it was opened from, or the catalog home. */
  closeProduct: () => void;
  /** Records that the Products tab was opened from a collection, so its back button returns there. */
  markFromCatalog: () => void;
  /** The Products tab's back button: back to the collection it came from, or the Catalog tab. */
  backToCatalog: () => void;
  /**
   * Opens a `whatsAppUrl(...)` link. In the demo store, instead of messaging the store,
   * it asks the visitor for their own number and opens the enquiry in their own chat.
   */
  openWhatsApp: (url: string) => void;
  /** onClick for `<a href={whatsAppUrl(...)}>` links — the demo dialog in the demo store. */
  onWhatsAppLinkClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
};

export const CatalogContext = createContext<CatalogContextValue | null>(null);

export const useCatalog = () => {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside FurnitureCatalogApp');
  return ctx;
};

// Friendly Vector SVG placeholder with rich wooden colors and subcategory support
export const FriendlyFurniturePlaceholder: React.FC<{
  category: string;
  subCategory?: string;
  colorHex?: string;
  className?: string;
}> = ({ category, subCategory, colorHex = '#8B5A2B', className = 'w-full h-full' }) => {
  const renderVector = () => {
    // Specific detailed designs based on subcategory or category
    const sub = subCategory?.toLowerCase() || '';

    // --- SOFA SUB-DESIGNS ---
    if (category === 'Sofa') {
      if (sub.includes('l-shape')) {
        return (
          <g transform="translate(60, 45)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Main back */}
            <rect x="20" y="10" width="180" height="38" rx="6" fill={colorHex} fillOpacity="0.18" />
            {/* L-extension back */}
            <rect x="20" y="48" width="40" height="90" rx="6" fill={colorHex} fillOpacity="0.22" />
            {/* Main seat cushion */}
            <rect x="60" y="48" width="140" height="50" rx="6" fill={colorHex} fillOpacity="0.35" />
            {/* Chaise cushion */}
            <rect x="20" y="98" width="60" height="60" rx="6" fill={colorHex} fillOpacity="0.4" />
            {/* Armrest right */}
            <rect x="195" y="32" width="22" height="66" rx="5" fill={colorHex} fillOpacity="0.45" />
            {/* Wood Legs */}
            <line x1="26" y1="158" x2="22" y2="175" strokeWidth="4.5" stroke="#6E3D19" />
            <line x1="76" y1="158" x2="76" y2="175" strokeWidth="4.5" stroke="#6E3D19" />
            <line x1="195" y1="98" x2="200" y2="120" strokeWidth="4.5" stroke="#6E3D19" />
            <line x1="130" y1="98" x2="130" y2="120" strokeWidth="3.5" stroke="#6E3D19" strokeOpacity="0.6" />
          </g>
        );
      }
      if (sub.includes('2-seater') || sub.includes('loveseat')) {
        return (
          <g transform="translate(115, 60)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="15" y="8" width="140" height="44" rx="8" fill={colorHex} fillOpacity="0.2" />
            <line x1="85" y1="8" x2="85" y2="52" strokeOpacity="0.4" />
            <rect x="0" y="52" width="170" height="32" rx="6" fill={colorHex} fillOpacity="0.32" />
            <rect x="-12" y="32" width="18" height="52" rx="5" fill={colorHex} fillOpacity="0.4" />
            <rect x="164" y="32" width="18" height="52" rx="5" fill={colorHex} fillOpacity="0.4" />
            <line x1="6" y1="84" x2="2" y2="110" strokeWidth="4.5" stroke="#6E3D19" />
            <line x1="164" y1="84" x2="168" y2="110" strokeWidth="4.5" stroke="#6E3D19" />
          </g>
        );
      }
      if (sub.includes('diwan') || sub.includes('daybed')) {
        return (
          <g transform="translate(85, 65)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Diwan wooden frame */}
            <rect x="15" y="45" width="200" height="30" rx="4" fill={colorHex} fillOpacity="0.3" />
            {/* Mattress top */}
            <rect x="15" y="28" width="200" height="20" rx="4" fill={colorHex} fillOpacity="0.2" />
            {/* Bolster pillows */}
            <rect x="20" y="8" width="26" height="24" rx="10" fill={colorHex} fillOpacity="0.5" />
            <rect x="184" y="8" width="26" height="24" rx="10" fill={colorHex} fillOpacity="0.5" />
            {/* Turned wooden legs */}
            <line x1="28" y1="75" x2="24" y2="108" strokeWidth="5" stroke="#6E3D19" />
            <line x1="202" y1="75" x2="206" y2="108" strokeWidth="5" stroke="#6E3D19" />
            <line x1="115" y1="75" x2="115" y2="108" strokeWidth="4" stroke="#6E3D19" />
          </g>
        );
      }
      // Default 3-Seater Sofa
      return (
        <g transform="translate(100, 60)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="15" y="8" width="170" height="44" rx="8" fill={colorHex} fillOpacity="0.18" />
          <line x1="72" y1="8" x2="72" y2="52" strokeOpacity="0.4" />
          <line x1="128" y1="8" x2="128" y2="52" strokeOpacity="0.4" />
          <rect x="0" y="52" width="200" height="32" rx="6" fill={colorHex} fillOpacity="0.32" />
          <rect x="-12" y="30" width="18" height="52" rx="5" fill={colorHex} fillOpacity="0.4" />
          <rect x="194" y="30" width="18" height="52" rx="5" fill={colorHex} fillOpacity="0.4" />
          <line x1="6" y1="84" x2="2" y2="108" strokeWidth="4.5" stroke="#6E3D19" />
          <line x1="194" y1="84" x2="198" y2="108" strokeWidth="4.5" stroke="#6E3D19" />
          <line x1="100" y1="84" x2="100" y2="108" strokeWidth="3.5" stroke="#6E3D19" strokeOpacity="0.6" />
        </g>
      );
    }

    // --- CHAIR SUB-DESIGNS ---
    if (category === 'Chair') {
      if (sub.includes('study') || sub.includes('office')) {
        return (
          <g transform="translate(135, 45)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Ergonomic back */}
            <rect x="25" y="10" width="80" height="55" rx="10" fill={colorHex} fillOpacity="0.22" />
            <line x1="45" y1="20" x2="85" y2="20" strokeOpacity="0.3" />
            <line x1="45" y1="35" x2="85" y2="35" strokeOpacity="0.3" />
            {/* Seat cushion */}
            <rect x="15" y="65" width="100" height="20" rx="5" fill={colorHex} fillOpacity="0.38" />
            {/* Armrests */}
            <path d="M15,65 L10,45 L25,45" strokeWidth="3.5" />
            <path d="M115,65 L120,45 L105,45" strokeWidth="3.5" />
            {/* Central stem */}
            <line x1="65" y1="85" x2="65" y2="115" strokeWidth="6" stroke="#6E3D19" />
            {/* 5-star base wheels */}
            <line x1="30" y1="125" x2="65" y2="115" strokeWidth="4.5" stroke="#6E3D19" />
            <line x1="100" y1="125" x2="65" y2="115" strokeWidth="4.5" stroke="#6E3D19" />
            <circle cx="30" cy="128" r="3" fill="#6E3D19" />
            <circle cx="100" cy="128" r="3" fill="#6E3D19" />
          </g>
        );
      }
      if (sub.includes('dining')) {
        return (
          <g transform="translate(145, 45)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* High slatted wooden back */}
            <rect x="30" y="8" width="50" height="65" rx="3" fill={colorHex} fillOpacity="0.12" />
            <line x1="42" y1="8" x2="42" y2="73" strokeWidth="2.5" strokeOpacity="0.5" />
            <line x1="55" y1="8" x2="55" y2="73" strokeWidth="2.5" strokeOpacity="0.5" />
            <line x1="68" y1="8" x2="68" y2="73" strokeWidth="2.5" strokeOpacity="0.5" />
            {/* Seat */}
            <rect x="18" y="73" width="74" height="18" rx="4" fill={colorHex} fillOpacity="0.38" />
            {/* Straight tapered legs */}
            <line x1="24" y1="91" x2="18" y2="135" strokeWidth="4" stroke="#6E3D19" />
            <line x1="86" y1="91" x2="92" y2="135" strokeWidth="4" stroke="#6E3D19" />
            <line x1="30" y1="73" x2="30" y2="132" strokeWidth="3.5" stroke="#6E3D19" strokeOpacity="0.6" />
            <line x1="80" y1="73" x2="80" y2="132" strokeWidth="3.5" stroke="#6E3D19" strokeOpacity="0.6" />
          </g>
        );
      }
      // Easy / Lounge Armchair (Default Chair)
      return (
        <g transform="translate(135, 50)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15,10 Q65,-12 115,10 L110,65 Q65,55 20,65 Z" fill={colorHex} fillOpacity="0.2" />
          <line x1="45" y1="5" x2="45" y2="60" strokeOpacity="0.4" />
          <line x1="65" y1="0" x2="65" y2="58" strokeOpacity="0.4" />
          <line x1="85" y1="5" x2="85" y2="60" strokeOpacity="0.4" />
          <rect x="10" y="65" width="110" height="22" rx="5" fill={colorHex} fillOpacity="0.38" />
          <line x1="22" y1="87" x2="12" y2="128" strokeWidth="4.5" stroke="#6E3D19" />
          <line x1="108" y1="87" x2="118" y2="128" strokeWidth="4.5" stroke="#6E3D19" />
          <line x1="40" y1="87" x2="30" y2="122" stroke="#6E3D19" strokeOpacity="0.5" />
          <line x1="90" y1="87" x2="100" y2="122" stroke="#6E3D19" strokeOpacity="0.5" />
        </g>
      );
    }

    // --- DINING SUB-DESIGNS ---
    if (category === 'Dining') {
      if (sub.includes('bench')) {
        return (
          <g transform="translate(90, 75)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Long solid wood bench top */}
            <rect x="10" y="15" width="200" height="22" rx="4" fill={colorHex} fillOpacity="0.38" />
            <rect x="15" y="5" width="190" height="12" rx="3" fill={colorHex} fillOpacity="0.22" />
            {/* A-frame sturdy legs */}
            <line x1="30" y1="37" x2="18" y2="85" strokeWidth="5" stroke="#6E3D19" />
            <line x1="45" y1="37" x2="55" y2="85" strokeWidth="5" stroke="#6E3D19" />
            <line x1="175" y1="37" x2="165" y2="85" strokeWidth="5" stroke="#6E3D19" />
            <line x1="190" y1="37" x2="202" y2="85" strokeWidth="5" stroke="#6E3D19" />
            <line x1="24" y1="62" x2="196" y2="62" strokeWidth="3" stroke="#6E3D19" strokeOpacity="0.5" />
          </g>
        );
      }
      if (sub.includes('bar stool') || sub.includes('stool')) {
        return (
          <g transform="translate(155, 45)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Saddle top */}
            <rect x="15" y="10" width="60" height="16" rx="4" fill={colorHex} fillOpacity="0.4" />
            {/* High tall legs */}
            <line x1="22" y1="26" x2="10" y2="135" strokeWidth="4.5" stroke="#6E3D19" />
            <line x1="68" y1="26" x2="80" y2="135" strokeWidth="4.5" stroke="#6E3D19" />
            {/* Foot rest rings */}
            <ellipse cx="45" cy="95" rx="30" ry="8" strokeWidth="3" stroke="#C68B59" />
            <line x1="18" y1="65" x2="72" y2="65" strokeWidth="2.5" strokeOpacity="0.4" />
          </g>
        );
      }
      if (sub.includes('4-seater') || sub.includes('2-seater')) {
        return (
          <g transform="translate(100, 60)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Left chair */}
            <rect x="0" y="20" width="26" height="38" rx="3" strokeOpacity="0.6" fill={colorHex} fillOpacity="0.12" />
            <line x1="5" y1="58" x2="5" y2="95" strokeWidth="3" stroke="#6E3D19" />
            <line x1="22" y1="58" x2="22" y2="95" strokeWidth="3" stroke="#6E3D19" />
            {/* Compact table */}
            <rect x="32" y="28" width="135" height="20" rx="4" fill={colorHex} fillOpacity="0.35" />
            <line x1="45" y1="48" x2="42" y2="105" strokeWidth="5" stroke="#6E3D19" />
            <line x1="155" y1="48" x2="158" y2="105" strokeWidth="5" stroke="#6E3D19" />
            {/* Right chair */}
            <rect x="174" y="20" width="26" height="38" rx="3" strokeOpacity="0.6" fill={colorHex} fillOpacity="0.12" />
            <line x1="178" y1="58" x2="178" y2="95" strokeWidth="3" stroke="#6E3D19" />
            <line x1="195" y1="58" x2="195" y2="95" strokeWidth="3" stroke="#6E3D19" />
          </g>
        );
      }
      // 6-Seater Family Dining Set (Default Dining)
      return (
        <g transform="translate(90, 60)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="18" width="30" height="42" rx="3" strokeOpacity="0.6" fill={colorHex} fillOpacity="0.12" />
          <line x1="5" y1="60" x2="5" y2="98" strokeWidth="3.5" stroke="#6E3D19" />
          <line x1="25" y1="60" x2="25" y2="98" strokeWidth="3.5" stroke="#6E3D19" />
          <rect x="35" y="28" width="150" height="22" rx="4" fill={colorHex} fillOpacity="0.35" />
          <line x1="50" y1="50" x2="46" y2="108" strokeWidth="5" stroke="#6E3D19" />
          <line x1="170" y1="50" x2="174" y2="108" strokeWidth="5" stroke="#6E3D19" />
          <line x1="50" y1="84" x2="170" y2="84" strokeWidth="2.5" strokeOpacity="0.3" />
          <rect x="190" y="18" width="30" height="42" rx="3" strokeOpacity="0.6" fill={colorHex} fillOpacity="0.12" />
          <line x1="195" y1="60" x2="195" y2="98" strokeWidth="3.5" stroke="#6E3D19" />
          <line x1="215" y1="60" x2="215" y2="98" strokeWidth="3.5" stroke="#6E3D19" />
        </g>
      );
    }

    // --- BED SUB-DESIGNS ---
    if (category === 'Bed') {
      if (sub.includes('bunk')) {
        return (
          <g transform="translate(100, 20)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Corner posts */}
            <line x1="10" y1="0" x2="10" y2="200" strokeWidth="5" stroke="#6E3D19" />
            <line x1="170" y1="0" x2="170" y2="200" strokeWidth="5" stroke="#6E3D19" />
            {/* Top bunk with safety rail */}
            <line x1="10" y1="22" x2="125" y2="22" strokeWidth="3.5" stroke="#6E3D19" />
            <rect x="16" y="38" width="148" height="12" rx="4" fill={colorHex} fillOpacity="0.2" />
            <rect x="10" y="50" width="160" height="16" rx="3" fill={colorHex} fillOpacity="0.38" />
            {/* Bottom bunk */}
            <rect x="16" y="148" width="148" height="12" rx="4" fill={colorHex} fillOpacity="0.2" />
            <rect x="10" y="160" width="160" height="16" rx="3" fill={colorHex} fillOpacity="0.38" />
            {/* Ladder */}
            <line x1="182" y1="50" x2="182" y2="200" strokeWidth="3" stroke="#6E3D19" />
            <line x1="202" y1="50" x2="202" y2="200" strokeWidth="3" stroke="#6E3D19" />
            {[80, 110, 140, 170].map(y => (
              <line key={y} x1="182" y1={y} x2="202" y2={y} strokeWidth="2.5" stroke="#6E3D19" />
            ))}
          </g>
        );
      }
      // King / Queen / Single / Storage / Four Poster (side view)
      const isStorage = sub.includes('storage') || sub.includes('hydraulic');
      const isPoster = sub.includes('poster');
      const frameBottom = isStorage ? 164 : 150;
      return (
        <g transform="translate(82, 35)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {isPoster && (
            <>
              <line x1="8" y1="0" x2="8" y2="40" strokeWidth="4" stroke="#6E3D19" />
              <line x1="232" y1="0" x2="232" y2="88" strokeWidth="4" stroke="#6E3D19" />
              <line x1="8" y1="0" x2="232" y2="0" strokeWidth="3" stroke="#6E3D19" strokeOpacity="0.6" />
            </>
          )}
          {/* Headboard */}
          <rect x="0" y="40" width="20" height="110" rx="4" fill={colorHex} fillOpacity="0.4" />
          {/* Pillow & mattress */}
          <rect x="26" y="92" width="46" height="18" rx="8" fill={colorHex} fillOpacity="0.45" />
          <rect x="20" y="108" width="206" height="22" rx="5" fill={colorHex} fillOpacity="0.18" />
          {/* Bed frame (deeper box for storage beds) */}
          <rect x="20" y="130" width="212" height={frameBottom - 130} rx="3" fill={colorHex} fillOpacity="0.35" />
          {isStorage && (
            <>
              <line x1="90" y1="134" x2="90" y2="160" strokeOpacity="0.4" />
              <line x1="160" y1="134" x2="160" y2="160" strokeOpacity="0.4" />
              <line x1="45" y1="147" x2="65" y2="147" strokeWidth="2.5" stroke="#C68B59" />
              <line x1="115" y1="147" x2="135" y2="147" strokeWidth="2.5" stroke="#C68B59" />
              <line x1="185" y1="147" x2="205" y2="147" strokeWidth="2.5" stroke="#C68B59" />
            </>
          )}
          {/* Footboard */}
          <rect x="226" y="88" width="12" height="62" rx="3" fill={colorHex} fillOpacity="0.4" />
          {/* Legs */}
          <line x1="10" y1="150" x2="10" y2="176" strokeWidth="5" stroke="#6E3D19" />
          <line x1="232" y1={frameBottom} x2="232" y2="176" strokeWidth="5" stroke="#6E3D19" />
        </g>
      );
    }

    // --- WARDROBE SUB-DESIGNS ---
    if (category === 'Wardrobe') {
      const sliding = sub.includes('sliding');
      const doors = sub.includes('4-door') ? 4 : sub.includes('3-door') ? 3 : 2;
      const doorW = 40;
      const width = sliding ? 130 : doors * doorW;
      return (
        <g transform={`translate(${200 - width / 2}, 28)`} stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Crown & body */}
          <rect x="-6" y="0" width={width + 12} height="10" rx="2" fill={colorHex} fillOpacity="0.45" />
          <rect x="0" y="10" width={width} height="150" rx="2" fill={colorHex} fillOpacity="0.15" />
          {sliding ? (
            <>
              {/* Overlapping sliding panels on a top track */}
              <line x1="2" y1="15" x2={width - 2} y2="15" strokeWidth="2" strokeOpacity="0.5" />
              <rect x="4" y="18" width="68" height="138" rx="2" fill={colorHex} fillOpacity="0.28" />
              <rect x="58" y="18" width="68" height="138" rx="2" fill={colorHex} fillOpacity="0.2" />
              <line x1="64" y1="70" x2="64" y2="100" strokeWidth="3" stroke="#C68B59" />
              <line x1="118" y1="70" x2="118" y2="100" strokeWidth="3" stroke="#C68B59" />
            </>
          ) : (
            Array.from({ length: doors }, (_, i) => (
              <g key={i}>
                <rect x={i * doorW + 3} y="14" width={doorW - 6} height="142" rx="2" fill={colorHex} fillOpacity="0.25" />
                <circle cx={i % 2 === 0 ? i * doorW + doorW - 9 : i * doorW + 9} cy="85" r="2.5" fill="#C68B59" stroke="none" />
              </g>
            ))
          )}
          {/* Plinth & legs */}
          <rect x="-2" y="160" width={width + 4} height="10" rx="2" fill={colorHex} fillOpacity="0.4" />
          <line x1="6" y1="170" x2="6" y2="182" strokeWidth="5" stroke="#6E3D19" />
          <line x1={width - 6} y1="170" x2={width - 6} y2="182" strokeWidth="5" stroke="#6E3D19" />
        </g>
      );
    }

    // --- DRESSER SUB-DESIGNS ---
    if (category === 'Dresser') {
      if (sub.includes('chest')) {
        return (
          <g transform="translate(140, 40)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <rect x="0" y="0" width="120" height="10" rx="2" fill={colorHex} fillOpacity="0.45" />
            <rect x="4" y="10" width="112" height="135" rx="2" fill={colorHex} fillOpacity="0.15" />
            {[0, 1, 2, 3, 4].map(i => (
              <g key={i}>
                <rect x="10" y={16 + i * 25} width="100" height="21" rx="2" fill={colorHex} fillOpacity="0.28" />
                <circle cx="60" cy={26.5 + i * 25} r="2.5" fill="#C68B59" stroke="none" />
              </g>
            ))}
            <line x1="12" y1="145" x2="10" y2="162" strokeWidth="5" stroke="#6E3D19" />
            <line x1="108" y1="145" x2="110" y2="162" strokeWidth="5" stroke="#6E3D19" />
          </g>
        );
      }
      if (sub.includes('wall')) {
        return (
          <g transform="translate(130, 30)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Mirror */}
            <rect x="25" y="0" width="90" height="110" rx="6" fill={colorHex} fillOpacity="0.12" />
            <rect x="33" y="8" width="74" height="94" rx="4" fill="#DDEBF0" fillOpacity="0.7" strokeOpacity="0.5" />
            <line x1="47" y1="32" x2="67" y2="16" stroke="#FFFFFF" strokeWidth="3" />
            {/* Floating drawer unit */}
            <rect x="0" y="120" width="140" height="34" rx="3" fill={colorHex} fillOpacity="0.38" />
            <line x1="70" y1="124" x2="70" y2="150" strokeOpacity="0.4" />
            <circle cx="35" cy="137" r="2.5" fill="#C68B59" stroke="none" />
            <circle cx="105" cy="137" r="2.5" fill="#C68B59" stroke="none" />
          </g>
        );
      }
      // Dressing Table with Mirror (adds a stool for vanity sets)
      const withStool = sub.includes('stool') || sub.includes('vanity');
      return (
        <g transform={`translate(${withStool ? 90 : 125}, 12)`} stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Oval mirror */}
          <ellipse cx="75" cy="55" rx="45" ry="55" fill={colorHex} fillOpacity="0.15" />
          <ellipse cx="75" cy="55" rx="36" ry="46" fill="#DDEBF0" fillOpacity="0.7" strokeOpacity="0.5" />
          <line x1="58" y1="40" x2="74" y2="22" stroke="#FFFFFF" strokeWidth="3" />
          {/* Table top & drawers */}
          <rect x="0" y="112" width="150" height="12" rx="2" fill={colorHex} fillOpacity="0.45" />
          <rect x="6" y="124" width="138" height="34" rx="2" fill={colorHex} fillOpacity="0.25" />
          <line x1="52" y1="124" x2="52" y2="158" strokeOpacity="0.4" />
          <line x1="98" y1="124" x2="98" y2="158" strokeOpacity="0.4" />
          {[29, 75, 121].map(cx => (
            <circle key={cx} cx={cx} cy="141" r="2.5" fill="#C68B59" stroke="none" />
          ))}
          <line x1="12" y1="158" x2="10" y2="210" strokeWidth="4.5" stroke="#6E3D19" />
          <line x1="138" y1="158" x2="140" y2="210" strokeWidth="4.5" stroke="#6E3D19" />
          {withStool && (
            <>
              <rect x="170" y="160" width="50" height="14" rx="6" fill={colorHex} fillOpacity="0.45" />
              <line x1="178" y1="174" x2="174" y2="210" strokeWidth="4" stroke="#6E3D19" />
              <line x1="212" y1="174" x2="216" y2="210" strokeWidth="4" stroke="#6E3D19" />
            </>
          )}
        </g>
      );
    }

    // --- CENTER TABLE SUB-DESIGNS (also the fallback for any other category) ---
    if (sub.includes('nesting')) {
      return (
        <g transform="translate(110, 55)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Large table */}
          <ellipse cx="80" cy="20" rx="80" ry="15" fill={colorHex} fillOpacity="0.38" />
          <line x1="15" y1="28" x2="10" y2="115" strokeWidth="4.5" stroke="#6E3D19" />
          <line x1="145" y1="28" x2="150" y2="115" strokeWidth="4.5" stroke="#6E3D19" />
          {/* Smaller table tucked in front */}
          <ellipse cx="120" cy="60" rx="60" ry="12" fill={colorHex} fillOpacity="0.3" />
          <line x1="70" y1="66" x2="66" y2="115" strokeWidth="4" stroke="#6E3D19" />
          <line x1="170" y1="66" x2="174" y2="115" strokeWidth="4" stroke="#6E3D19" />
        </g>
      );
    }
    if (sub.includes('round')) {
      return (
        <g transform="translate(110, 70)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Round top on a pedestal base */}
          <ellipse cx="90" cy="20" rx="90" ry="18" fill={colorHex} fillOpacity="0.38" />
          <line x1="90" y1="38" x2="90" y2="95" strokeWidth="8" stroke="#6E3D19" />
          <ellipse cx="90" cy="100" rx="45" ry="8" fill={colorHex} fillOpacity="0.3" />
        </g>
      );
    }
    // Rectangular / Storage / Lift-Top Center Table (drawers instead of a shelf for storage)
    const hasDrawers = sub.includes('storage');
    return (
      <g transform="translate(100, 70)" stroke={colorHex} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Low table top with inlay line */}
        <rect x="10" y="18" width="180" height="18" rx="3" fill={colorHex} fillOpacity="0.38" />
        <line x1="40" y1="27" x2="160" y2="27" stroke="#C68B59" strokeWidth="2" />
        {hasDrawers ? (
          <>
            <rect x="25" y="36" width="70" height="30" rx="2" fill={colorHex} fillOpacity="0.22" />
            <rect x="105" y="36" width="70" height="30" rx="2" fill={colorHex} fillOpacity="0.22" />
            <circle cx="60" cy="51" r="2.5" fill="#C68B59" stroke="none" />
            <circle cx="140" cy="51" r="2.5" fill="#C68B59" stroke="none" />
          </>
        ) : (
          <rect x="25" y="55" width="150" height="10" rx="2" fill={colorHex} fillOpacity="0.2" />
        )}
        {/* Four legs */}
        <line x1="20" y1="36" x2="16" y2="88" strokeWidth="4.5" stroke="#6E3D19" />
        <line x1="180" y1="36" x2="184" y2="88" strokeWidth="4.5" stroke="#6E3D19" />
        <line x1="45" y1="36" x2="42" y2="85" strokeWidth="3" stroke="#6E3D19" strokeOpacity="0.6" />
        <line x1="155" y1="36" x2="158" y2="85" strokeWidth="3" stroke="#6E3D19" strokeOpacity="0.6" />
      </g>
    );
  };

  // Spaces and "&" in subcategory names would break the url(#id) reference.
  const patternId = `pat-${category}-${subCategory || 'all'}`.replace(/[^A-Za-z0-9-]/g, '-');

  return (
    <div className={`relative overflow-hidden bg-gradient-to-b from-[#FDFBF7] to-[#F3EDE3] flex items-center justify-center select-none ${className}`}>
      <svg className="absolute inset-0 w-full h-full opacity-15 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={patternId} width="28" height="28" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="28" y2="0" stroke="#8B5A2B" strokeWidth="0.5" />
            <line x1="0" y1="0" x2="0" y2="28" stroke="#8B5A2B" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      <svg viewBox="0 0 400 240" className="w-[85%] h-[85%] z-10 transition-transform duration-500 ease-out group-hover:scale-105">
        {renderVector()}
      </svg>
    </div>
  );
};

// Placeholder for products outside furniture: a soft tile with the category's icon.
export const CategoryIconPlaceholder: React.FC<{ category: string; className?: string }> = ({
  category,
  className = 'w-full h-full',
}) => {
  return (
    <div
      className={`flex items-center justify-center bg-neutral-100 text-neutral-400 select-none ${className}`}
      aria-hidden
    >
      <CategoryIcon category={category} className="h-[38%] w-[38%] max-h-16 max-w-16" strokeWidth={1.4} />
    </div>
  );
};

/** The drawn furniture placeholder for furniture categories, an icon tile for everything else. */
export const ProductPlaceholder: React.FC<{
  category: string;
  subCategory?: string;
  colorHex?: string;
  className?: string;
}> = ({ category, subCategory, colorHex, className = 'w-full h-full' }) =>
  isFurnitureCategory(category) ? (
    <FriendlyFurniturePlaceholder category={category} subCategory={subCategory} colorHex={colorHex} className={className} />
  ) : (
    <CategoryIconPlaceholder category={category} className={className} />
  );

// WhatsApp Brand Icon
export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={`fill-current shrink-0 ${className}`} viewBox="0 0 24 24">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
  </svg>
);

// The product's main photo (uploaded in the admin panel), or the drawn
// placeholder when it has none. The parent must be position: relative.
export const ProductVisual: React.FC<{ product: CatalogProduct; sizes: string; fit?: 'cover' | 'contain' }> = ({
  product,
  sizes,
  fit = 'cover',
}) =>
  product.mainImageUrl ? (
    <Image
      src={product.mainImageUrl}
      alt={product.productName}
      fill
      sizes={sizes}
      className={`${fit === 'contain' ? 'object-contain' : 'object-cover'} transition-transform duration-500 ease-out group-hover:scale-105`}
    />
  ) : (
    <ProductPlaceholder
      category={product.categoryName}
      subCategory={product.subcategoryName}
      colorHex={product.colors[0]?.hex || '#8B5A2B'}
      className="w-full h-full"
    />
  );

// The store's logo, or its first letter on a dark tile when it has none.
// `className` sets the size, corners and text size; `sizes` is the logo's display width.
export const StoreMark: React.FC<{ store: CatalogStore; className: string; sizes: string }> = ({ store, className, sizes }) =>
  store.logo ? (
    <span className={`relative block shrink-0 overflow-hidden bg-white ring-1 ring-inset ring-neutral-200 ${className}`}>
      <Image src={store.logo} alt={`${store.name} logo`} fill sizes={sizes} className="object-contain" />
    </span>
  ) : (
    <span className={`flex shrink-0 items-center justify-center bg-neutral-900 font-bold text-white ${className}`} aria-hidden>
      {store.initial}
    </span>
  );

// The burst when a product is saved: 8 sparks flying out in a circle, in warm colours.
const SPARKS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
  const distance = i % 2 ? 18 : 24;
  return {
    dx: `${Math.round(Math.cos(angle) * distance)}px`,
    dy: `${Math.round(Math.sin(angle) * distance)}px`,
    color: ['#ef4444', '#f472b6', '#f59e0b', '#fb7185'][i % 4],
  };
});

// How long the burst stays in the page: the longest of its animations, plus a little.
const BURST_MS = 1100;
// The burst's pieces are invisible unless their animation is running (an animation
// overrides this), so nothing is left behind if it can't play.
const HIDDEN: React.CSSProperties = { opacity: 0 };

// Heart toggle that saves a product to the Saved tab: one heart, outlined when not
// saved and filled red when saved; each tap flips it. Saving also plays a short burst
// (the heart pops, a ring and sparks fly out, a small heart floats up) that is removed
// from the page when it ends; unsaving gives the heart a quick squeeze. `className` sets
// size, placement and the idle look; `savedClassName` is added while it's saved.
// (Motion lives in furniture-catalog.css and is off under reduced motion.)
export const SaveButton: React.FC<{
  product: CatalogProduct;
  className?: string;
  savedClassName?: string;
  iconClassName?: string;
}> = ({ product, className = '', savedClassName = '', iconClassName = 'h-4 w-4' }) => {
  const { isSaved, toggleSaved } = useCatalog();
  const saved = isSaved(product.id);
  // Bumped on every tap, so the heart's animation replays even on quick repeat taps.
  const [anim, setAnim] = useState<{ kind: 'save' | 'unsave'; n: number } | null>(null);
  // The burst on screen (its tap number), or null once it has finished.
  const [burst, setBurst] = useState<number | null>(null);
  const burstTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(burstTimer.current), []);

  const toggle = () => {
    const n = (anim?.n ?? 0) + 1;
    toggleSaved(product.id);
    setAnim({ kind: saved ? 'unsave' : 'save', n });
    window.clearTimeout(burstTimer.current);
    if (saved) {
      setBurst(null);
    } else {
      setBurst(n);
      burstTimer.current = window.setTimeout(() => setBurst(null), BURST_MS);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${product.productName} from saved` : `Save ${product.productName}`}
      title={saved ? 'Remove from saved' : 'Save'}
      className={`relative flex items-center justify-center transition-colors ${
        saved ? `text-red-500 ${savedClassName}` : 'text-neutral-700'
      } ${className}`}
    >
      <Heart
        key={anim?.n ?? 0}
        className={`${iconClassName} ${saved ? 'fill-current' : ''} ${
          anim ? (anim.kind === 'save' ? 'fc-heart-pop' : 'fc-heart-squeeze') : ''
        }`}
      />
      {burst !== null && (
        <span key={burst} aria-hidden className="pointer-events-none absolute inset-0">
          <span className="fc-heart-ring absolute left-1/2 top-1/2" style={HIDDEN} />
          {SPARKS.map((s, i) => (
            <span
              key={i}
              className="fc-heart-spark absolute left-1/2 top-1/2 h-1.5 w-1.5 rounded-full"
              style={{ ...HIDDEN, background: s.color, '--dx': s.dx, '--dy': s.dy } as React.CSSProperties}
            />
          ))}
          <Heart className="fc-heart-float absolute left-1/2 top-1/2 h-3 w-3 fill-current text-red-500" style={HIDDEN} />
        </span>
      )}
    </button>
  );
};

// Desktop sections sit on a light grey page as white panels: a hairline border and a
// soft shadow. On phones the panel styles are off and sections run edge to edge.
export const SECTION_PANEL =
  'md:border md:border-neutral-200 md:bg-white md:shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_-1px_rgba(0,0,0,0.04)]';
// A section's small heading (desktop panels, Store info).
export const SECTION_LABEL = 'text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-500';

// The product grid: two columns on phones, up to five on wide screens. Phones: edge to
// edge, two photos per row with a thin gap between them (-mx-3 undoes <main>'s px-3).
export const PRODUCT_GRID =
  'grid grid-cols-2 gap-x-1 -mx-3 md:mx-0 md:grid-cols-3 md:gap-x-5 md:gap-y-7 lg:grid-cols-4 xl:grid-cols-5';

const CARD_SIZES = '(min-width: 1280px) 240px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw';
/** A card that is the full width of a phone screen (a grid with a single product). */
export const WIDE_CARD_SIZES = '(min-width: 1280px) 240px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 100vw';
// Photos on a card; the product page shows them all.
const MAX_CARD_PHOTOS = 5;

// A card with several photos. Phones (touch, no hover): swipe through them; there's no
// hover effect. Desktop: the second photo fades in while the pointer is on the card.
// No dots: the photo stays clean (the product page shows how many there are).
const CardPhotos: React.FC<{ product: CatalogProduct; images: string[]; sizes: string }> = ({ product, images, sizes }) => {
  return (
    <>
      {/* Swipeable on touch screens; fixed on the first photo on screens with a mouse
          or trackpad ([@media(hover:hover)], the same condition Tailwind's hover: uses).
          The gap keeps the next photo out of view: a card is often a fraction of a pixel
          wide (half of a 375px screen), and without it a sliver of the next photo shows
          at the right edge. It's only seen, as a thin grey line, mid-swipe. */}
      <div
        className="flex h-full gap-1 overflow-x-auto snap-x snap-mandatory overscroll-x-contain no-scrollbar [@media(hover:hover)]:overflow-x-hidden"
      >
        {images.map((src, i) => (
          <div key={src} className="relative h-full w-full shrink-0 snap-start snap-always">
            <Image
              src={src}
              alt={i === 0 ? product.productName : ''}
              fill
              sizes={sizes}
              draggable={false}
              className="object-cover"
            />
          </div>
        ))}
      </div>

      {/* Desktop: the second photo, faded in on hover. Not rendered on touch screens
          (display: none), so phones never download it twice. Its own background hides
          the first photo where the second one doesn't fill the square. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden bg-neutral-100 opacity-0 transition-opacity duration-300 group-hover:opacity-100 [@media(hover:hover)]:block"
      >
        <Image src={images[1]} alt="" fill sizes={sizes} draggable={false} className="object-cover" />
      </div>
    </>
  );
};

// Image-first product card: a square photo, then just name + price.
// The card links to the product's own page (where it can be added to the cart or saved).
export const ProductCard: React.FC<{ product: CatalogProduct; sizes?: string }> = ({ product, sizes = CARD_SIZES }) => {
  const { href, embedded, markInAppNavigation } = useCatalog();
  const hasDiscount = hasPrice(product) && product.originalPrice > product.price;
  // The cover first, then the others (the cover may also be in `images`).
  const photos = [...new Set([product.mainImageUrl, ...product.images].filter(Boolean))].slice(0, MAX_CARD_PHOTOS);

  return (
    <article className="relative group">
      <Link
        href={href(productSubPath(product.id))}
        scroll={false}
        replace={embedded}
        onClick={markInAppNavigation}
        onPointerDown={tapRipple}
        className="flex flex-col active:scale-[0.97] transition-transform duration-150"
      >
        {/* Square corners. Phones: no shadow either, so the photos meet edge to edge.
            The tap ripple is drawn on the photo, so the card's shadow isn't clipped. */}
        <div
          data-ripple-host
          className="relative aspect-square overflow-hidden bg-neutral-100 md:shadow-[0_2px_12px_rgba(0,0,0,0.05)] md:group-hover:shadow-[0_10px_24px_rgba(0,0,0,0.10)] transition-shadow duration-300"
        >
          {photos.length > 1 ? (
            <CardPhotos product={product} images={photos} sizes={sizes} />
          ) : (
            <ProductVisual product={product} sizes={sizes} />
          )}
        </div>

        {/* Phones: padded in from the screen edge, with room before the next row. */}
        <div className="px-2.5 pb-3.5 pt-2 md:px-1 md:pb-0">
          <h2 className="text-[10px] md:text-xs font-medium text-neutral-600 line-clamp-1 group-hover:text-neutral-900 transition-colors">
            {product.productName}
          </h2>
          {hasPrice(product) && (
            <p className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[13px] md:text-sm font-bold text-[#111111]">{formatINR(product.price)}</span>
              {hasDiscount && (
                <span className="text-[10px] md:text-[11px] text-neutral-400 line-through">{formatINR(product.originalPrice)}</span>
              )}
            </p>
          )}
        </div>
      </Link>
    </article>
  );
};

// A titled row of small product cards (photo, name, price) that scrolls sideways:
// "Recently viewed", "You may also like", "Similar products". About 2.6 cards show on
// phones (the next one peeks in, so it reads as scrollable) and 6 on desktop.
// `titleClassName` and `listClassName` line the title and the row up with the page's
// padding (the row usually runs to the screen edge on phones).
export const ProductRail: React.FC<{
  title: string;
  products: CatalogProduct[];
  className?: string;
  titleClassName?: string;
  listClassName?: string;
}> = ({ title, products, className = '', titleClassName = '', listClassName = '' }) => {
  const { href, embedded, markInAppNavigation } = useCatalog();
  if (!products.length) return null;

  return (
    <section aria-label={title} className={className}>
      <h2 className={`text-[13px] font-bold text-[#111111] md:text-[15px] ${titleClassName}`}>{title}</h2>
      <ul className={`mt-2.5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 no-scrollbar md:mt-3 md:gap-4 ${listClassName}`}>
        {products.map((p) => {
          const photo = p.mainImageUrl || p.images[0];
          return (
            <li key={p.id} className="w-[38%] shrink-0 snap-start md:w-[calc((100%-5*1rem)/6)]">
              <Link
                href={href(productSubPath(p.id))}
                scroll={false}
                replace={embedded}
                onClick={markInAppNavigation}
                onPointerDown={tapRipple}
                className="group relative block overflow-hidden transition-transform duration-150 active:scale-[0.97]"
              >
                <span className="relative block aspect-square overflow-hidden bg-neutral-100">
                  {photo ? (
                    <Image
                      src={photo}
                      alt=""
                      fill
                      sizes="(min-width: 768px) 200px, 38vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <ProductVisual product={p} sizes="200px" />
                  )}
                </span>
                <span className="mt-1.5 line-clamp-1 text-[10px] font-medium text-neutral-600 md:text-[11px]">{p.productName}</span>
                {hasPrice(p) && <span className="block text-xs font-bold tabular-nums text-[#111111]">{formatINR(p.price)}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

// Category picker card: a small thumbnail on the left, the name on the right. Furniture
// categories use their cut-out photo (multiply blends its white background into the grey
// thumbnail box); others show a product photo (`photo`), or their icon. Selected: dark.
export const CategoryBox: React.FC<{ category: string; photo?: string; active?: boolean; onClick: () => void }> = ({
  category,
  photo,
  active,
  onClick,
}) => {
  const image = findCategory(category)?.image;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      onPointerDown={tapRipple}
      className={`group relative flex h-12 w-full items-center gap-2 overflow-hidden border pl-1.5 pr-3 text-left transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] md:h-14 ${
        active
          ? 'border-neutral-900 bg-neutral-900 text-white'
          : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-400'
      }`}
    >
      {/* Small thumbnail on the left. The cut-out photo multiplies its white background into
          the grey box, so it stays on a light fill even when the card is selected. */}
      <span className="relative h-9 w-9 shrink-0 overflow-hidden bg-neutral-100 md:h-11 md:w-11">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            sizes="44px"
            className="object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-110"
          />
        ) : photo ? (
          <Image
            src={photo}
            alt=""
            fill
            sizes="44px"
            className="object-cover transition-transform duration-300 group-hover:scale-110"
          />
        ) : (
          <span className="absolute inset-0 p-1">
            <ProductPlaceholder category={category} className="h-full w-full" />
          </span>
        )}
      </span>
      <span
        className={`whitespace-nowrap text-[11px] leading-tight md:text-xs ${
          active ? 'font-semibold' : active === false ? 'font-medium text-neutral-600' : 'font-medium'
        }`}
      >
        {categoryLabel(category)}
      </span>
    </button>
  );
};
