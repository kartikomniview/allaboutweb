import type { Viewport } from "next";
import { BookingProvider } from "@/components/templates/skin-care/BookingContext";
import SiteFooter from "@/components/templates/skin-care/SiteFooter";
import SiteHeader from "@/components/templates/skin-care/SiteHeader";
import TabBar from "@/components/templates/skin-care/TabBar";
import "@/components/templates/skin-care/skin-care.css";
import { plusJakarta } from "@/fonts/store";

export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function SkinCareLayout({ children }: LayoutProps<"/templates/skin-care">) {
  return (
    <div className={`${plusJakarta.variable} skin-care flex min-h-dvh flex-col`}>
      <BookingProvider>
        <SiteHeader />
        {/* Phones: room for the tab bar. The page inside fills the height, so action bars sit at the bottom. */}
        <main
          id="sc-main"
          className="flex flex-1 flex-col pb-[calc(var(--sc-tabbar)_+_env(safe-area-inset-bottom))] *:flex *:flex-1 *:flex-col md:pb-0"
        >
          {children}
        </main>
        <SiteFooter />
        <TabBar />
      </BookingProvider>
    </div>
  );
}
