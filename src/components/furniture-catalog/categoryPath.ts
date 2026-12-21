// Category and product-type pages of a store catalog, relative to its base path:
//   /sofa              → the Sofa category
//   /sofa/l-shape      → its "L-Shape" product type
// The older /category/sofa addresses still work: the proxy sends them to the short one.
// Internally (the Next.js route) a category page is still /category/<slug>/... — the
// proxy rewrites the short address onto it, so both forms are read here.
// Plain functions (no "use client"), so the server route and the proxy can use them too.

const CATEGORY_PREFIX = '/category/';

/**
 * First path segments that are not categories: the store's other pages, and catalog24.in
 * pages a store address forwards there. A category whose slug is one of these keeps the
 * long /category/<slug> address so it can't hide that page.
 */
export const RESERVED_SEGMENTS: readonly string[] = [
  'products',
  'saved',
  'help',
  'product',
  'picks',
  'share-image',
  'track',
  'category',
  'catalog',
  'cart',
  'admin',
  'login',
  'register',
  'get-pricing',
  'api',
];

/** "L-Shape Sofa" → "l-shape-sofa". Letters in any script are kept. */
export const toSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

/** The page of a category, or of one of its product types: /sofa or /sofa/l-shape. */
export const categorySubPath = (category: string, subCategory = '') => {
  const slug = toSlug(category);
  const path = `/${encodeURIComponent(slug)}${subCategory ? `/${encodeURIComponent(toSlug(subCategory))}` : ''}`;
  return RESERVED_SEGMENTS.includes(slug) ? `/category${path}` : path;
};

/** The segments of a short category address (/sofa, /sofa/l-shape), or null for any other path. */
export const shortCategorySegments = (path: string): string[] | null => {
  const parts = path.split('/').slice(1);
  if (parts.length < 1 || parts.length > 2 || parts.some((p) => !p)) return null;
  let first = parts[0];
  try {
    first = decodeURIComponent(first);
  } catch {
    return null; // malformed escape
  }
  return RESERVED_SEGMENTS.includes(first.toLowerCase()) ? null : parts;
};

export type CategoryRoute = { category: string; subCategory: string };

/**
 * The slugs in a relative path: '/sofa/l-shape', or the internal and older
 * '/category/sofa/l-shape'. Null for any other page.
 */
export const parseCategoryPath = (relative: string): CategoryRoute | null => {
  const parts = relative.startsWith(CATEGORY_PREFIX)
    ? relative.slice(CATEGORY_PREFIX.length - 1).split('/').slice(1)
    : shortCategorySegments(relative);
  if (!parts) return null;
  const [category = '', subCategory = '', ...rest] = parts;
  if (!category || rest.length) return null;
  try {
    return { category: decodeURIComponent(category), subCategory: decodeURIComponent(subCategory) };
  } catch {
    return null; // malformed escape
  }
};

/** The name among `names` with the given slug. */
export const findBySlug = (names: Iterable<string>, slug: string) => {
  for (const name of names) if (toSlug(name) === slug) return name;
  return undefined;
};
