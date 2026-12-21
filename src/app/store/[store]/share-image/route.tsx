import type { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { storeUrlFor } from "@/lib/catalogDomain";
import type { CatalogStore } from "@/lib/catalogStore";
import { getStoreCatalog, isInactive } from "@/lib/catalogProducts";
import { firstPhoto } from "@/lib/shareMeta";
import { storeTypeLabel } from "@/lib/taxonomy";

// The picture WhatsApp (and other apps) show when a store or product link is shared:
// <store>.catalog24.in/share-image, or /share-image?product=<id> for a product page.
//
// Store photos are WebP, which WhatsApp often won't show (it falls back to the site
// icon, the Catalog24 logo), so this always answers with a JPEG or PNG:
// - a product link: the product's photo
// - a store link: its cover photo, else a product photo, else its logo
// - nothing to show: a card with the store's initial, name and link, so a new store
//   still gets a preview of its own instead of the Catalog24 logo.

const WIDTH = 1200;
const HEIGHT = 630;
// A day in browsers and the CDN; stale copies are fine for a week while a fresh one is made.
const CACHE_CONTROL = "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800";

async function download(url: string): Promise<Buffer | null> {
  // Not kept in Next's data cache (photos can be larger than its 2 MB limit); the
  // finished picture is cached instead (CACHE_CONTROL).
  const res = await fetch(url, { cache: "no-store" });
  return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
}

const jpeg = (body: Buffer) =>
  new Response(new Uint8Array(body), { headers: { "Content-Type": "image/jpeg", "Cache-Control": CACHE_CONTROL } });

// A photo in the wide preview frame: the whole photo, centred, over a blurred copy of
// itself filling the sides (cropping would cut off the product). See-through parts are
// white.
async function photoCard(photo: Buffer) {
  const flat = await sharp(photo).rotate().flatten({ background: "#ffffff" }).toBuffer();
  const backdrop = await sharp(flat).resize(WIDTH, HEIGHT, { fit: "cover" }).blur(40).modulate({ brightness: 0.95 }).toBuffer();
  const front = await sharp(flat).resize(WIDTH, HEIGHT, { fit: "inside" }).toBuffer();
  return sharp(backdrop).composite([{ input: front, gravity: "center" }]).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
}

// A logo: centred on white with room around it.
async function logoCard(logo: Buffer) {
  const mark = await sharp(logo).rotate().resize(860, 380, { fit: "inside" }).toBuffer();
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#ffffff" } })
    .composite([{ input: mark, gravity: "center" }])
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}

// No picture at all: the store's initial, name, what it sells and its link.
function brandCard(store: CatalogStore) {
  const kind = store.tagline || storeTypeLabel(store.category, store.businessTypes);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 96px",
          background: "linear-gradient(135deg, #111111 0%, #2b2b2b 100%)",
          color: "#ffffff",
        }}
      >
        <div
          style={{
            width: 260,
            height: 260,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 40,
            background: "#ffffff",
            color: "#111111",
            fontSize: 150,
            fontWeight: 700,
          }}
        >
          {store.initial}
        </div>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>{store.name}</div>
          {kind && <div style={{ display: "flex", marginTop: 20, fontSize: 36, color: "#d4d4d4" }}>{kind}</div>}
          <div style={{ display: "flex", marginTop: 48, fontSize: 30, color: "#a3a3a3" }}>
            {storeUrlFor(store.slug).replace(/^https?:\/\//, "")}
          </div>
          <div style={{ display: "flex", marginTop: 10, fontSize: 28, color: "#25D366" }}>
            Browse the catalog · Enquire on WhatsApp
          </div>
        </div>
      </div>
    ),
    { width: WIDTH, height: HEIGHT, headers: { "Cache-Control": CACHE_CONTROL } },
  );
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ store: string }> }) {
  const { store: slug } = await ctx.params;
  const catalog = await getStoreCatalog(slug);
  if (!catalog || isInactive(catalog)) return new Response("Not found", { status: 404 });
  const { store, products } = catalog;

  const productId = req.nextUrl.searchParams.get("product");
  const product = productId ? products.find((p) => p.id === productId) : undefined;
  const photo = product ? product.mainImageUrl || product.images[0] : store.coverImage || firstPhoto(products);

  try {
    if (photo) {
      const image = await download(photo);
      if (image) return jpeg(await photoCard(image));
    }
    if (store.logo) {
      const logo = await download(store.logo);
      if (logo) return jpeg(await logoCard(logo));
    }
  } catch (error) {
    // A photo that can't be read: the card below instead.
    console.error("share-image: could not use the store's picture", slug, error);
  }
  return brandCard(store);
}
