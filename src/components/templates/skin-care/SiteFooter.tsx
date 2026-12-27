import Link from "next/link";
import { BUSINESS, NAV } from "./content";

/** Larger screens only. Phones have the tab bar, and the opening hours are on the Help page. */
export default function SiteFooter() {
  return (
    <footer className="sc-on-dark hidden bg-(--sc-plum-deep) text-white md:block">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-8 py-10">
        <div>
          <p className="text-lg font-bold tracking-tight">{BUSINESS.name}</p>
          <p className="mt-1 text-sm text-white/80">{BUSINESS.hours}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 text-white/80">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} transitionTypes={["sc-tab"]} className="py-2 hover:text-white">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
