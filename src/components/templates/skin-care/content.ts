// Everything a client would change lives here: business details, treatments, prices,
// opening hours and FAQs. The components only lay it out.

/** Public address of the site. The files live in app/templates/skin-care (see next.config.ts). */
export const PAGE_PATH = "/skin-care";

export const ROUTES = {
  home: PAGE_PATH,
  treatments: `${PAGE_PATH}/treatments`,
  treatment: (id: string) => `${PAGE_PATH}/treatments/${id}`,
  concern: (id: string) => `${PAGE_PATH}/treatments?concern=${id}`,
  prices: `${PAGE_PATH}/prices`,
  offers: `${PAGE_PATH}/offers`,
  book: `${PAGE_PATH}/book`,
  visits: `${PAGE_PATH}/visits`,
  help: `${PAGE_PATH}/help`,
};

const IMAGES = "/skin-care";

export const BUSINESS = {
  name: "Mirra Skin Studio",
  /**
   * WhatsApp number bookings are sent to, with country code and no "+" (e.g. "919876543210").
   * While empty, the form shows the request but says that nothing has been sent.
   */
  whatsapp: "",
  /** Address lines, e.g. ["12 Main Road", "City 000000"]. While empty, only the hours show. */
  address: [] as string[],
  hours: "Tuesday to Sunday, 10 am to 7 pm",
};

/** Link preview picture, 1200 x 630 */
export const SHARE_IMAGE = `${IMAGES}/share.jpg`;
export const HERO_IMAGE = `${IMAGES}/hero.webp`;
export const STUDIO_IMAGE = `${IMAGES}/studio.webp`;

export const NAV = [
  { segment: "treatments", href: ROUTES.treatments, label: "Treatments" },
  { segment: "offers", href: ROUTES.offers, label: "Offers" },
  { segment: "prices", href: ROUTES.prices, label: "Prices" },
  { segment: "visits", href: ROUTES.visits, label: "My visits" },
  { segment: "help", href: ROUTES.help, label: "Help" },
];

export const CONCERNS = [
  { id: "breakouts", label: "Breakouts" },
  { id: "dryness", label: "Dryness" },
  { id: "dullness", label: "Dullness" },
  { id: "dark-spots", label: "Dark spots" },
  { id: "tension", label: "Tired, tense face" },
] as const;

export type ConcernId = (typeof CONCERNS)[number]["id"];

export type Treatment = {
  id: string;
  name: string;
  description: string;
  image: string;
  alt: string;
  minutes: number;
  /** Regular price of one session, in rupees */
  price: number;
  /** Discount on this treatment, e.g. 20 for 20% off. Leave out when there is no offer. */
  offerPercent?: number;
  concerns: ConcernId[];
  /** What happens during the session, in order */
  steps: string[];
  /** What to do in the first day or two afterwards */
  aftercare: string;
};

