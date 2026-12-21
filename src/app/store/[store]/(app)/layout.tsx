import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { plusJakarta, poppins } from "@/fonts/store";
import FurnitureCatalogApp from "@/components/furniture-catalog/FurnitureCatalogApp";
import StoreUnavailable from "@/components/furniture-catalog/StoreUnavailable";
import { getStoreCatalog, isInactive } from "@/lib/catalogProducts";
import { CATALOG_ICONS } from "@/lib/catalogDomain";
import { productCount, shareTags, storeShareImage } from "@/lib/shareMeta";
import { categoryLabel, sortCategoryNames, storeTypeLabel } from "@/lib/taxonomy";

// The demo store is AllAboutWeb's live demo, so a shared link previews the e-catalog
// offer (image + pitch) rather than the store. Product links override this with
// their own photo and price.
const DEMO_SHARE = {
  title: "Get your own e-catalog — see the live demo",
  description:
    "No hosting, no domain — we manage everything. Just send your products and get a live catalog link with always-updated prices.",
  // JPG, not WebP: WhatsApp shows the large preview card more reliably for JPG/PNG.
  image: {
    url: "https://aawsite.s3.ap-south-1.amazonaws.com/website/landing/sharing/diwali-e-catalog.jpg",
    width: 1024,
    height: 541,
    type: "image/jpeg",
    alt: "Get your catalog & showcase your products — AllAboutWeb e-catalog",
  },
};

export async function generateMetadata({ params }: LayoutProps<"/store/[store]">): Promise<Metadata> {
  const catalog = await getStoreCatalog((await params).store);
  if (!catalog) return { title: "Store not found", icons: CATALOG_ICONS };
  if (isInactive(catalog)) return { title: `${catalog.name} · Store unavailable`, robots: { index: false }, icons: CATALOG_ICONS };
  const { store, products } = catalog;

  // What the owner typed as "Type of store", or one made from what it sells ("Furniture store").
  const storeType = storeTypeLabel(store.category, store.businessTypes);
  const description =
    [store.tagline, storeType].filter(Boolean).join(" · ") || `Browse ${store.name}'s catalog and enquire on WhatsApp.`;

  // A shared store link: the store's name and what it sells ("Sofas, Beds, Dining and
  // more · 48 products"), with its cover photo, else a product photo, else its logo.
  const categories = sortCategoryNames(products.map((p) => p.categoryName).filter(Boolean)).map(categoryLabel);
  const selling = categories.length
    ? `${categories.slice(0, 3).join(", ")}${categories.length > 3 ? " and more" : ""} · ${productCount(products.length)}.`
    : "";
  const share = store.isDemo
    ? DEMO_SHARE
    : {
        // "Nilgiri Furniture · Solid Wood Furniture Store"
        title: [store.name, storeType].filter(Boolean).join(" · "),
        // "Solid Wood. Sofas, Beds, Dining and more · 48 products. Browse the catalog and enquire on WhatsApp."
        description: [store.tagline && `${store.tagline}.`, selling, "Browse the catalog and enquire on WhatsApp."]
          .filter(Boolean)
          .join(" "),
        // Its cover photo, else a product photo, else its logo, else a card with its name.
        image: { ...storeShareImage(store.slug), alt: store.name },
      };

  return {
    // Tab pages set just their own name: "Saved | Demo Store".
    title: { default: store.name, template: `%s | ${store.name}` },
    description,
    icons: CATALOG_ICONS,
    ...shareTags({ siteName: store.name, ...share }),
  };
}

// A store's details and products come from its admin panel (Firestore) through the
// public API, refreshed right after every admin change and otherwise hourly (see getStoreCatalog).
// The catalog lives in this layout so it stays mounted while product pages
// (`children`) open on top of it — tab, scroll and saved list are kept.
export default async function StoreCatalogLayout({ children, params }: LayoutProps<"/store/[store]">) {
  const catalog = await getStoreCatalog((await params).store);
  if (!catalog) notFound();
  // Switched off by a Catalog24 admin: no products, no product pages.
  if (isInactive(catalog)) return <StoreUnavailable name={catalog.name} />;

  return (
    <div
      className={`${plusJakarta.variable} ${poppins.variable} furniture-catalog flex-1 bg-white text-[#111111] antialiased selection:bg-[#111111] selection:text-white`}
    >
      <FurnitureCatalogApp store={catalog.store} products={catalog.products}>
        {children}
      </FurnitureCatalogApp>
    </div>
  );
}
