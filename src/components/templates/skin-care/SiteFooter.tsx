import { BUSINESS, NAV } from "./content";

export default function SiteFooter() {
  return (
    <footer className="sc-on-dark bg-(--sc-plum-deep) text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 pt-5 pb-tabbar sm:px-8 md:gap-6 md:py-10 md:flex-row md:items-center md:justify-between">
        <p className="font-bold md:text-lg tracking-tight">{BUSINESS.name}</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 text-[0.8125rem] md:gap-x-7 md:text-base text-white/80">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="py-2 hover:text-white">
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
