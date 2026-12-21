// The predefined business types, categories and subcategories of Catalog24.
//
// - A store picks one or more business types at sign-up (Store settings can
//   change them). The admin category picker and the AI photo detection offer
//   the categories of those types first.
// - Products may also use a category that isn't listed here (added by the owner
//   or suggested by the AI). The public catalog shows whatever categories the
//   store's products use, so nothing here limits what a store can sell.
// - `name` is what's stored on a product (categoryName); `label` is shown. Never
//   rename a `name` once products use it. The furniture names predate stores.
//
// The business type ids are mirrored in backend-api/src/stores.mjs (BUSINESS_TYPE_IDS).

import {
  AirVent,
  Amphora,
  Image,
  Archive,
  Armchair,
  Bath,
  BatteryCharging,
  BedDouble,
  Blinds,
  BrickWall,
  Cable,
  Camera,
  Coffee,
  CookingPot,
  Crown,
  Diamond,
  DoorClosed,
  Droplets,
  Dumbbell,
  Eye,
  Fan,
  Flame,
  Flower2,
  Footprints,
  Gamepad2,
  Gem,
  Glasses,
  Landmark,
  HardDrive,
  Headphones,
  Lamp,
  LampCeiling,
  LampWallUp,
  Laptop,
  Layers,
  Lightbulb,
  Package,
  Refrigerator,
  ScanEye,
  Scissors,
  Shield,
  Shirt,
  ShoppingBag,
  ShowerHead,
  Snowflake,
  Baby,
  Venus,
  Moon,
  Smartphone,
  SmartphoneCharging,
  Sofa,
  Sparkles,
  Sun,
  Table2,
  Toilet,
  Tv,
  UtensilsCrossed,
  Wallet,
  Wallpaper,
  Watch,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import FabricRollIcon from "@/components/icons/FabricRollIcon";
import FloorTilesIcon from "@/components/icons/FloorTilesIcon";

export const BUSINESS_TYPES = [
  { id: "furniture", label: "Furniture" },
  { id: "decor", label: "Home decor" },
  { id: "lighting", label: "Lighting" },
  { id: "flooring", label: "Flooring" },
  { id: "curtains", label: "Curtains & blinds" },
  { id: "fabrics", label: "Fabrics" },
  { id: "bath", label: "Bathroom fittings" },
  { id: "clothing", label: "Clothing" },
  { id: "footwear", label: "Footwear" },
  { id: "jewellery", label: "Jewellery & accessories" },
  { id: "optical", label: "Specs & eyewear" },
  { id: "electronics", label: "Electronics" },
  { id: "mobiles", label: "Mobiles & accessories" },
] as const;

export type BusinessTypeId = (typeof BUSINESS_TYPES)[number]["id"];

const BUSINESS_TYPE_IDS: readonly string[] = BUSINESS_TYPES.map((t) => t.id);
export const isBusinessType = (v: unknown): v is BusinessTypeId =>
  typeof v === "string" && BUSINESS_TYPE_IDS.includes(v);

export const businessTypeLabel = (id: string) => BUSINESS_TYPES.find((t) => t.id === id)?.label ?? id;

/**
 * The store's "Type of store" as customers see it (store page, link previews): what the
 * owner typed in Store settings, or else one made from what it sells, e.g.
 * "Furniture store", "Furniture and lighting store", "Clothing, footwear, optical & eyewear and more".
 */
export function storeTypeLabel(category: string, types: readonly string[]): string {
  if (category.trim()) return category.trim();
  const labels = types.map(businessTypeLabel).map((label, i) => (i === 0 ? label : label.toLowerCase()));
  if (!labels.length) return "";
  if (labels.length > 3) return `${labels.slice(0, 3).join(", ")} and more`;
  const list = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
  return `${list} store`;
}

// Stores created before business types existed (the Demo store) sell furniture.
export const DEFAULT_BUSINESS_TYPES: BusinessTypeId[] = ["furniture"];

/** The valid business types in a raw API value, in the order of BUSINESS_TYPES. */
export function toBusinessTypes(raw: unknown): BusinessTypeId[] {
  if (!Array.isArray(raw)) return [...DEFAULT_BUSINESS_TYPES];
  return BUSINESS_TYPES.map((t) => t.id).filter((id) => raw.includes(id));
}

/** `name` is stored on products; `label` is the plain name shown (see SUB_LABELS). */
export type TaxonomySubcategory = { name: string; label: string; image?: string };

export type TaxonomyCategory = {
  name: string;
  label: string;
  icon: LucideIcon;
  businessType: BusinessTypeId;
  /** Thumbnail in public/ (furniture only; other categories use a product photo). */
  image?: string;
  subcategories: TaxonomySubcategory[];
  /** Other words shoppers and owners use for these products (for the picker and catalog search). */
  keywords: string[];
};

// Other names for each category's products, so typing "jug", "almari" or "parda"
// finds it, in the admin category picker and in the catalog search. Shoppers type
// Hindi words in Roman letters (Hinglish), spelt several ways, so the usual
// spellings are all listed. Lowercase; each typed word must start a word here.
const KEYWORDS: Record<string, string> = {
  Sofa: "couch settee divan diwan deewan sectional recliner sofa sofaa",
  Wardrobe: "almirah almari almaari almira almaira cupboard closet armoire",
  Dresser: "dressing table vanity drawers chest mirror shringar",
  Bed: "cot palang palung charpai khat bunk mattress gadda gadde double bed",
  Dining: "dining table bench stool khana mez mej",
  CenterTable: "coffee table tea table centre center mez mej",
  Chair: "armchair seat kursi kursiyan office chair stool",
  "TV Unit": "tv stand entertainment unit media console showcase",
  "Shoe Rack": "shoe stand footwear joota juta chappal",
  Mandir: "mandir mandar temple pooja puja ghar devghar devaghar mandap prayer unit shrine bhagwan",
  "Wall Decor": "painting frame art clock ghadi mirror aaina aina shelf hanging tasveer",
  Jhoomar: "jhoomar jhoomer jhumar jhumer chandelier crystal hanging light",
  "Decorative Lamps": "lamp lamps lampshade shade table lamp wall lamp floor lamp night lamp light batti",
  "Vases & Planters": "vase jug pitcher pot gamla gamle planter urn matka",
  Showpieces: "showpiece figurine idol murti moorti murthi statue sculpture bowl brass peetal pital ornament decor bhagwan god",
  "Cushions & Throws": "cushion pillow takiya takia throw blanket kambal",
  "Candles & Fragrance": "candle mombatti diya deeya diye lantern diffuser fragrance incense agarbatti dhoop pooja puja",
  "Table Decor": "tray coaster runner photo frame desk",
  "Artificial Plants": "fake plant artificial flower phool bonsai",
  "Ceiling Lights": "chandelier jhoomar jhoomer jhumar jhumer pendant hanging light batti",
  "Wall Lights": "sconce wall lamp light batti",
  "Table & Floor Lamps": "lamp study lamp bedside",
  "Outdoor Lights": "garden light gate light solar flood batti",
  "LED & Strip Lights": "bulb led panel strip spot light tubelight tube batti",
  "Decorative Lights": "fairy lights string lights jhalar lantern festive diwali night lamp",
  Flooring: "floor tiles laminate vinyl wooden grass farsh",
  "Carpets & Rugs": "carpet kaleen qaleen galicha rug dari durrie runner",
  Doormats: "mat doormat payandaz",
  Curtains: "parda pardaa parde pardey drape curtain",
  Blinds: "blind chik chick roller roman zebra",
  Wallpaper: "wallpaper wall panel sticker",
  "Curtain Accessories": "rod track hook ring tie back parda",
  "Upholstery Fabric": "upholstery cloth kapda kapra sofa fabric velvet leatherette rexine",
  "Curtain Fabric": "curtain cloth kapda kapra parda sheer blackout",
  "Dress Material": "cloth kapda kapra suit piece cotton silk resham unstitched",
  "Bed Linen": "bedsheet chadar chaddar quilt comforter razai rajai pillow cover takiya",
  "Bath Linen": "towel tauliya toliya bath mat",
  "Table Linen": "tablecloth table cover napkin",
  "Men's Wear": "shirt tshirt trouser pant jeans kurta pajama pyjama blazer suit men gents",
  "Women's Wear": "saree sari kurti suit salwar lehenga lahenga ghagra dress top dupatta women ladies",
  "Kids' Wear": "kids children bachche baby boys girls frock",
  "Winter Wear": "jacket sweater swetar shawl stole thermal woollen garam",
  "Innerwear & Nightwear": "innerwear banyan baniyan nightwear pyjama pajama night suit nighty lounge",
  TVs: "tv television led smart",
  "Home Appliances": "fridge refrigerator washing machine ac air conditioner purifier geyser geezer",
  "Kitchen Appliances": "mixer grinder microwave oven induction chimney kettle toaster",
  "Fans & Coolers": "fan pankha pankhe cooler kular exhaust",
  Audio: "speaker soundbar home theatre headphones earbuds",
  "Mobiles & Accessories": "mobile phone smartphone charger cable power bank cover",
  Computers: "laptop desktop monitor printer keyboard mouse computer",
  "Air Purifiers": "air purifier heater hitar dehumidifier",
  "Cameras & CCTV": "camera cctv security dslr webcam doorbell",
  Gaming: "gaming console playstation xbox controller joystick",
  Sportswear: "sportswear activewear gym track suit lower jersey",
  // Bath & sanitaryware
  "Faucets & Taps": "tap nal nalka tonti tooti faucet mixer bib cock",
  Showers: "shower fuvvara fawara hand shower health faucet jet spray",
  "Wash Basins": "wash basin washbasin sink",
  Toilets: "toilet commode wc western indian latrine flush cistern seat cover",
  "Bath Accessories": "towel rod soap dish sabun hook shelf corner tumbler holder",
  "Bathroom Cabinets & Mirrors": "bathroom cabinet bathroom mirror aaina aina vanity",
  "Kitchen Sinks": "kitchen sink steel sink quartz",
  "Bathtubs & Enclosures": "bathtub tub shower enclosure glass partition",
  "Plumbing Fittings": "angle valve drain jali jaali connection pipe fitting",
  // Footwear
  "Men's Footwear": "shoes joota juta joote jootey chappal sandal floater slipper loafer mojari men gents",
  "Women's Footwear": "heels sandal bellies jutti juti kolhapuri chappal sneakers women ladies",
  "Kids' Footwear": "kids shoes school shoes booties joota chappal",
  "Sports Shoes": "sports shoes running sneakers studs joota",
  "Footwear Care": "socks moze moja insole polish shoe care",
  // Jewellery & accessories ("neckless" and "breslet" are common spellings)
  "Necklaces & Chains": "necklace neckless haar chain pendant locket mangalsutra choker",
  Earrings: "earring jhumka jhumki jhumke bali baali tops stud hoop kundal",
  Rings: "ring angoothi anguthi angothi bichiya bichhua bichua toe ring band",
  "Bangles & Bracelets": "bangle kada kara kangan chudi choodi churi chudiyan bracelet breslet",
  "Jewellery Sets": "bridal set dulhan kundan polki temple jewellery",
  "Anklets & Body Jewellery": "anklet payal payel pajeb paijan nose pin nath nathni laung maang tikka kamarbandh",
  Watches: "watch ghadi ghari wrist watch analog digital",
  "Bags & Wallets": "bag thaila purse batua handbag clutch sling backpack wallet",
  "Belts & Accessories": "belt patta hair clip hairband cufflink keychain brooch",
  // Optical & eyewear
  Eyeglasses: "specs spectacles chashma chasma chashmah chasmah frame eyeglasses",
  Sunglasses: "sunglasses goggles shades chashma chasma",
  "Computer & Reading Glasses": "blue cut computer glasses reading readers chashma",
  "Contact Lenses": "contact lens coloured lens",
  "Spectacle Lenses": "lens lenses power glass number photochromic",
  "Eyewear Accessories": "case cover cleaner cord solution",
  // Mobiles & accessories
  "Mobile Phones": "mobile phone smartphone android iphone keypad fone",
  "Cases & Covers": "cover case back cover flip pouch",
  "Screen Guards": "screen guard tempered glass protector",
  "Chargers & Cables": "charger adapter cable data cable type c usb",
  "Power Banks": "power bank portable charger battery",
  "Earphones & Headsets": "earphones earbuds tws neckband headphones headset",
  "Smartwatches & Bands": "smartwatch smart watch fitness band strap",
  "Holders & Stands": "holder stand car mount selfie stick tripod ring light",
  "Memory & Storage": "memory card sd card pendrive otg",
};

// Plain names for subcategories whose stored name is a hard word for local
// shoppers ("Wall Sconces" -> "Wall Lamps"). Display only: products keep the
// stored name (it's also in URLs and sent to the AI detection), so never
// rename the keys. Names that are already simple aren't listed.
const SUB_LABELS: Record<string, string> = {
  // Furniture
  "Diwan & Daybed": "Diwan",
  "Chest of Drawers": "Drawer Chest",
  "Vanity Table with Stool": "Dressing Table with Stool",
  "Nesting Tables": "Set of Small Tables",
  "Lounge Armchair": "Easy Chair",
  "Accent Chair": "Single Sofa Chair",
  "Shoe Cabinet": "Shoe Almirah",
  // Home decor
  "Figurines & Idols": "Idols & Murti",
  Sculptures: "Statues",
  "Brass & Metal Decor": "Brass Items",
  "Indoor Planters": "Pots & Gamle",
  "Throws & Blankets": "Blankets",
  Diffusers: "Room Fragrance",
  "Trays & Coasters": "Trays & Glass Mats",
  "Bonsai & Succulents": "Small Plants",
  // Lighting
  "Pendant Lights": "Hanging Lights",
  "Flush Mount Lights": "Surface Ceiling Lights",
  "Wall Sconces": "Wall Lamps",
  "Picture Lights": "Painting Lights",
  "Fairy & String Lights": "Jhalar & String Lights",
  // Flooring
  "Area Rugs": "Rugs",
  "Wall-to-Wall Carpet": "Full Room Carpet",
  // Curtains
  "Sheer Curtains": "Net Curtains",
  "Blackout Curtains": "Dark Room Curtains",
  "Tie-Backs": "Curtain Holders",
  // Fabrics
  Leatherette: "Rexine",
  "Sheer Fabric": "Net Fabric",
  "Blackout Fabric": "Dark Room Fabric",
  "Comforters & Quilts": "Razai & Quilts",
  // Clothing
  "Infant Wear": "Baby Clothes",
  "Co-ord Sets": "Matching Sets",
  Thermals: "Thermals (Inner Warmers)",
  Loungewear: "Home Wear",
  // Electronics
  // Bath & sanitaryware
  "Basin Taps": "Wash Basin Taps",
  "Bib Cocks": "Bib Taps",
  "Wall Mixers": "Hot & Cold Mixers",
  "Sensor Taps": "Auto Sensor Taps",
  "Overhead Showers": "Top Showers",
  "Health Faucets": "Jet Spray (Health Faucet)",
  "Table-Top Basins": "Table-Top Wash Basins",
  "Wall-Hung Basins": "Wall Wash Basins",
  "Pedestal Basins": "Wash Basins with Stand",
  "Counter Basins": "Counter Wash Basins",
  "Wall-Hung WC": "Wall Toilets",
  "Floor-Mounted WC": "Western Toilets",
  "Robe Hooks": "Cloth Hooks",
  "Tumbler Holders": "Glass & Brush Holders",
  "Paper Holders": "Tissue Holders",
  "Vanity Units": "Basin Cabinets",
  "Sinks with Drainboard": "Sinks with Drain Tray",
  "Shower Enclosures": "Shower Glass Cabins",
  "Shower Partitions": "Shower Glass Partitions",
  "Angle Valves": "Angle Cocks",
  "Floor Drains": "Floor Jali (Drains)",
  "Waste Couplings": "Waste Pipes",
  // Footwear
  "Sandals & Floaters": "Sandals",
  "Slippers & Flip-Flops": "Chappal & Slippers",
  Mojaris: "Mojari",
  "Flats & Bellies": "Bellies & Flats",
  "Baby Booties": "Baby Shoes",
  "Training Shoes": "Gym Shoes",
  "Sports Studs": "Football Shoes",
  // Jewellery & accessories
  Studs: "Tops & Studs",
  "Drops & Danglers": "Latkan & Danglers",
  "Couple & Engagement Rings": "Engagement & Couple Rings",
  "Cocktail Rings": "Party Rings",
  "Toe Rings": "Bichiya (Toe Rings)",
  "Charm Bracelets": "Fancy Bracelets",
  "Cufflinks & Tie Pins": "Cufflinks",
  // Optical & eyewear
  "Full Rim Frames": "Full Frames",
  "Half Rim Frames": "Half Frames",
  "Rimless Frames": "Frameless",
  Aviator: "Aviator (Pilot Style)",
  Polarised: "Polarised (Anti-Glare)",
  "Blue-Cut Glasses": "Blue-Cut (Mobile & Computer)",
  "Progressive Glasses": "Progressive (Near + Far)",
  "Daily Disposable": "One-Day Lenses",
  "Toric Lenses": "Lenses for Cylinder Power",
  "Single Vision": "Single Power",
  Bifocal: "Bifocal (Kryptok)",
  Progressive: "Progressive (Near + Far)",
  Photochromic: "Photo-Grey (Sun Dark) Lenses",
  "Chains & Cords": "Specs Chains",
  // Mobiles & accessories
  "Feature Phones": "Keypad Phones",
  "Refurbished Phones": "Second-Hand Phones",
  "Rugged Cases": "Strong Covers",
  "Camera Lens Protectors": "Camera Glass",
  "Hydrogel Film": "Hydrogel Screen Guard",
  "OTG Adapters": "OTG Connectors",
};

// Other words for a subcategory's products (beyond its category's KEYWORDS), so a
// search finds the exact kind, e.g. "murti" -> Figurines & Idols. Same rules as KEYWORDS.
const SUB_KEYWORDS: Record<string, string> = {
  // Furniture
  "L-Shape Sofa": "corner sofa l shape",
  "Diwan & Daybed": "diwan deewan dewan takht takhat daybed",
  "Sofa Cum Bed": "sofa cum bed sofa bed",
  "Hydraulic Storage Bed": "box bed storage bed hydraulic",
  "Single Bed": "single palang",
  "Bunk Bed": "double decker",
  "Dressing Table with Mirror": "shringar aaina aina",
  "Study & Office Chair": "revolving chair computer chair",
  "Rocking Chair": "jhoola jhula",
  "Wall-Mounted Mandir": "wall hanging mandir",
  "Floor Mandir": "floor standing big large mandir",
  "Mandir with Doors": "doors shutter storage drawer cabinet",
  "Corner Mandir": "corner",
  // Home decor
  "Wall Clocks": "ghadi ghari clock",
  Mirrors: "aaina aina sheesha shisha",
  "Wall Hangings": "toran bandarwal",
  "Crystal Jhoomar": "crystal glass kanch",
  "Brass & Antique Jhoomar": "brass peetal pital antique vintage",
  "Modern & LED Jhoomar": "modern led ring",
  "Mini Jhoomar": "small chhota",
  "Table Lamps": "desk lamp study lamp",
  "Wall Lamps": "wall light sconce",
  "Floor Lamps": "standing lamp corner lamp",
  "Hanging Lamps": "pendant hanging light",
  "Bedside Lamps": "night lamp bedroom",
  "Indoor Planters": "gamla gamle pot",
  "Figurines & Idols": "murti moorti murthi bhagwan god ganesh ganpati laxmi lakshmi krishna buddha hanuman idol statue figurine",
  Sculptures: "statue murti",
  "Brass & Metal Decor": "brass peetal pital tamba copper",
  "Decorative Bowls": "urli katora",
  "Cushion Covers": "takiya cover",
  "Throws & Blankets": "kambal",
  Candles: "mombatti",
  "Diyas & Lanterns": "diya deeya diye diwali lantern",
  Diffusers: "fragrance aroma agarbatti",
  "Photo Frames": "tasveer photo",
  // Lighting
  Chandeliers: "jhoomar jhoomer jhumar jhumer",
  "Ceiling Fan Lights": "pankha fan light",
  "LED Bulbs": "bulb batti",
  "Strip Lights": "led strip rope light",
  "Fairy & String Lights": "jhalar ladi diwali",
  "Festive Lights": "diwali jhalar ladi",
  // Flooring
  "Area Rugs": "dari durrie kaleen",
  Tiles: "tile tiles",
  // Curtains
  "Door Curtains": "darwaza parda",
  "Sheer Curtains": "net jali jaali",
  "Wall Stickers": "sticker",
  // Fabrics
  Leatherette: "rexine",
  Silk: "resham",
  "Unstitched Suits": "suit piece salwar",
  Bedsheets: "chadar chaddar",
  "Comforters & Quilts": "razai rajai dohar",
  "Pillow Covers": "takiya",
  "Bath Towels": "tauliya toliya",
  "Hand Towels": "rumal napkin",
  // Clothing
  "Kurtas & Ethnic Wear": "kurta pajama sherwani",
  "Shorts & Track Pants": "lower nikar",
  Sarees: "saree sari sadi",
  "Kurtis & Kurtas": "kurti kurta",
  "Salwar Suits": "salwar suit churidar anarkali",
  Lehengas: "lehenga lahenga ghagra choli",
  "Leggings & Palazzos": "leggings plazo palazzo",
  "Infant Wear": "baby newborn jabla",
  "Kids' Ethnic Wear": "kids kurta lehenga",
  Sweaters: "swetar",
  Innerwear: "banyan baniyan vest",
  Nightwear: "nighty night suit",
  // Electronics
  Refrigerators: "fridge",
  "Washing Machines": "washing machine",
  "Air Conditioners": "ac",
  "Water Purifiers": "ro water filter",
  Geysers: "geezer water heater",
  "Mixer Grinders": "mixie mixi",
  "Ceiling Fans": "pankha",
  "Table & Pedestal Fans": "pankha",
  "Air Coolers": "kular",
  "Room Heaters": "hitar",
  // Bath & sanitaryware
  "Basin Taps": "nal tonti",
  "Sink Taps": "nal tonti",
  "Bib Cocks": "nal tonti bib cock",
  "Health Faucets": "jet spray",
  "Indian Toilets": "indian seat latrine",
  "Floor-Mounted WC": "commode western",
  "Flush Tanks": "cistern flush",
  "Soap Dishes": "sabun",
  "Floor Drains": "jali jaali drain",
  // Footwear
  "Formal Shoes": "office shoes joota",
  "Slippers & Flip-Flops": "chappal hawai",
  Mojaris: "mojari jutti nagra",
  "Juttis & Kolhapuris": "jutti juti kolhapuri",
  "School Shoes": "school joota",
  Socks: "moze moja",
  // Jewellery & accessories
  Chains: "chain",
  Necklaces: "haar",
  Mangalsutra: "mangalsutra",
  Studs: "tops",
  Jhumkas: "jhumka jhumki jhumke",
  Hoops: "bali baali",
  "Drops & Danglers": "latkan",
  "Toe Rings": "bichiya bichhua bichua",
  Bangles: "chudi choodi churi chudiyan kangan",
  Kadas: "kada kara",
  "Bridal Sets": "dulhan bridal",
  "Kundan & Polki": "kundan polki",
  Anklets: "payal payel pajeb",
  "Nose Pins & Nath": "nath nathni laung",
  "Maang Tikka": "tikka teeka",
  Kamarbandh: "kamarband tagdi",
  Handbags: "purse",
  Wallets: "batua",
  // Optical & eyewear
  "Reading Glasses": "chalisa near",
  "Progressive Glasses": "near far",
  "Coloured Lenses": "color lens",
  Bifocal: "kryptok",
  Photochromic: "photo grey photogrey",
  // Mobiles & accessories
  "Feature Phones": "keypad button phone",
  "Refurbished Phones": "second hand used",
  "Tempered Glass": "glass guard",
  "Selfie Sticks & Tripods": "selfie stick",
  "Pen Drives": "pendrive",
};

/** The plain name shown for a subcategory (its stored name when it has none). */
export const subcategoryLabel = (name: string) => SUB_LABELS[name.trim()] ?? name;

const words = (s: string | undefined) => (s ? s.split(" ") : []);

// Thumbnail for a furniture subcategory: public/e-catalog/subcategories/<slug>.webp,
// e.g. "Diwan & Daybed" -> diwan-daybed.webp. Drop a file there to add one.
export const subcategoryImage = (name: string) =>
  `/e-catalog/subcategories/${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}.webp`;

type Def = [name: string, label: string, icon: LucideIcon, subcategories: string[], image?: string];

const FURNITURE: Def[] = [
  [
    "Sofa",
    "Sofas",
    Sofa,
    ["L-Shape Sofa", "3-Seater Sofa", "2-Seater Sofa", "Diwan & Daybed", "Sofa Cum Bed", "Recliner Sofa", "Sofa Set"],
    "/e-catalog/highlights/sofas.webp",
  ],
  [
    "Wardrobe",
    "Almirah & Wardrobes",
    DoorClosed,
    ["2-Door Wardrobe", "3-Door Wardrobe", "4-Door Wardrobe", "Sliding Door Wardrobe", "Kids Wardrobe"],
    "/e-catalog/highlights/wardrobes.webp",
  ],
  [
    "Dresser",
    "Dressing Tables",
    Archive,
    ["Dressing Table with Mirror", "Chest of Drawers", "Vanity Table with Stool", "Wall-Mounted Dresser"],
    "/e-catalog/highlights/dresser.webp",
  ],
  [
    "Bed",
    "Beds",
    BedDouble,
    ["King Size Bed", "Queen Size Bed", "Hydraulic Storage Bed", "Single Bed", "Four Poster Bed", "Bunk Bed"],
    "/e-catalog/highlights/beds.webp",
  ],
  [
    "Dining",
    "Dining",
    UtensilsCrossed,
    ["2-Seater Dining Set", "4-Seater Dining Set", "6-Seater Dining Set", "8-Seater Dining Set", "Dining Bench", "Bar Stool"],
    "/e-catalog/highlights/dining.webp",
  ],
  [
    "CenterTable",
    "Center Tables",
    Coffee,
    ["Rectangular Center Table", "Round Center Table", "Nesting Tables", "Storage Center Table", "Lift-Top Center Table"],
    "/e-catalog/highlights/tables.webp",
  ],
  [
    "Chair",
    "Chairs",
    Armchair,
    ["Living Room Armchair", "Lounge Armchair", "Accent Chair", "Dining Chair", "Study & Office Chair", "Rocking Chair"],
    "/e-catalog/highlights/chair.webp",
  ],
  ["TV Unit", "TV Units", Table2, ["Wall-Mounted TV Unit", "Floor TV Unit", "TV Cabinet with Storage"]],
  ["Shoe Rack", "Shoe Racks", Footprints, ["Open Shoe Rack", "Shoe Cabinet", "Shoe Rack with Seat"]],
  // Wooden pooja mandirs (home temples). Small brass/marble idols are decor (Showpieces).
  ["Mandir", "Pooja Mandir", Landmark, ["Wall-Mounted Mandir", "Floor Mandir", "Mandir with Doors", "Corner Mandir"]],
];

const DECOR: Def[] = [
  ["Wall Decor", "Wall Decor", Image, ["Wall Art & Paintings", "Wall Clocks", "Mirrors", "Wall Shelves", "Wall Hangings"]],
  ["Jhoomar", "Jhoomar & Chandeliers", LampCeiling, ["Crystal Jhoomar", "Brass & Antique Jhoomar", "Modern & LED Jhoomar", "Mini Jhoomar"]],
  // "Table & Floor Lamps" (Lighting) is the lighting shop's own; this one is for decor stores.
  ["Decorative Lamps", "Decorative Lamps", Lamp, ["Table Lamps", "Wall Lamps", "Floor Lamps", "Hanging Lamps", "Bedside Lamps"]],
  ["Vases & Planters", "Vases & Planters", Amphora, ["Flower Vases", "Indoor Planters", "Hanging Planters", "Plant Stands"]],
  ["Showpieces", "Showpieces", Gem, ["Figurines & Idols", "Sculptures", "Decorative Bowls", "Brass & Metal Decor"]],
  ["Cushions & Throws", "Cushions & Blankets", Sofa, ["Cushion Covers", "Filled Cushions", "Throws & Blankets"]],
  ["Candles & Fragrance", "Candles, Diyas & Agarbatti", Flame, ["Candles", "Candle Holders", "Diffusers", "Diyas & Lanterns"]],
  ["Table Decor", "Table Decor", Coffee, ["Table Runners", "Trays & Coasters", "Photo Frames", "Desk Decor"]],
  ["Artificial Plants", "Artificial Plants", Flower2, ["Artificial Flowers", "Artificial Plants", "Bonsai & Succulents"]],
];

const LIGHTING: Def[] = [
  ["Ceiling Lights", "Ceiling Lights", LampCeiling, ["Chandeliers", "Pendant Lights", "Flush Mount Lights", "Ceiling Fan Lights"]],
  ["Wall Lights", "Wall Lights", LampWallUp, ["Wall Sconces", "Picture Lights", "Mirror Lights", "Bracket Lights"]],
  ["Table & Floor Lamps", "Lamps", Lamp, ["Table Lamps", "Floor Lamps", "Study Lamps", "Bedside Lamps"]],
  ["Outdoor Lights", "Outdoor Lights", Sun, ["Garden Lights", "Gate Lights", "Solar Lights", "Flood Lights"]],
  ["LED & Strip Lights", "LED Bulbs & Strip Lights", Lightbulb, ["LED Bulbs", "LED Panels", "Strip Lights", "Spot Lights"]],
  ["Decorative Lights", "Jhalar & Decorative Lights", Sparkles, ["Fairy & String Lights", "Lanterns", "Festive Lights", "Night Lamps"]],
];

const FLOORING: Def[] = [
  ["Flooring", "Flooring", FloorTilesIcon, ["Wooden Flooring", "Laminate Flooring", "Vinyl Flooring", "Tiles", "Artificial Grass"]],
  ["Carpets & Rugs", "Carpets & Dari", Layers, ["Area Rugs", "Runners", "Wall-to-Wall Carpet", "Kids Rugs"]],
  ["Doormats", "Doormats", Footprints, ["Indoor Doormats", "Outdoor Doormats", "Anti-Slip Mats"]],
];

const CURTAINS: Def[] = [
  ["Curtains", "Curtains", Blinds, ["Window Curtains", "Door Curtains", "Sheer Curtains", "Blackout Curtains"]],
  ["Blinds", "Blinds", Blinds, ["Roller Blinds", "Roman Blinds", "Zebra Blinds", "Vertical Blinds", "Wooden Blinds"]],
  ["Wallpaper", "Wallpaper", Wallpaper, ["Wallpaper Rolls", "3D Wall Panels", "Wall Stickers", "Kids Wallpaper"]],
  ["Curtain Accessories", "Curtain Rods & Fittings", BrickWall, ["Curtain Rods & Tracks", "Tie-Backs", "Curtain Rings & Hooks"]],
];

const FABRICS: Def[] = [
  ["Upholstery Fabric", "Sofa Fabric", Sofa, ["Velvet", "Linen", "Leatherette", "Jacquard", "Suede"]],
  ["Curtain Fabric", "Curtain Fabric", Blinds, ["Sheer Fabric", "Blackout Fabric", "Printed Fabric", "Plain Fabric"]],
  ["Dress Material", "Dress Material", FabricRollIcon, ["Cotton", "Silk", "Georgette", "Rayon", "Unstitched Suits"]],
  ["Bed Linen", "Bedsheets & Razai", BedDouble, ["Bedsheets", "Comforters & Quilts", "Pillow Covers", "Bed Covers"]],
  ["Bath Linen", "Towels", Bath, ["Bath Towels", "Hand Towels", "Bath Mats"]],
  ["Table Linen", "Table Covers", Scissors, ["Table Covers", "Table Mats", "Napkins"]],
];

// Ready-made garments (raw cloth is under FABRICS).
const CLOTHING: Def[] = [
  [
    "Men's Wear",
    "Men's Wear",
    Shirt,
    ["Shirts", "T-Shirts", "Trousers & Jeans", "Kurtas & Ethnic Wear", "Suits & Blazers", "Shorts & Track Pants"],
  ],
  [
    "Women's Wear",
    "Women's Wear",
    Venus,
    [
      "Sarees",
      "Kurtis & Kurtas",
      "Salwar Suits",
      "Lehengas",
      "Tops & Dresses",
      "Jeans & Trousers",
      "Co-ord Sets",
      "Leggings & Palazzos",
    ],
  ],
  [
    "Kids' Wear",
    "Kids' Wear",
    Baby,
    ["Boys' Clothing", "Girls' Clothing", "Infant Wear", "Kids' Ethnic Wear", "School Uniforms"],
  ],
  ["Winter Wear", "Winter Wear", Snowflake, ["Jackets", "Sweaters", "Shawls & Stoles", "Thermals"]],
  ["Innerwear & Nightwear", "Innerwear & Nightwear", Moon, ["Innerwear", "Nightwear", "Loungewear"]],
  ["Sportswear", "Sportswear", Dumbbell, ["Track Suits", "Sports T-Shirts", "Track Pants", "Gym Wear"]],
];

const ELECTRONICS: Def[] = [
  ["TVs", "TVs", Tv, ["LED TVs", "Smart TVs", "4K TVs", "TV Accessories"]],
  ["Home Appliances", "Home Appliances", Refrigerator, ["Refrigerators", "Washing Machines", "Air Conditioners", "Water Purifiers", "Geysers"]],
  ["Kitchen Appliances", "Kitchen Appliances", CookingPot, ["Mixer Grinders", "Microwave Ovens", "Induction Cooktops", "Chimneys", "Kettles & Toasters"]],
  ["Fans & Coolers", "Fans & Coolers", Fan, ["Ceiling Fans", "Table & Pedestal Fans", "Air Coolers", "Exhaust Fans"]],
  ["Audio", "Audio", Headphones, ["Speakers", "Soundbars & Home Theatre", "Headphones & Earbuds"]],
  // A mobile shop gets the detailed MOBILES categories; this one stays for electronics stores.
  ["Mobiles & Accessories", "Mobiles & Accessories", Smartphone, ["Smartphones", "Chargers & Cables", "Power Banks", "Covers & Screen Guards"]],
  ["Computers", "Computers", Laptop, ["Laptops", "Desktops", "Monitors", "Printers", "Tablets", "Accessories"]],
  ["Air Purifiers", "Air Purifiers & Heaters", AirVent, ["Air Purifiers", "Room Heaters", "Dehumidifiers"]],
  ["Cameras & CCTV", "Cameras & CCTV", Camera, ["Digital Cameras", "CCTV Cameras", "Action Cameras", "Video Doorbells"]],
  ["Gaming", "Gaming", Gamepad2, ["Consoles", "Controllers", "Gaming Accessories"]],
];

const BATH: Def[] = [
  ["Faucets & Taps", "Taps", Droplets, ["Basin Taps", "Sink Taps", "Wall Mixers", "Bib Cocks", "Sensor Taps"]],
  ["Showers", "Showers", ShowerHead, ["Overhead Showers", "Hand Showers", "Health Faucets", "Rain Showers", "Shower Panels"]],
  ["Wash Basins", "Wash Basins", Bath, ["Table-Top Basins", "Wall-Hung Basins", "Pedestal Basins", "Counter Basins"]],
  ["Toilets", "Toilets", Toilet, ["Wall-Hung WC", "Floor-Mounted WC", "Indian Toilets", "Toilet Seat Covers", "Flush Tanks"]],
  [
    "Bath Accessories",
    "Bath Accessories",
    Sparkles,
    ["Towel Rods & Rings", "Soap Dishes", "Robe Hooks", "Corner Shelves", "Tumbler Holders", "Paper Holders"],
  ],
  ["Bathroom Cabinets & Mirrors", "Bathroom Cabinets & Mirrors", Archive, ["Mirror Cabinets", "Bathroom Mirrors", "Vanity Units"]],
  ["Kitchen Sinks", "Kitchen Sinks", CookingPot, ["Single Bowl Sinks", "Double Bowl Sinks", "Sinks with Drainboard", "Quartz Sinks"]],
  ["Bathtubs & Enclosures", "Bathtubs & Shower Glass", Bath, ["Bathtubs", "Shower Enclosures", "Shower Partitions"]],
  ["Plumbing Fittings", "Pipe Fittings", Wrench, ["Angle Valves", "Floor Drains", "Connection Pipes", "Waste Couplings"]],
];

const FOOTWEAR: Def[] = [
  [
    "Men's Footwear",
    "Men's Footwear",
    Footprints,
    ["Formal Shoes", "Casual Shoes", "Sports Shoes", "Sandals & Floaters", "Slippers & Flip-Flops", "Mojaris"],
  ],
  [
    "Women's Footwear",
    "Women's Footwear",
    Footprints,
    ["Heels", "Flats & Bellies", "Sandals", "Juttis & Kolhapuris", "Sneakers", "Slippers"],
  ],
  ["Kids' Footwear", "Kids' Footwear", Baby, ["School Shoes", "Sports Shoes", "Sandals", "Baby Booties"]],
  ["Sports Shoes", "Sports Shoes", Dumbbell, ["Running Shoes", "Walking Shoes", "Training Shoes", "Sports Studs"]],
  ["Footwear Care", "Socks & Shoe Care", Sparkles, ["Socks", "Insoles", "Shoe Polish & Care"]],
];

const JEWELLERY: Def[] = [
  ["Necklaces & Chains", "Necklaces & Chains", Gem, ["Chains", "Necklaces", "Pendants", "Mangalsutra", "Chokers"]],
  ["Earrings", "Earrings", Diamond, ["Studs", "Jhumkas", "Hoops", "Drops & Danglers", "Ear Cuffs"]],
  ["Rings", "Rings", Diamond, ["Couple & Engagement Rings", "Cocktail Rings", "Men's Rings", "Toe Rings"]],
  ["Bangles & Bracelets", "Bangles & Bracelets", Gem, ["Bangles", "Kadas", "Bracelets", "Charm Bracelets"]],
  ["Jewellery Sets", "Jewellery Sets", Crown, ["Bridal Sets", "Necklace Sets", "Kundan & Polki", "Temple Jewellery"]],
  ["Anklets & Body Jewellery", "Payal, Nath & Tikka", Sparkles, ["Anklets", "Nose Pins & Nath", "Maang Tikka", "Kamarbandh"]],
  ["Watches", "Watches", Watch, ["Men's Watches", "Women's Watches", "Kids' Watches", "Couple Watches", "Smartwatches"]],
  ["Bags & Wallets", "Bags & Wallets", ShoppingBag, ["Handbags", "Sling Bags", "Clutches", "Backpacks", "Wallets"]],
  ["Belts & Accessories", "Belts & Hair Accessories", Wallet, ["Belts", "Hair Accessories", "Cufflinks & Tie Pins", "Keychains"]],
];

const OPTICAL: Def[] = [
  ["Eyeglasses", "Specs & Frames", Glasses, ["Full Rim Frames", "Half Rim Frames", "Rimless Frames", "Kids' Frames"]],
  ["Sunglasses", "Sunglasses", Sun, ["Aviator", "Wayfarer", "Round", "Polarised", "Sports Sunglasses"]],
  ["Computer & Reading Glasses", "Computer & Reading Specs", Laptop, ["Blue-Cut Glasses", "Reading Glasses", "Progressive Glasses"]],
  ["Contact Lenses", "Contact Lenses", Eye, ["Daily Disposable", "Monthly Lenses", "Coloured Lenses", "Toric Lenses"]],
  ["Spectacle Lenses", "Specs Lenses", ScanEye, ["Single Vision", "Bifocal", "Progressive", "Photochromic"]],
  ["Eyewear Accessories", "Specs Covers & Cleaners", Package, ["Cases", "Lens Cleaners", "Chains & Cords", "Lens Solution"]],
];

const MOBILES: Def[] = [
  ["Mobile Phones", "Mobile Phones", Smartphone, ["Smartphones", "Feature Phones", "Refurbished Phones"]],
  ["Cases & Covers", "Cases & Covers", Shield, ["Back Covers", "Flip Covers", "Silicone Cases", "Rugged Cases", "Pouches"]],
  ["Screen Guards", "Screen Guards", Layers, ["Tempered Glass", "Privacy Glass", "Camera Lens Protectors", "Hydrogel Film"]],
  ["Chargers & Cables", "Chargers & Cables", Cable, ["Wall Chargers", "Fast Chargers", "Wireless Chargers", "Car Chargers", "USB Cables"]],
  ["Power Banks", "Power Banks", BatteryCharging, ["10000 mAh", "20000 mAh", "Wireless Power Banks", "Magnetic Power Banks"]],
  ["Earphones & Headsets", "Earphones & Earbuds", Headphones, ["Wireless Earbuds", "Neckbands", "Wired Earphones", "Bluetooth Headphones"]],
  ["Smartwatches & Bands", "Smartwatches & Bands", Watch, ["Smartwatches", "Fitness Bands", "Watch Straps"]],
  ["Holders & Stands", "Mobile Stands & Holders", SmartphoneCharging, ["Car Mounts", "Desk Stands", "Selfie Sticks & Tripods", "Ring Lights"]],
  ["Memory & Storage", "Memory Cards & Pen Drives", HardDrive, ["Memory Cards", "Pen Drives", "OTG Adapters"]],
];

const DEFS: Record<BusinessTypeId, Def[]> = {
  furniture: FURNITURE,
  decor: DECOR,
  lighting: LIGHTING,
  flooring: FLOORING,
  curtains: CURTAINS,
  fabrics: FABRICS,
  bath: BATH,
  clothing: CLOTHING,
  footwear: FOOTWEAR,
  jewellery: JEWELLERY,
  optical: OPTICAL,
  electronics: ELECTRONICS,
  mobiles: MOBILES,
};

/** Every predefined category, in display order (business type, then category). */
export const TAXONOMY: TaxonomyCategory[] = BUSINESS_TYPES.flatMap(({ id }) =>
  DEFS[id].map(([name, label, icon, subcategories, image]) => ({
    name,
    label,
    icon,
    businessType: id,
    image,
    subcategories: subcategories.map((sub) => ({
      name: sub,
      label: subcategoryLabel(sub),
      // Only furniture has subcategory thumbnails (public/e-catalog/subcategories/).
      image: id === "furniture" ? subcategoryImage(sub) : undefined,
    })),
    keywords: words(KEYWORDS[name]),
  })),
);

const key = (s: string) => s.trim().toLowerCase();
const BY_NAME = new Map(TAXONOMY.map((c) => [key(c.name), c]));

/** The predefined category with this name (case-insensitive), if any. */
export const findCategory = (name: string) => BY_NAME.get(key(name));

export const categoryLabel = (name: string) => findCategory(name)?.label ?? name;

/**
 * Extra words a product can be searched by, from its category and subcategory: their
 * plain labels and other (Hindi and local) names, e.g. "almari" for a wardrobe.
 * Empty for a category that isn't predefined.
 */
export function searchTerms(categoryName: string, subcategoryName: string): string[] {
  const category = findCategory(categoryName);
  const sub = subcategoryName.trim();
  return [
    ...(category ? [category.label, ...category.keywords] : []),
    ...(sub ? [subcategoryLabel(sub), ...words(SUB_KEYWORDS[sub])] : []),
  ];
}

/** A subcategory's other names, for the category picker's search ("murti" -> Figurines & Idols). */
export const subcategorySearchText = (name: string) => `${subcategoryLabel(name)} ${SUB_KEYWORDS[name.trim()] ?? ""}`.trim();
export const categoryIcon = (name: string): LucideIcon => findCategory(name)?.icon ?? Package;
export const isFurnitureCategory = (name: string) => findCategory(name)?.businessType === "furniture";

/** The predefined categories of these business types (all of them when none are given). */
export function categoriesFor(types: readonly string[]): TaxonomyCategory[] {
  return types.length ? TAXONOMY.filter((c) => types.includes(c.businessType)) : TAXONOMY;
}

/** Category names in display order: predefined ones first (taxonomy order), then the rest A–Z. */
export function sortCategoryNames(names: Iterable<string>): string[] {
  const order = new Map(TAXONOMY.map((c, i) => [c.name, i]));
  return [...new Set(names)].sort((a, b) => {
    const ia = order.get(a) ?? Infinity;
    const ib = order.get(b) ?? Infinity;
    return ia !== ib ? ia - ib : a.localeCompare(b);
  });
}

export const CUSTOM_GROUP = "Your categories";

/** A category as offered in the admin picker and sent to the AI detection. */
export type PickerCategory = {
  name: string;
  label: string;
  icon: LucideIcon;
  image?: string;
  /** Business type label, or CUSTOM_GROUP for the store's own categories. */
  group: string;
  subcategories: TaxonomySubcategory[];
  /** Other words for its products, for the picker's search (none on custom categories). */
  keywords: string[];
};

const toPicker = (c: TaxonomyCategory): PickerCategory => ({
  name: c.name,
  label: c.label,
  icon: c.icon,
  image: c.image,
  group: businessTypeLabel(c.businessType),
  subcategories: [...c.subcategories],
  keywords: c.keywords,
});

/**
 * The predefined categories of the business types a store does NOT sell, offered as
 * suggestions while searching the category picker (e.g. "Vases & Planters" for a jug
 * in a furniture store).
 */
export function otherCategories(types: readonly string[]): PickerCategory[] {
  return types.length ? TAXONOMY.filter((c) => !types.includes(c.businessType)).map(toPicker) : [];
}

/**
 * The categories a store works with: the predefined categories of its business
 * types, plus every category and subcategory its products already use (custom
 * ones, or predefined ones from another business type).
 */
export function storeCategories(
  types: readonly string[],
  products: readonly { categoryName: string; subcategoryName: string }[],
): PickerCategory[] {
  const result: PickerCategory[] = categoriesFor(types).map(toPicker);
  const byName = new Map(result.map((c) => [key(c.name), c]));

  for (const p of products) {
    const name = p.categoryName.trim();
    if (!name) continue;
    let category = byName.get(key(name));
    if (!category) {
      const known = findCategory(name);
      category = known
        ? toPicker(known)
        : { name, label: name, icon: Package, group: CUSTOM_GROUP, subcategories: [], keywords: [] };
      result.push(category);
      byName.set(key(name), category);
    }
    const sub = p.subcategoryName.trim();
    if (sub && !category.subcategories.some((s) => key(s.name) === key(sub))) {
      category.subcategories.push({ name: sub, label: subcategoryLabel(sub) });
    }
  }
  return result;
}
