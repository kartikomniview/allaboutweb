// Word-start search, shared by the catalog search, the admin products search and
// the category picker. Every typed word must be the start of a word in the text, in
// any order: "sofa" finds "Sofas" and "3 seater" finds "3-Seater", but a short Hindi
// word like "nal" (tap) doesn't match inside "original".

const split = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** The words of a search query, lowercase ("3-Seater sofa" -> ["3", "seater", "sofa"]). */
export const queryWords = split;

/** The words of a text to search in, lowercase and without repeats. */
export const textWords = (...parts: (string | null | undefined)[]): string[] =>
  [...new Set(split(parts.filter(Boolean).join(" ")))];

/** Whether every query word starts one of the text's words. */
export const matchesWords = (text: readonly string[], query: readonly string[]) =>
  query.every((q) => text.some((w) => w.startsWith(q)));
