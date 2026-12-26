"use client";

import { CalendarCheck, CircleQuestionMark, House, IndianRupee, Sparkles } from "lucide-react";
import { useActiveSection } from "@/components/layout/useActiveSection";

const TABS = [
  { id: "top", label: "Home", icon: House },
  { id: "treatments", label: "Treatments", icon: Sparkles },
  { id: "book", label: "Book", icon: CalendarCheck },
  { id: "prices", label: "Prices", icon: IndianRupee },
  { id: "questions", label: "Help", icon: CircleQuestionMark },
];

const SECTION_IDS = TABS.map((tab) => tab.id);

/** App-style bottom navigation. Phones only; larger screens use the header links. */
export default function TabBar() {
  // Measured high on the screen, because the phone banner is short
  const active = useActiveSection(SECTION_IDS, 0.25);

  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-(--sc-line) bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-md px-1">
        {TABS.map(({ id, label, icon: Icon }) => {
          const current = active === id;
          return (
            <li key={id} className="flex-1">
              <a
                href={`#${id}`}
                aria-current={current ? "location" : undefined}
                className={`flex flex-col items-center gap-0.5 pb-1.5 pt-2 text-[0.6875rem] font-semibold transition-transform active:scale-95 ${
                  current ? "text-(--sc-plum)" : "text-(--sc-text)"
                }`}
              >
                <span
                  className={`grid h-7 w-13 place-items-center rounded-full transition-colors ${
                    id === "book" ? "bg-(--sc-plum) text-white" : current ? "bg-(--sc-petal)" : ""
                  }`}
                >
                  <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                </span>
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
