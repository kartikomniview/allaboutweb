"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";

export type QuickOption = {
  key: string;
  label: string;
  count?: number;
  on: boolean;
  /** A colour swatch before the label (a CSS background). */
  swatch?: string;
};

// The small sheet a quick filter chip opens (Type, Colour, Price, Material…): one list of choices
// that apply as they're tapped. A single choice (price) closes it; a multiple choice
// (type, specs) stays open, with "Show N products" to close.
export default function QuickFilterSheet({
  title,
  options,
  multiple,
  resultCount,
  onPick,
  onClear,
  onClose,
}: {
  title: string;
  options: QuickOption[];
  multiple: boolean;
  /** Products shown with the current choices (footer of a multiple choice). */
  resultCount: number;
  onPick: (key: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape closes; the page behind doesn't scroll while the sheet is open.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCloseRef.current();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, []);

  const anyOn = options.some((o) => o.on);

  return createPortal(
    <div
      className="furniture-catalog fixed inset-0 z-[90] flex items-end justify-center bg-black/40 md:items-center md:p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-filter-title"
        tabIndex={-1}
        className="fc-page-enter flex max-h-[75vh] w-full max-w-sm flex-col bg-white shadow-2xl focus:outline-none"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-neutral-200 py-2 pl-4 pr-2">
          <h2 id="quick-filter-title" className="text-[13px] font-bold text-neutral-900">
            {title}
          </h2>
          <div className="flex items-center">
            {anyOn && (
              <button
                type="button"
                onClick={onClear}
                className="h-9 px-3 text-[11px] font-semibold text-neutral-600 underline-offset-2 hover:text-neutral-900 hover:underline"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="grid h-9 w-9 place-items-center text-neutral-600 hover:bg-neutral-100"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>

        <ul className="flex-1 divide-y divide-neutral-100 overflow-y-auto" role={multiple ? "group" : "radiogroup"} aria-labelledby="quick-filter-title">
          {options.map((o) => (
            <li key={o.key}>
              <button
                type="button"
                role={multiple ? "checkbox" : "radio"}
                aria-checked={o.on}
                onClick={() => onPick(o.key)}
                className={`flex min-h-12 w-full items-center gap-3 px-4 text-left text-xs transition-colors hover:bg-neutral-50 active:bg-neutral-100 ${
                  o.on ? "font-semibold text-neutral-900" : "font-medium text-neutral-700"
                }`}
              >
                {/* A square tick box for a multiple choice, a dot for a single one. */}
                <span
                  className={`grid h-[18px] w-[18px] shrink-0 place-items-center ring-1 ring-inset transition-colors ${
                    o.on ? "bg-neutral-900 text-white ring-neutral-900" : "bg-white ring-neutral-300"
                  } ${multiple ? "" : "rounded-full"}`}
                  aria-hidden
                >
                  {o.on && (multiple ? <Check className="h-3 w-3" strokeWidth={3} /> : <span className="h-1.5 w-1.5 rounded-full bg-white" />)}
                </span>
                {o.swatch && (
                  <span
                    className="h-5 w-5 shrink-0 rounded-full ring-1 ring-inset ring-black/15"
                    style={{ background: o.swatch }}
                    aria-hidden
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.count !== undefined && <span className="shrink-0 text-[10px] tabular-nums text-neutral-400">{o.count}</span>}
              </button>
            </li>
          ))}
        </ul>

        {multiple && (
          <footer className="shrink-0 border-t border-neutral-200 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onClose}
              className="h-11 w-full bg-neutral-900 text-[13px] font-bold text-white transition-colors hover:bg-neutral-800"
            >
              Show {resultCount} product{resultCount === 1 ? "" : "s"}
            </button>
          </footer>
        )}
      </div>
    </div>,
    document.body,
  );
}
