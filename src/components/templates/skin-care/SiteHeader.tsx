"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { BUSINESS, NAV } from "./content";

export default function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 border-b border-(--sc-line) bg-white"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
        <a href="#top" className="text-lg font-bold tracking-tight">
          {BUSINESS.name}
        </a>

        <nav aria-label="Main" className="hidden gap-8 text-sm font-medium md:flex">
          {NAV.map((item) => (
            <a key={item.href} href={item.href} className="py-2 transition-colors hover:text-(--sc-rose)">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <a
            href="#book"
            onClick={() => setOpen(false)}
            className="rounded-full bg-(--sc-plum) px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-(--sc-rose)"
          >
            Book
          </a>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="sc-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className="-mr-2 grid h-11 w-11 place-items-center md:hidden"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="sc-menu"
          aria-label="Mobile"
          className="absolute inset-x-0 top-full border-b border-(--sc-line) bg-white px-4 pb-4 md:hidden"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block border-t border-(--sc-line) py-4 text-lg font-medium first:border-t-0"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
