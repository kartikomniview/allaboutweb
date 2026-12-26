import { BUSINESS, NAV } from "./content";

export default function SiteFooter() {
  return (
    <footer className="sc-on-dark bg-(--sc-plum-deep) text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <p className="text-lg font-bold tracking-tight">{BUSINESS.name}</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-1 text-white/80">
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
