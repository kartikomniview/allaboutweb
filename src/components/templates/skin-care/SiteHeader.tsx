import { BUSINESS, NAV } from "./content";

/** On phones this is a slim app bar; navigation there is the TabBar at the bottom. */
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-(--sc-line) bg-white">
      <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8 md:h-16">
        <a href="#top" className="font-bold tracking-tight md:text-lg">
          {BUSINESS.name}
        </a>

        <nav aria-label="Main" className="hidden gap-8 text-sm font-medium md:flex">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="py-2 transition-colors hover:text-(--sc-rose)">
              {item.label}
            </a>
          ))}
        </nav>

        <a
          href="#book"
          className="flex min-h-10 items-center rounded-full bg-(--sc-plum) px-4 text-[0.8125rem] font-semibold text-white transition-colors hover:bg-(--sc-rose) md:px-5 md:text-sm"
        >
          Book now
        </a>
      </div>
    </header>
  );
}