export const TREATMENTS: Treatment[] = [
  {
    id: "hydrating-facial",
    name: "Hydrating mask facial",
    description: "A gentle cleanse, then a thick cooling mask left on long enough to soften tight, flaky skin.",
    image: `${IMAGES}/hydrating-facial.webp`,
    alt: "A white mask being brushed onto a client's face",
    minutes: 60,
    price: 1800,
    offerPercent: 20,
    concerns: ["dryness", "dullness"],
    steps: [
      "Cleanse and a warm towel",
      "Thick cooling mask, left on for 20 minutes",
      "Light face and neck massage",
      "Moisturiser and sunscreen",
    ],
    aftercare: "Skip scrubs and strong actives for a day, and keep your moisturiser on hand.",
  },
  {
    id: "clarifying-facial",
    name: "Clarifying facial",
    description: "Steam, careful extraction by hand and a calming finish for clogged or breakout-prone skin.",
    image: `${IMAGES}/clarifying-facial.webp`,
    alt: "A gloved therapist working on a client's cheek",
    minutes: 75,
    price: 2200,
    concerns: ["breakouts"],
    steps: [
      "Cleanse and steam",
      "Extraction by hand, only where it is needed",
      "Calming mask",
      "Light moisturiser and sunscreen",
    ],
    aftercare: "Some redness is normal for a day. Avoid touching the area and wait until the next morning to wear makeup.",
  },
  {
    id: "brightening-serum",
    name: "Brightening serum session",
    description: "Light exfoliation followed by a vitamin C serum, massaged in to help skin look more even.",
    image: `${IMAGES}/brightening-serum.webp`,
    alt: "A drop of golden serum falling onto the back of a hand",
    minutes: 45,
    price: 2400,
    concerns: ["dark-spots", "dullness"],
    steps: [
      "Cleanse and skin check",
      "Light exfoliation",
      "Vitamin C serum, massaged in",
      "Sunscreen",
    ],
    aftercare: "Wear sunscreen every day this week. Skin is more sensitive to sun after exfoliation.",
  },
  {
    id: "sculpting-massage",
    name: "Face sculpting massage",
    description: "Slow, firm massage for the jaw, brow and temples. No machines, only trained hands.",
    image: `${IMAGES}/sculpting-massage.webp`,
    alt: "A client lying back during a forehead massage",
    minutes: 45,
    price: 1500,
    concerns: ["tension", "dullness"],
    steps: [
      "Cleanse and facial oil",
      "Firm massage along the jaw and cheeks",
      "Brow, temples and scalp",
      "A few quiet minutes to finish",
    ],
    aftercare: "Drink some water and take the evening slowly. Your jaw may feel tender for a few hours.",
  },
  {
    id: "back-treatment",
    name: "Back treatment",
    description: "A facial for the places you can't reach: cleanse, exfoliate, clear and moisturise.",
    image: `${IMAGES}/back-treatment.webp`,
    alt: "Warm oil being poured during a back treatment",
    minutes: 60,
    price: 2000,
    concerns: ["breakouts", "dryness"],
    steps: [
      "Cleanse and steam towels",
      "Exfoliation",
      "Clearing by hand, then a clay mask",
      "Moisturiser",
    ],
    aftercare: "Wear a loose cotton top home, and avoid heavy sweating until the next day.",
  },
  {
    id: "body-polish",
    name: "Salt body polish",
    description: "Fine sea salt and a soft brush to lift dry skin, finished with a light body lotion.",
    image: `${IMAGES}/body-polish.webp`,
    alt: "Sea salt, a wooden brush, soap and a rolled towel",
    minutes: 50,
    price: 2600,
    offerPercent: 15,
    concerns: ["dryness"],
    steps: [
      "Warm shower",
      "Sea salt and soft brush, head to toe",
      "Rinse",
      "Light body lotion",
    ],
    aftercare: "Don't shave or wax for a day before or after. Moisturise daily to keep skin soft.",
  },
];

export const findTreatment = (id: string | null) => TREATMENTS.find((t) => t.id === id);

/** Shown on the home page */
export const POPULAR = ["hydrating-facial", "sculpting-massage", "brightening-serum", "clarifying-facial"];

export type Plan = "single" | "course";

export const COURSE = { sessions: 4, discountPercent: 15 };

/**
 * Treatments done in one visit for less than their regular prices added up.
 * Add, change or remove combos here; the pages, prices and booking follow.
 */
const COMBOS = [
  {
    id: "combo-glow",
    name: "Glow combo",
    description: "Hydrate first, then brighten. A good pair before a big occasion.",
    treatmentIds: ["hydrating-facial", "brightening-serum"],
    discountPercent: 25,
  },
  {
    id: "combo-unwind",
    name: "Unwind combo",
    description: "Face and back in one slow visit, for weeks that sit in your shoulders.",
    treatmentIds: ["sculpting-massage", "back-treatment"],
    discountPercent: 20,
  },
  {
    id: "combo-head-to-toe",
    name: "Head to toe combo",
    description: "Clear the face, polish the body and finish with a massage.",
    treatmentIds: ["clarifying-facial", "body-polish", "sculpting-massage"],
    discountPercent: 25,
  },
];

/** Prices after a discount are rounded to the nearest ₹10. */
const lessPercent = (price: number, percent: number) => Math.round((price * (100 - percent)) / 1000) * 10;

/** Anything that can be booked: a treatment or a combo. */
export type Service = {
  id: string;
  name: string;
  description: string;
  /** One photo for a treatment; for a combo, one for each treatment in it */
  images: string[];
  minutes: number;
  /** One visit, before and after any offer */
  regularPrice: number;
  price: number;
  /** Names of the treatments in a combo */
  includes?: string[];
};

export const TREATMENT_SERVICES: Service[] = TREATMENTS.map((t) => ({
  id: t.id,
  name: t.name,
  description: t.description,
  images: [t.image],
  minutes: t.minutes,
  regularPrice: t.price,
  price: t.offerPercent ? lessPercent(t.price, t.offerPercent) : t.price,
}));

export const COMBO_SERVICES: Service[] = COMBOS.map((combo) => {
  const parts = TREATMENTS.filter((t) => combo.treatmentIds.includes(t.id));
  const regularPrice = parts.reduce((sum, t) => sum + t.price, 0);
  return {
    id: combo.id,
    name: combo.name,
    description: combo.description,
    images: parts.map((t) => t.image),
    minutes: parts.reduce((sum, t) => sum + t.minutes, 0),
    regularPrice,
    price: lessPercent(regularPrice, combo.discountPercent),
    includes: parts.map((t) => t.name),
  };
});

export const findService = (id: string | null) =>
  [...TREATMENT_SERVICES, ...COMBO_SERVICES].find((service) => service.id === id);

