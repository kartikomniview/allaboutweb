// Everything a client would change lives here: business details, treatments, prices,
// opening hours and FAQs. The components only lay it out.

export const TEMPLATE_PATH = "/templates/skin-care";

const IMAGES = "/templates/skin-care";

export const BUSINESS = {
  name: "Mirra Skin Studio",
  /**
   * WhatsApp number bookings are sent to, with country code and no "+" (e.g. "919876543210").
   * Left empty in the template: the form then shows a preview instead of sending anything.
   */
  whatsapp: "",
  address: ["Your shop number and street", "Your area, City 000000"],
  hours: "Tuesday to Sunday, 10 am to 7 pm",
};

/** Link preview picture, 1200 x 630 */
export const SHARE_IMAGE = `${IMAGES}/share.jpg`;
export const HERO_IMAGE = `${IMAGES}/hero.webp`;
export const STUDIO_IMAGE = `${IMAGES}/studio.webp`;

export const NAV = [
  { href: "#treatments", label: "Treatments" },
  { href: "#prices", label: "Prices" },
  { href: "#first-visit", label: "First visit" },
  { href: "#questions", label: "Questions" },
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
  /** Price of one session, in rupees */
  price: number;
  concerns: ConcernId[];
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
    concerns: ["dryness", "dullness"],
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
  },
  {
    id: "body-polish",
    name: "Salt body polish",
    description: "Fine sea salt and a soft brush to lift dry skin, finished with a light body lotion.",
    image: `${IMAGES}/body-polish.webp`,
    alt: "Sea salt, a wooden brush, soap and a rolled towel",
    minutes: 50,
    price: 2600,
    concerns: ["dryness"],
  },
];

export type Plan = "single" | "course";

export const COURSE = { sessions: 4, discountPercent: 15 };

/** Total for the chosen plan; a course is rounded to the nearest ₹10. */
export function planPrice(price: number, plan: Plan) {
  if (plan === "single") return price;
  return Math.round((price * COURSE.sessions * (100 - COURSE.discountPercent)) / 1000) * 10;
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
  /** The button can also filter the treatments or switch the price list */
  cta: { label: string; href: string; concern?: ConcernId; plan?: Plan };
};

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "closer-look",
    title: "Good skin starts with a closer look.",
    text: "Facials and body treatments, chosen after we have seen your skin and heard what it has been through.",
    image: HERO_IMAGE,
    alt: "A therapist brushing a clay mask onto a smiling client",
    focus: "45% 60%",
    cta: { label: "Book a visit", href: "#book" },
  },
  {
    id: "tension",
    title: "Tired face? Lie back.",
    text: "Slow, firm massage for the jaw, brow and temples. No machines, only trained hands.",
    image: `${IMAGES}/hero-massage.webp`,
    alt: "A client lying back during a forehead massage",
    focus: "45% 50%",
    cta: { label: "See what helps", href: "#treatments", concern: "tension" },
  },
  {
    id: "course",
    title: `${COURSE.sessions} sessions, ${COURSE.discountPercent}% less.`,
    text: "Skin changes slowly, so regular visits help. Book a course of any treatment and pay less for each session.",
    image: `${IMAGES}/hero-course.webp`,
    alt: "A client in a face mask holding half an avocado",
    focus: "50% 40%",
    cta: { label: "See course prices", href: "#prices", plan: "course" },
  },
];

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
