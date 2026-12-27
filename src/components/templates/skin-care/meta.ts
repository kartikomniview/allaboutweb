import type { Metadata } from "next";
import { MAIN_SITE_URL } from "@/lib/catalogDomain";
import { BUSINESS, SHARE_IMAGE } from "./content";

/** Title, description and link preview for one page. `path` is its public address. */
export function pageMeta(title: string, description: string, path: string): Metadata {
  const url = `${MAIN_SITE_URL}${path}`;
  const fullTitle = `${title} | ${BUSINESS.name}`;
  // The card shown when the link is shared (WhatsApp, Facebook, LinkedIn, X)
  const images = [
    {
      url: `${MAIN_SITE_URL}${SHARE_IMAGE}`,
      width: 1200,
      height: 630,
      type: "image/jpeg",
      alt: `A facial at ${BUSINESS.name}`,
    },
  ];
  return {
    title: fullTitle,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: BUSINESS.name, url, title: fullTitle, description, images },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}
