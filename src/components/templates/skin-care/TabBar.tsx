"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { CalendarCheck, CalendarDays, CircleQuestionMark, House, Sparkles } from "lucide-react";
import { ROUTES } from "./content";
import { useVisits } from "./visits";

const TABS = [
  { segment: null, href: ROUTES.home, label: "Home", icon: House },
  { segment: "treatments", href: ROUTES.treatments, label: "Treatments", icon: Sparkles },
  { segment: "book", href: ROUTES.book, label: "Book", icon: CalendarCheck },
  { segment: "visits", href: ROUTES.visits, label: "My visits", icon: CalendarDays },
  { segment: "help", href: ROUTES.help, label: "Help", icon: CircleQuestionMark },
];

/** App-style bottom navigation. Phones only; larger screens use the header links. */
export default function TabBar() {
  const segment = useSelectedLayoutSegment();
  const upcoming = useVisits()?.upcoming.length ?? 0;
  // Prices and Offers have no tabs of their own
  const section = segment === "prices" || segment === "offers" ? "treatments" : segment;
  const active = TABS.findIndex((tab) => tab.segment === section);

  return (
    <nav
      aria-label="Sections"
      style={{ viewTransitionName: "sc-tabbar" }}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-(--sc-line) bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="relative mx-auto grid h-[calc(var(--sc-tabbar)_-_1px)] max-w-md grid-cols-5">
        {active >= 0 && (
          <li
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1.5 grid w-1/5 place-items-center transition-transform duration-300 ease-out"
            style={{ transform: `translateX(${active * 100}%)` }}
          >
            <span className="h-7 w-13 rounded-full bg-(--sc-petal)" />
          </li>
        )}
        {TABS.map(({ segment: id, href, label, icon: Icon }, i) => (
          <li key={label} className="relative">
            <Link
              href={href}
              transitionTypes={["sc-tab"]}
              aria-current={id === segment ? "page" : undefined}
              className={`flex h-full flex-col items-center pt-1.5 text-[0.6875rem] transition-transform active:scale-90 ${
                i === active ? "font-bold" : "font-medium text-(--sc-text)"
              }`}
            >
              <span className="relative grid h-7 w-13 place-items-center">
                <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                {id === "visits" && upcoming > 0 && (
                  <span className="sc-pop absolute right-2 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-(--sc-rose) px-1 text-[0.625rem] font-bold leading-none text-white">
                    {upcoming}
                    <span className="sr-only"> upcoming</span>
                  </span>
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