/** Combos containing this treatment */
export const combosWith = (treatmentId: string) =>
  COMBO_SERVICES.filter((_, i) => COMBOS[i].treatmentIds.includes(treatmentId));

/** Treatments that have their own discount at the moment */
export const TREATMENTS_ON_OFFER = TREATMENTS.filter((t) => t.offerPercent);

export const MAX_COMBO_PERCENT = Math.max(0, ...COMBOS.map((combo) => combo.discountPercent));

/** Combos are booked one visit at a time, so a course only applies to single treatments. */
export const planFor = (service: Service, plan: Plan): Plan => (service.includes ? "single" : plan);

/** What a plan costs, and what it would cost without the offer. A course discount comes on top of an offer. */
export function getPrice(service: Service, plan: Plan) {
  const course = planFor(service, plan) === "course";
  const regular = course ? service.regularPrice * COURSE.sessions : service.regularPrice;
  const price = course ? lessPercent(service.price * COURSE.sessions, COURSE.discountPercent) : service.price;
  return { price, regular, saving: regular - price, percent: Math.round(100 - (price / regular) * 100) };
}

export type HeroSlide = {
  id: string;
  title: string;
  /** Hidden on phones, where the slide is a small banner */
  text: string;
  image: string;
  alt: string;
  /** CSS object-position: the part of the photo to keep in view */
  focus: string;
  /** The button can also switch the price list to a course */
  cta: { label: string; href: string; plan?: Plan };
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "closer-look",
    title: "Good skin starts with a closer look.",
    text: "Facials and body treatments, chosen after we have seen your skin and heard what it has been through.",
    image: HERO_IMAGE,
    alt: "A therapist brushing a clay mask onto a smiling client",
    focus: "45% 60%",
    cta: { label: "Book a visit", href: ROUTES.book },
  },
  {
    id: "combos",
    title: `Combos, up to ${MAX_COMBO_PERCENT}% less.`,
    text: "Have two or three treatments in one visit and pay less than booking them separately.",
    image: `${IMAGES}/hydrating-facial.webp`,
    alt: "A white mask being brushed onto a client's face",
    focus: "40% 50%",
    cta: { label: "See offers", href: ROUTES.offers },
  },
  {
    id: "tension",
    title: "Tired face? Lie back.",
    text: "Slow, firm massage for the jaw, brow and temples. No machines, only trained hands.",
    image: `${IMAGES}/hero-massage.webp`,
    alt: "A client lying back during a forehead massage",
    focus: "45% 50%",
    cta: { label: "See what helps", href: ROUTES.concern("tension") },
  },
  {
    id: "course",
    title: `${COURSE.sessions} sessions, ${COURSE.discountPercent}% less.`,
    text: "Skin changes slowly, so regular visits help. Book a course of any treatment and pay less for each session.",
    image: `${IMAGES}/hero-course.webp`,
    alt: "A client in a face mask holding half an avocado",
    focus: "50% 40%",
    cta: { label: "See course prices", href: ROUTES.prices, plan: "course" },
  },
];

export const planLabel = (plan: Plan) => (plan === "course" ? `Course of ${COURSE.sessions}` : "One session");

export const formatPrice = (rupees: number) => `₹${rupees.toLocaleString("en-IN")}`;

export const FIRST_VISIT = [
  {
    title: "We look and listen",
    text: "Ten minutes in good light. Tell us what you use at home, what has reacted before and what bothers you.",
  },
  {
    title: "We treat what we see",
    text: "If a different treatment suits your skin better that day, we tell you before we start, along with the price.",
  },
  {
    title: "You leave with a short routine",
    text: "Two or three steps written down for home. Use what you already own wherever it works.",
  },
];

export const FAQS = [
  {
    q: "Which treatment should I book if I'm not sure?",
    a: "Book the hydrating mask facial. It suits most skin types, and your therapist can change the plan with you when you arrive.",
  },
  {
    q: "Will my skin be red afterwards?",
    a: "Some redness is common after extraction or exfoliation, and it usually settles within a day. Leave a clear day before a big event.",
  },
  {
    q: "Can I come if I'm pregnant or on skin medication?",
    a: "Tell us when you book. Some products need to be swapped, and for some prescriptions we will ask you to check with your doctor first.",
  },
  {
    q: "What if I need to change my appointment?",
    a: "Message us at least four hours ahead and we will move it to another time at no charge.",
  },
];

export const TIME_SLOTS = ["10:00 am", "11:30 am", "1:00 pm", "3:00 pm", "4:30 pm", "6:00 pm"];

/** Day the studio is closed: 0 is Sunday, 1 is Monday */
export const CLOSED_WEEKDAY = 1;

/** How many open days the booking form offers */
export const BOOKABLE_DAYS = 12;
