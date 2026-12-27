"use client";

import Link from "next/link";
import { useRouter, useSelectedLayoutSegments } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BUSINESS, NAV, PAGE_PATH, ROUTES } from "./content";

const TITLES: Record<string, string> = {
  treatments: "Treatments",
  offers: "Offers",
  prices: "Prices",
  book: "Book a visit",
  visits: "My visits",
  help: "Help",
};

type NavigationApi = { currentEntry: { index: number } | null; entries: () => { url: string | null }[] };

/** Whether the browser's Back would stay on this site, rather than leave it. */
function cameFromThisSite() {
  const { navigation } = window as unknown as { navigation?: NavigationApi };
  const index = navigation?.currentEntry?.index ?? 0;
  const url = index > 0 ? navigation?.entries()[index - 1]?.url : null;
  return !!url && new URL(url).pathname.startsWith(PAGE_PATH);
}

/** Browsers don't run page transitions on Back, so the page is slid in here instead. */
function slideInAfterBack() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  window.addEventListener(
    "popstate",
    () =>
      requestAnimationFrame(() =>
        document
          .getElementById("sc-main")
          ?.animate([{ opacity: 0, transform: "translateX(-32px)" }, {}], { duration: 260, easing: "ease-out" })
      ),
    { once: true }
  );
}

/** On phones: an app bar with the page's title. From `md`: the site's navigation. */
export default function SiteHeader() {
  // Segments, not the pathname: the public address is rewritten, so the two differ while prerendering
  const segments = useSelectedLayoutSegments();
  const router = useRouter();
  const [section, id] = segments;
  const isTreatment = section === "treatments" && !!id && !id.startsWith("__");
  const parent = isTreatment ? ROUTES.treatments : section === "prices" || section === "offers" ? ROUTES.home : null;
  const title = isTreatment ? "Treatment" : TITLES[section];

  function goBack() {
    if (!parent) return;
    // Real Back keeps the scroll position; a page opened from a shared link has nothing to go back to
    if (cameFromThisSite()) {
      slideInAfterBack();
      router.back();
    } else router.push(parent, { transitionTypes: ["sc-back"] });
  }

  return (
    <header
      style={{ viewTransitionName: "sc-header" }}
      className="sticky top-0 z-40 border-b border-(--sc-line) bg-white"
    >
      <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8 md:h-16">
        <div className="flex min-w-0 items-center">
          {parent && (
            <button
              type="button"
              onClick={goBack}
              aria-label="Back"
              className="-ml-3 grid h-11 w-11 place-items-center rounded-full transition active:scale-90 md:hidden"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          {title && <p className="truncate text-[0.9375rem] font-bold tracking-tight md:hidden">{title}</p>}
          <Link
            href={ROUTES.home}
            transitionTypes={["sc-tab"]}
            className={`text-[0.9375rem] font-extrabold tracking-tight md:text-lg md:font-bold ${title ? "max-md:hidden" : ""}`}
          >
            {BUSINESS.name}
          </Link>
        </div>

        <nav aria-label="Main" className="hidden gap-8 text-sm font-medium md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              transitionTypes={["sc-tab"]}
              aria-current={section === item.segment ? "page" : undefined}
              className="relative py-2 transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-(--sc-rose) after:transition-transform after:duration-300 hover:text-(--sc-rose) aria-[current=page]:after:scale-x-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {section !== "book" && (
          <Link
            href={ROUTES.book}
            transitionTypes={["sc-tab"]}
            className="sc-tap flex min-h-8 shrink-0 items-center rounded-full bg-(--sc-plum) px-3.5 text-xs font-semibold text-white transition hover:bg-(--sc-rose) active:scale-95 md:min-h-10 md:px-5 md:text-sm"
          >
            Book now
          </Link>
        )}
      </div>
    </header>
  );
}
