import Anthropic from "@anthropic-ai/sdk";
import { HttpError } from "./http.mjs";
import { isStoreImageUrl } from "./storage.mjs";

// Product details detected from a photo with Claude (vision). Used by the admin
// product form to fill in the name, category, subcategory, description, size, specs,
// colours (1 or 2 simple names, see COLORS), tags and search keywords, for any kind of product (furniture, decor, lighting,
// flooring, curtains, fabrics, electronics...).
//
// The category and subcategory are always chosen from the list the website sends
// (the predefined categories of the store's business types): the closest subcategory
// when none fits exactly. When the product is a different kind of thing from what the
// categories cover (categoryFit "none", e.g. a jug in a furniture store), the category
// is left empty and the website asks the owner. The model never invents a new category.
//
// Env: ANTHROPIC_API_KEY (required), ANTHROPIC_MODEL (optional, default below).
const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_BASE64 = 4 * 1024 * 1024; // the browser sends a ~1024px JPEG, far smaller
const MAX_CATEGORIES = 120;
const MAX_SUBCATEGORIES = 40;
// Caps on the answer (products accept more; see validateProduct).
const MAX_KEYWORDS = 15;
const MAX_SPECS = 6;
const MAX_TAGS = 3;
const MAX_HIGHLIGHTS = 4;
const MAX_COLORS = 2;

// The simple colour names a product can have: what Indian shoppers filter by. A copy of
// SIMPLE_COLORS in the website's src/lib/colors.ts (change both together); the hex is
// the swatch the store shows.
const COLORS = [
  ["Red", "#D32F2F"],
  ["Maroon", "#7B1E2B"],
  ["Pink", "#E91E78"],
  ["Orange", "#F57C00"],
  ["Yellow", "#FBC02D"],
  ["Mustard", "#C9A227"],
  ["Green", "#2E7D32"],
  ["Olive", "#6B7A2E"],
  ["Blue", "#1E63D6"],
  ["Navy Blue", "#1B2A5A"],
  ["Sky Blue", "#5DADE2"],
  ["Purple", "#6A1B9A"],
  ["Brown", "#6D4C30"],
  ["Beige", "#D8C3A0"],
  ["Cream", "#F3E9D2"],
  ["White", "#FFFFFF"],
  ["Grey", "#8A8F98"],
  ["Black", "#1A1A1A"],
  ["Gold", "#C8A13A"],
  ["Silver", "#BFC4C9"],
  ["Multicolour", "#808080"],
];
const COLOR_HEX = new Map(COLORS.map(([name, hex]) => [name.toLowerCase(), { name, hex }]));

const bad = (message) => new HttpError(400, "BAD_REQUEST", message);

let anthropic;
// Created lazily so a warm Lambda reuses the client.
function client() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new HttpError(503, "NOT_CONFIGURED", "Photo detection is not set up (ANTHROPIC_API_KEY is missing)");
  }
  // Two tries of 12 s stay inside API Gateway's 30 s limit.
  anthropic ??= new Anthropic({ timeout: 12_000, maxRetries: 1 });
  return anthropic;
}

const isName = (v) => typeof v === "string" && v.trim() && v.length <= 60;

// [{ name, subcategories: [name] }] sent by the website: the predefined categories
// of the store's business types.
function categoryList(value) {
  if (!Array.isArray(value) || value.length > MAX_CATEGORIES) {
    throw bad(`categories must be a list of at most ${MAX_CATEGORIES} items`);
  }
  return value.map((c) => {
    if (!isName(c?.name)) throw bad("Every category needs a name");
    const subs = c.subcategories;
    if (!Array.isArray(subs) || subs.length > MAX_SUBCATEGORIES || !subs.every(isName)) {
      throw bad(`Category "${c.name}" needs a list of at most ${MAX_SUBCATEGORIES} subcategory names`);
    }
    return { name: c.name.trim(), subcategories: subs.map((s) => s.trim()) };
  });
}

// { categoryName, subcategoryName? }: the category the owner chose before re-detecting
// (the first detection got the product wrong). null when there's none.
function hintFrom(value) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || !isName(value.categoryName)) {
    throw bad("hint.categoryName must be a category name of at most 60 characters");
  }
  const sub = value.subcategoryName ?? "";
  if (typeof sub !== "string" || (sub.trim() && !isName(sub))) {
    throw bad("hint.subcategoryName must be a subcategory name of at most 60 characters");
  }
  return { categoryName: value.categoryName.trim(), subcategoryName: sub.trim() };
}

// The only category the answer may use when the owner chose one: from the list sent
// (with its spelling), or the owner's own. Narrowed to the chosen subcategory, if any.
function hintedCategory(hint, categories) {
  const listed = categories.find((c) => same(c.name, hint.categoryName));
  const name = listed?.name ?? hint.categoryName;
  const subs = listed?.subcategories ?? [];
  if (!hint.subcategoryName) return { name, subcategories: subs };
  return { name, subcategories: [subs.find((s) => same(s, hint.subcategoryName)) ?? hint.subcategoryName] };
}

