import type { Metadata, Viewport } from "next";
import { BookingProvider } from "@/components/templates/skin-care/BookingContext";
import Booking from "@/components/templates/skin-care/Booking";
import FirstVisit from "@/components/templates/skin-care/FirstVisit";
import Hero from "@/components/templates/skin-care/Hero";
import Prices from "@/components/templates/skin-care/Prices";
import Questions from "@/components/templates/skin-care/Questions";
import SiteFooter from "@/components/templates/skin-care/SiteFooter";
import SiteHeader from "@/components/templates/skin-care/SiteHeader";
import TabBar from "@/components/templates/skin-care/TabBar";
import TemplateBar from "@/components/templates/skin-care/TemplateBar";
import Treatments from "@/components/templates/skin-care/Treatments";
import { SHARE_IMAGE, TEMPLATE_PATH } from "@/components/templates/skin-care/content";
import "@/components/templates/skin-care/skin-care.css";
import { plusJakarta } from "@/fonts/store";
import { MAIN_SITE_URL } from "@/lib/catalogDomain";

const TITLE = "Skin Care Website Template — AllAboutWeb";
const DESCRIPTION =
  "A ready-made website template for skin care studios and clinics, with treatments, a price list and appointment booking on WhatsApp.";
const URL = `${MAIN_SITE_URL}${TEMPLATE_PATH}`;
// The card shown when the link is shared (WhatsApp, Facebook, LinkedIn, X)
const IMAGES = [
  {
    url: `${MAIN_SITE_URL}${SHARE_IMAGE}`,
    width: 1200,
    height: 630,
    type: "image/jpeg",
    alt: "Skin care website template by AllAboutWeb",
  },
];

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { type: "website", siteName: "AllAboutWeb", url: URL, title: TITLE, description: DESCRIPTION, images: IMAGES },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: IMAGES },
};

export const viewport: Viewport = { themeColor: "#2a0d22" };

export default function SkinCareTemplatePage() {
  return (
    <div className={`${plusJakarta.variable} skin-care`}>
      <BookingProvider>
        <TemplateBar />
        <SiteHeader />
        <main>
          <Hero />
          <Treatments />
          <Prices />
          <FirstVisit />
          <Questions />
          <Booking />
        </main>
        <SiteFooter />
        <TabBar />
      </BookingProvider>
    </div>
  );
}
