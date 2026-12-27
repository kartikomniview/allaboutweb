// Class names shared by the skin care pages. Phone sizes first, larger screens from `sm`.

export const H1 = "text-xl font-bold leading-tight max-sm:tracking-tight sm:text-5xl sm:font-medium";
export const H2 = "text-lg font-bold leading-tight max-sm:tracking-tight sm:text-4xl sm:font-medium";
export const LEAD = "text-xs leading-snug text-(--sc-text) sm:text-base sm:leading-relaxed";
export const WRAP = "mx-auto w-full max-w-7xl px-4 sm:px-8";

const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] disabled:opacity-60";
export const PRIMARY = `${BUTTON} h-11 bg-(--sc-plum) px-6 text-sm text-white hover:bg-(--sc-rose) sm:h-12 sm:text-base`;
export const SECONDARY = `${BUTTON} h-11 border border-(--sc-line) px-6 text-sm hover:border-(--sc-plum) sm:h-12 sm:text-base`;
export const SMALL = `${BUTTON} sc-tap min-h-8 bg-(--sc-blush) px-3.5 text-xs hover:bg-(--sc-plum) hover:text-white sm:min-h-11 sm:px-6 sm:text-base`;

/** Sits above the phone tab bar while its page scrolls */
export const ACTION_BAR =
  "sticky bottom-[calc(var(--sc-tabbar)_+_env(safe-area-inset-bottom))] z-30 border-t border-(--sc-line) bg-white md:bottom-0";