// ["Furniture", "Lighting"]: what the store sells (labels, for the prompt).
function businessList(value) {
  if (value === undefined) return [];
  if (
    !Array.isArray(value) ||
    value.length > 20 ||
    !value.every((v) => typeof v === "string" && v.trim() && v.length <= 40)
  ) {
    throw bad("businessTypes must be a list of at most 20 names");
  }
  return value.map((v) => v.trim());
}

function imageBlock(body, storeSlug) {
  if (typeof body.imageUrl === "string") {
    if (!isStoreImageUrl(body.imageUrl, storeSlug)) throw bad("imageUrl must be an uploaded product image");
    return { type: "image", source: { type: "url", url: body.imageUrl } };
  }
  const { data, mediaType } = body.image ?? {};
  if (!MEDIA_TYPES.includes(mediaType)) throw bad("image.mediaType must be JPEG, PNG or WebP");
  if (typeof data !== "string" || !data || data.length > MAX_IMAGE_BASE64) {
    throw bad("image.data must be a base64 image of at most 4 MB");
  }
  return { type: "image", source: { type: "base64", media_type: mediaType, data } };
}

const SYSTEM = `You catalogue products for an Indian retail store's online catalog. The store may sell furniture, home decor, lighting, flooring, curtains and blinds, fabrics, bath and sanitaryware, clothing, footwear, jewellery and accessories, optical and eyewear, electronics, mobiles and mobile accessories or anything else.
Look at the product photo and describe the main product in it.

- productName: 3 to 6 words, a short appealing name followed by the product type, e.g. "Nilgiri L-Shape Corner Sofa", "Jaipur Brass Pendant Light", "Ivory Sheer Window Curtain", "Kashmiri Wool Area Rug", "Velvet Upholstery Fabric", "Banarasi Silk Saree", "55-inch 4K Smart LED TV", "22K Gold Temple Necklace", "Men's Leather Formal Shoes", "Polarised Aviator Sunglasses", "Chrome Wall Mixer Tap".
- productType: what the product is, in 1 to 3 plain lowercase words, e.g. "ceramic jug", "corner sofa", "pendant light", "sheer curtain", "gold necklace", "running shoes", "wall mixer".
- categoryFit: decide this from the productType alone, before choosing a category. "exact" when one of the store's categories is this kind of product and one of its subcategories fits; "close" when a category is this kind of product but no subcategory fits exactly; "none" when none of the categories is this kind of product. Something used on, in or near furniture is not furniture: a jug, vase, bottle, bowl, lamp, cushion or clock in a store that only lists furniture categories is "none". Never choose a category only because it is the least bad option.
- categoryName and subcategoryName: always use the exact names from the store's list; the subcategory must belong to the chosen category. When categoryFit is "close", choose the closest subcategory. When categoryFit is "none", set both to an empty string. Never make up a new name.
- description: 1 to 2 plain, friendly sentences for shoppers, at most 300 characters. Describe only what is visible: no prices, warranty or delivery claims.
- dimensions: only if a size is printed on the product or its packaging; otherwise an empty string. Never guess a size.
- specs: 2 to 6 short label/value pairs that matter for this kind of product and are visible or clearly implied, e.g. Wood: Sheesham, Seating: 3 Seater, Bulb: LED, Mount: Ceiling, Pattern: Floral, Opacity: Sheer, Screen: 55 inch, Metal: 22K Gold, Size: UK 8, Frame: Rimless, Finish: Chrome. Labels are 1 or 2 words. No Colour or Material labels. No prices, warranty or delivery.
- colors: the colours of the product itself, most prominent first: 1 colour, or 2 when a second colour clearly stands out (e.g. a sofa with contrast cushions, a two-tone saree). Never more than 2. Only from the allowed names (simple names Indian shoppers filter by, e.g. "Maroon", "Navy Blue", "Mustard", "Beige"); pick the closest one for any shade (teak or walnut wood is Brown, ivory is Cream, charcoal is Grey, brass is Gold, chrome or steel is Silver). Ignore the background, walls, floor, props and packaging. A product with 3 or more distinct colours, or a busy print, is just ["Multicolour"]. An empty list only if the colour truly can't be seen.
- tags: 1 to 3 short descriptive labels for the product card, e.g. "Handcrafted", "Modern", "Space Saver", "Festive". No price or offer claims like "Hot Deal" or "Best Price".
- highlights: 2 to 4 short selling points, each at most 60 characters, based only on what is visible.
- keywords: 8 to 15 lowercase search terms a shopper might type to find this product, each 1 to 3 words. Cover the product type and its synonyms, including common Indian names (e.g. "almirah", "diwan", "jhoomar", "parda", "dari"), the room it suits, style, visible colours, material and visible features. Only what the photo supports; no brand names unless visible on the product.`;

// The category and subcategory are limited to the store's list with enums (the
// subcategory enum holds every category's subcategories; clean() fixes the pair).
// The list depends only on the store's business types, so few distinct schemas
// are compiled (each is cached by the API for 24 hours).
// "" is allowed: the product fits none of the store's categories.
const nameSchema = (names) => (names.length ? { type: "string", enum: ["", ...names] } : { type: "string" });

// How well the product fits the store's categories. "none": it's a different kind of
// product (a jug in a furniture store); the website then asks the owner for a category.
const FITS = ["exact", "close", "none"];

// productType and categoryFit come before the category, so the model names what the
// product is and judges the fit before it picks one (the answer follows this order).
const schemaFor = (categories) => ({
  type: "object",
  properties: {
    productName: { type: "string" },
    productType: { type: "string" },
    categoryFit: { type: "string", enum: FITS },
    categoryName: nameSchema([...new Set(categories.map((c) => c.name))]),
    subcategoryName: nameSchema([...new Set(categories.flatMap((c) => c.subcategories))]),
    description: { type: "string" },
    dimensions: { type: "string" },
    specs: {
      type: "array",
      items: {
        type: "object",
        properties: { label: { type: "string" }, value: { type: "string" } },
        required: ["label", "value"],
        additionalProperties: false,
      },
    },
    colors: { type: "array", items: { type: "string", enum: COLORS.map(([name]) => name) } },
    tags: { type: "array", items: { type: "string" } },
    highlights: { type: "array", items: { type: "string" } },
    keywords: { type: "array", items: { type: "string" } },
  },
  required: [
    "productName",
    "productType",
    "categoryFit",
    "categoryName",
    "subcategoryName",
    "description",
    "dimensions",
    "specs",
    "colors",
    "tags",
    "highlights",
    "keywords",
  ],
  additionalProperties: false,
});

const clip = (v, max) => (typeof v === "string" ? v.trim().slice(0, max).trim() : "");
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const list = (v) => (Array.isArray(v) ? v : []);

// Trimmed, clipped, non-empty strings without case-insensitive duplicates.
function strings(v, max, limit) {
  const out = [];
  for (const item of list(v)) {
    const s = clip(item, max);
    if (s && !out.some((o) => same(o, s))) out.push(s);
  }
  return out.slice(0, limit);
}

// The category and subcategory from the store's list (with the list's spelling),
// as a matching pair; empty if the category isn't in the list, or if the model
// left either one empty (the product fits none of the store's categories).
function pickCategory(raw, categories) {
  const categoryText = clip(raw.categoryName, 60);
  const subText = clip(raw.subcategoryName, 60);
  if (!categoryText || !subText) return { categoryName: "", subcategoryName: "" };
  const inList = (c) => c.subcategories.find((s) => same(s, subText));
  let category = categoryText ? categories.find((c) => same(c.name, categoryText)) : undefined;
  // No usable category: take the one the subcategory belongs to.
  category ??= categories.find(inList);
  if (!category) return { categoryName: "", subcategoryName: "" };
  // A subcategory of another category: the category's first one instead.
  return { categoryName: category.name, subcategoryName: inList(category) || category.subcategories[0] || "" };
}

// The owner's category, whatever the model answered, and the subcategory the
// model chose from it ("" when it chose none of them: the owner picks one).
function hintedPick(raw, category) {
  const subText = clip(raw.subcategoryName, 60);
  const sub = category.subcategories.length === 1 ? category.subcategories[0] : category.subcategories.find((s) => same(s, subText));
  return { categoryName: category.name, subcategoryName: sub ?? "" };
}

// The detected colours as { name, hex } from COLORS: known names only, no repeats, at
// most MAX_COLORS. Multicolour stands alone (it already says "many colours").
function colorsFrom(value) {
  const out = [];
  for (const item of list(value)) {
    const color = typeof item === "string" ? COLOR_HEX.get(item.trim().toLowerCase()) : undefined;
    if (color && !out.some((c) => c.name === color.name)) out.push(color);
  }
  const multi = out.find((c) => c.name === "Multicolour");
  return multi ? [multi] : out.slice(0, MAX_COLORS);
}

// Maps the category onto the store's list and keeps every field inside the
// product limits (validateProduct). `hinted`: the category the owner chose
// (hintedCategory), which the answer always keeps.
export function clean(raw, categories, hinted = null) {
  const specs = [];
  for (const spec of list(raw.specs)) {
    const label = clip(spec?.label, 40);
    const value = clip(spec?.value, 120);
    if (label && value && !specs.some((s) => same(s.label, label))) specs.push({ label, value });
  }

  // A product the model judged a different kind of thing gets no category, even if
  // it filled one in anyway: a wrong category is worse than asking the owner.
  const fit = FITS.includes(raw.categoryFit) ? raw.categoryFit : "";
  const category = hinted
    ? hintedPick(raw, hinted)
    : fit === "none"
      ? { categoryName: "", subcategoryName: "" }
      : pickCategory(raw, categories);

  return {
    productName: clip(raw.productName, 120),
    productType: clip(raw.productType, 40).toLowerCase(),
    // "none" also when the answer named no usable category (outside the store's list).
    // The owner's own choice is never "none".
    categoryFit: category.categoryName ? (fit === "none" ? "close" : fit || "close") : "none",
    ...category,
    description: clip(raw.description, 2000),
    dimensions: clip(raw.dimensions, 200),
    specs: specs.slice(0, MAX_SPECS),
    colors: colorsFrom(raw.colors),
    tags: strings(raw.tags, 40, MAX_TAGS),
    highlights: strings(raw.highlights, 200, MAX_HIGHLIGHTS),
    keywords: strings(
      list(raw.keywords).map((k) => (typeof k === "string" ? k.toLowerCase() : k)),
      40,
      MAX_KEYWORDS,
    ),
  };
}

const notDetected = () => new HttpError(422, "NOT_DETECTED", "Couldn't detect this product. Fill in the details by hand.");

// What the owner told us when re-detecting, after the category list. The model
// takes the photo to be this kind of product (it got it wrong the first time).
function hintText(hint, category) {
  const where = hint.subcategoryName
    ? `the category "${category.name}", subcategory "${category.subcategories[0]}"`
    : `the category "${category.name}"`;
  const sub = hint.subcategoryName
    ? "that subcategory"
    : category.subcategories.length
      ? "the closest of its subcategories"
      : 'an empty subcategoryName (the category has no subcategories yet)';
  return (
    `\n\nThe store owner says this product belongs in ${where}. Take that as correct, even if the photo could be read as something else: ` +
    `name, describe and tag it as that kind of product. Use that category with ${sub}, and never set categoryFit to "none".`
  );
}

// POST /products/detect  { businessTypes?, categories, hint?, image: { data, mediaType } } or { ..., imageUrl }
// `hint`: { categoryName, subcategoryName? } the owner chose when re-detecting.
export async function detectProduct(storeSlug, body) {
  if (!body || typeof body !== "object") throw bad("Body must be an object");
  const hint = hintFrom(body.hint);
  const listed = categoryList(body.categories);
  // With a hint, the answer may only use the owner's category.
  const hinted = hint ? hintedCategory(hint, listed) : null;
  const categories = hinted ? [hinted] : listed;
  const businesses = businessList(body.businessTypes);
  const image = imageBlock(body, storeSlug);
  const lists = categories.length
    ? categories
        .map((c) => (c.subcategories.length ? `- ${c.name}: ${c.subcategories.join(", ")}` : `- ${c.name}`))
        .join("\n")
    : "(none yet)";
  const intro = businesses.length ? `The store sells: ${businesses.join(", ")}.\n\n` : "";
  const owner = hint ? hintText(hint, hinted) : "";

  const claude = client();
  let response;
  try {
    response = await claude.messages.create({
      model: MODEL,
      max_tokens: 4000, // room for adaptive thinking plus the JSON answer
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: schemaFor(categories) } },
      messages: [
        {
          role: "user",
          content: [image, { type: "text", text: `${intro}The store's categories and their subcategories:\n${lists}${owner}` }],
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.BadRequestError) {
      // e.g. an image the API can't read
      console.error("Detect: request rejected", err.message);
      throw notDetected();
    }
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      console.error("Detect: invalid Anthropic API key", err.message);
      throw new HttpError(503, "NOT_CONFIGURED", "Photo detection is not set up correctly (check the API key)");
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new HttpError(429, "RATE_LIMITED", "Too many detections right now. Try again in a minute.");
    }
    console.error("Detect: Claude API call failed", err);
    throw new HttpError(502, "DETECT_FAILED", "Photo detection is unavailable right now. Try again.");
  }

  // refusal / max_tokens: no usable answer. Haiku has no server-side fallback.
  if (response.stop_reason !== "end_turn") {
    console.warn("Detect: no answer", response.stop_reason, response.stop_details ?? "");
    throw notDetected();
  }
  const text = response.content.find((block) => block.type === "text")?.text;
  let raw;
  try {
    raw = JSON.parse(text ?? "");
  } catch {
    throw notDetected();
  }
  const detected = clean(raw, categories, hinted);
  // With a hint the category is always set, so the name decides.
  if (!detected.productName && (hinted || !detected.categoryName)) throw notDetected();
  return detected;
}
