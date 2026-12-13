/**
 * Centralized One4All Digital Cookbook Menu Data
 * --------------------------------------------
 * HOW TO UPDATE MEDIA & NUTRITION:
 * 1. Videos: Paste your MP4/WebM URL into `videoUrl` for any category below.
 *    Leave `videoUrl` empty ("") or as "PASTE_YOUR_VIDEO_URL_HERE" to show
 *    the high-resolution editorial poster preview state without network errors.
 * 2. Images: Replace files in `public/assets/` (noodles.jpg, pizza.jpg, etc.)
 *    or update `poster`, `thumbnail`, or per-item `image` paths below.
 * 3. Nutrition: Edit any dish's `servingSize` or `nutrition` object
 *    ({ calories, protein, carbohydrates, fat, fibre, sugar, sodium })
 *    right inside that dish entry below. Values are culinary estimates.
 * 4. Page-turn sound: Replace `public/assets/sounds/page-turn.mp3` or update
 *    `PAGE_TURN_SOUND` in `src/utils/pageTurnSound.js`.
 */

export const PLACEHOLDER_VIDEO_TOKENS = new Set([
  "",
  "PASTE_YOUR_VIDEO_URL_HERE",
  "YOUR_VIDEO_URL_HERE",
]);

export function isPlayableVideoUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || PLACEHOLDER_VIDEO_TOKENS.has(trimmed)) return false;
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("blob:")
  );
}

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

const ASSET_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";

export const FALLBACK_FOOD_IMAGE = `${ASSET_BASE}assets/noodles.jpg`;

export const menuData = [
  {
    id: "noodles",
    name: "Noodles",
    italicSubtitle: "wok-tossed & aromatic",
    description: "Comfort, flavour and everything in between.",
    sectionLabel: "CHOOSE YOUR NOODLES",
    videoUrl: "", // Paste MP4 URL here when ready, e.g. "/videos/noodles.mp4" or "https://..."
    videoDurationLabel: "0:12",
    poster: `${ASSET_BASE}assets/noodles.jpg`,
    thumbnail: `${ASSET_BASE}assets/noodles.jpg`,
    defaultItemId: "paneer-noodles",
    items: [
      {
        id: "paneer-noodles",
        name: "Paneer Noodles",
        description: "Wok-tossed noodles with crisp seared paneer, scallions & sesame.",
        price: 180,
        image: `${ASSET_BASE}assets/noodles.jpg`,
        servingSize: "Per serving (340 g)",
        nutrition: {
          calories: 420,
          protein: 14,
          carbohydrates: 58,
          fat: 15,
          fibre: 4,
          sugar: 6,
          sodium: 680,
        },
      },
      {
        id: "schezwan-noodles",
        name: "Schezwan Noodles",
        description: "Fiery house-roasted red chilli paste with crunchy bell peppers.",
        price: 160,
        image: `${ASSET_BASE}assets/noodles.jpg`,
        servingSize: "Per serving (320 g)",
        nutrition: {
          calories: 390,
          protein: 9,
          carbohydrates: 61,
          fat: 12,
          fibre: 5,
          sugar: 7,
          sodium: 790,
        },
      },
      {
        id: "veg-hakka-noodles",
        name: "Veg Hakka Noodles",
        description: "Classic smoky street-style noodles with julienned garden greens.",
        price: 150,
        image: `${ASSET_BASE}assets/noodles.jpg`,
        servingSize: "Per serving (310 g)",
        nutrition: {
          calories: 355,
          protein: 8,
          carbohydrates: 56,
          fat: 10,
          fibre: 5,
          sugar: 4,
          sodium: 640,
        },
      },
      {
        id: "chilli-garlic-noodles",
        name: "Chilli Garlic Noodles",
        description: "Fragrant burnt garlic, crushed red chillies & spring onions.",
        price: 170,
        image: `${ASSET_BASE}assets/noodles.jpg`,
        servingSize: "Per serving (315 g)",
        nutrition: {
          calories: 375,
          protein: 9,
          carbohydrates: 57,
          fat: 12,
          fibre: 4,
          sugar: 5,
          sodium: 720,
        },
      },
      {
        id: "manchurian-noodles",
        name: "Manchurian Noodles",
        description: "Silky noodles paired with crisp veggie dumplings in savoury glaze.",
        price: 190,
        image: `${ASSET_BASE}assets/noodles.jpg`,
        servingSize: "Per serving (360 g)",
        nutrition: {
          calories: 465,
          protein: 11,
          carbohydrates: 64,
          fat: 18,
          fibre: 5,
          sugar: 8,
          sodium: 830,
        },
      },
      {
        id: "singapore-noodles",
        name: "Singapore Noodles",
        description: "Curried vermicelli tossed with sweet peppers & spiced crunch.",
        price: 200,
        image: `${ASSET_BASE}assets/noodles.jpg`,
        servingSize: "Per serving (330 g)",
        nutrition: {
          calories: 405,
          protein: 10,
          carbohydrates: 59,
          fat: 13,
          fibre: 5,
          sugar: 6,
          sodium: 710,
        },
      },
    ],
  },
  {
    id: "pizza",
    name: "Pizza",
    italicSubtitle: "stone-baked & blistered",
    description: "Hand-stretched sourdough baked until golden and bubbling.",
    sectionLabel: "CHOOSE YOUR PIZZA",
    videoUrl: "", // Paste MP4 URL here when ready
    videoDurationLabel: "0:14",
    poster: `${ASSET_BASE}assets/pizza.jpg`,
    thumbnail: `${ASSET_BASE}assets/pizza.jpg`,
    defaultItemId: "margherita-pizza",
    items: [
      {
        id: "margherita-pizza",
        name: "Margherita Pizza",
        description: "Crushed San Marzano tomatoes, fresh mozzarella & sweet basil.",
        price: 199,
        image: `${ASSET_BASE}assets/pizza.jpg`,
        servingSize: "Per serving (280 g)",
        nutrition: {
          calories: 540,
          protein: 21,
          carbohydrates: 66,
          fat: 20,
          fibre: 3,
          sugar: 6,
          sodium: 860,
        },
      },
      {
        id: "farmhouse-pizza",
        name: "Farmhouse Pizza",
        description: "Charred bell peppers, roasted mushrooms, sweet corn & red onion.",
        price: 299,
        image: `${ASSET_BASE}assets/pizza.jpg`,
        servingSize: "Per serving (320 g)",
        nutrition: {
          calories: 610,
          protein: 22,
          carbohydrates: 70,
          fat: 24,
          fibre: 6,
          sugar: 8,
          sodium: 920,
        },
      },
      {
        id: "paneer-tikka-pizza",
        name: "Paneer Tikka Pizza",
        description: "Tandoor-spiced cottage cheese, pickled onions & mint crema.",
        price: 279,
        image: `${ASSET_BASE}assets/pizza.jpg`,
        servingSize: "Per serving (330 g)",
        nutrition: {
          calories: 660,
          protein: 27,
          carbohydrates: 68,
          fat: 28,
          fibre: 4,
          sugar: 7,
          sodium: 980,
        },
      },
      {
        id: "schezwan-pizza",
        name: "Schezwan Pizza",
        description: "Smoky Schezwan glaze, crisp peppers, scallions & melted cheddar.",
        price: 249,
        image: `${ASSET_BASE}assets/pizza.jpg`,
        servingSize: "Per serving (310 g)",
        nutrition: {
          calories: 625,
          protein: 21,
          carbohydrates: 69,
          fat: 25,
          fibre: 4,
          sugar: 9,
          sodium: 1020,
        },
      },
    ],
  },
  {
    id: "pasta",
    name: "Pasta",
    italicSubtitle: "silky & slow-simmered",
    description: "Al dente ribbons coated in rich, velvety kitchen sauces.",
    sectionLabel: "CHOOSE YOUR PASTA",
    videoUrl: "", // Paste MP4 URL here when ready
    videoDurationLabel: "0:12",
    poster: `${ASSET_BASE}assets/pasta.jpg`,
    thumbnail: `${ASSET_BASE}assets/pasta.jpg`,
    defaultItemId: "alfredo-pasta",
    items: [
      {
        id: "alfredo-pasta",
        name: "Alfredo Pasta",
        description: "Creamy aged parmesan, roasted garlic butter & cracked pepper.",
        price: 229,
        image: `${ASSET_BASE}assets/pasta.jpg`,
        servingSize: "Per serving (310 g)",
        nutrition: {
          calories: 580,
          protein: 18,
          carbohydrates: 54,
          fat: 31,
          fibre: 3,
          sugar: 5,
          sodium: 780,
        },
      },
      {
        id: "arrabbiata-pasta",
        name: "Arrabbiata Pasta",
        description: "Slow-simmered plum tomatoes, garlic confit & Calabrian chilli.",
        price: 199,
        image: `${ASSET_BASE}assets/pasta.jpg`,
        servingSize: "Per serving (300 g)",
        nutrition: {
          calories: 430,
          protein: 13,
          carbohydrates: 62,
          fat: 13,
          fibre: 5,
          sugar: 8,
          sodium: 740,
        },
      },
      {
        id: "pink-sauce-pasta",
        name: "Pink Sauce Pasta",
        description: "Velvety tomato reduction swirled with cream & fresh oregano.",
        price: 249,
        image: `${ASSET_BASE}assets/pasta.jpg`,
        servingSize: "Per serving (310 g)",
        nutrition: {
          calories: 510,
          protein: 16,
          carbohydrates: 58,
          fat: 22,
          fibre: 4,
          sugar: 7,
          sodium: 760,
        },
      },
      {
        id: "pesto-pasta",
        name: "Pesto Pasta",
        description: "Stone-ground sweet basil, toasted pine nuts & olive oil.",
        price: 269,
        image: `${ASSET_BASE}assets/pasta.jpg`,
        servingSize: "Per serving (295 g)",
        nutrition: {
          calories: 545,
          protein: 16,
          carbohydrates: 52,
          fat: 29,
          fibre: 4,
          sugar: 3,
          sodium: 690,
        },
      },
    ],
  },
  {
    id: "burgers",
    name: "Burgers",
    italicSubtitle: "pressed & brioche-bunned",
    description: "Toasted butter brioche stacked with crisp textures and bold sauces.",
    sectionLabel: "CHOOSE YOUR BURGER",
    videoUrl: "", // Paste MP4 URL here when ready
    videoDurationLabel: "0:11",
    poster: `${ASSET_BASE}assets/burgers.jpg`,
    thumbnail: `${ASSET_BASE}assets/burgers.jpg`,
    defaultItemId: "cheese-burger",
    items: [
      {
        id: "classic-veg-burger",
        name: "Classic Veg Burger",
        description: "Herb-crusted garden patty, crisp lettuce, tomato & mustard.",
        price: 129,
        image: `${ASSET_BASE}assets/burgers.jpg`,
        servingSize: "Per serving (220 g)",
        nutrition: {
          calories: 395,
          protein: 11,
          carbohydrates: 46,
          fat: 17,
          fibre: 4,
          sugar: 6,
          sodium: 620,
        },
      },
      {
        id: "cheese-burger",
        name: "Cheese Burger",
        description: "Double melted aged cheddar, caramelized onions & house pickles.",
        price: 159,
        image: `${ASSET_BASE}assets/burgers.jpg`,
        servingSize: "Per serving (240 g)",
        nutrition: {
          calories: 470,
          protein: 16,
          carbohydrates: 45,
          fat: 24,
          fibre: 3,
          sugar: 7,
          sodium: 790,
        },
      },
      {
        id: "paneer-burger",
        name: "Paneer Burger",
        description: "Crispy spiced paneer slab, smoky chipotle crema & crunchy slaw.",
        price: 179,
        image: `${ASSET_BASE}assets/burgers.jpg`,
        servingSize: "Per serving (255 g)",
        nutrition: {
          calories: 520,
          protein: 20,
          carbohydrates: 47,
          fat: 27,
          fibre: 3,
          sugar: 6,
          sodium: 810,
        },
      },
      {
        id: "crispy-veg-burger",
        name: "Crispy Veg Burger",
        description: "Golden panko-fried patty, crunchy iceberg & roasted garlic aioli.",
        price: 149,
        image: `${ASSET_BASE}assets/burgers.jpg`,
        servingSize: "Per serving (235 g)",
        nutrition: {
          calories: 445,
          protein: 12,
          carbohydrates: 49,
          fat: 22,
          fibre: 4,
          sugar: 5,
          sodium: 680,
        },
      },
    ],
  },
  {
    id: "desserts",
    name: "Desserts",
    italicSubtitle: "warm & bittersweet",
    description: "Crafted to linger long after the last spoonful.",
    sectionLabel: "CHOOSE YOUR DESSERT",
    videoUrl: "", // Paste MP4 URL here when ready
    videoDurationLabel: "0:10",
    poster: `${ASSET_BASE}assets/desserts.jpg`,
    thumbnail: `${ASSET_BASE}assets/desserts.jpg`,
    defaultItemId: "tiramisu",
    items: [
      {
        id: "tiramisu",
        name: "Tiramisu",
        description: "Espresso-soaked savoiardi layered with mascarpone & dark cocoa.",
        price: 199,
        image: `${ASSET_BASE}assets/desserts.jpg`,
        servingSize: "Per serving (150 g)",
        nutrition: {
          calories: 340,
          protein: 6,
          carbohydrates: 34,
          fat: 20,
          fibre: 1,
          sugar: 21,
          sodium: 130,
        },
      },
      {
        id: "chocolate-brownie",
        name: "Chocolate Brownie",
        description: "Dense 70% dark chocolate fudge square with crackly glazed top.",
        price: 149,
        image: `${ASSET_BASE}assets/desserts.jpg`,
        servingSize: "Per serving (130 g)",
        nutrition: {
          calories: 380,
          protein: 5,
          carbohydrates: 44,
          fat: 21,
          fibre: 3,
          sugar: 28,
          sodium: 165,
        },
      },
      {
        id: "cheesecake",
        name: "Cheesecake",
        description: "Velvety baked cream cheese resting on a buttery biscuit crumb.",
        price: 219,
        image: `${ASSET_BASE}assets/desserts.jpg`,
        servingSize: "Per serving (155 g)",
        nutrition: {
          calories: 410,
          protein: 7,
          carbohydrates: 38,
          fat: 26,
          fibre: 1,
          sugar: 24,
          sodium: 230,
        },
      },
      {
        id: "sizzling-brownie",
        name: "Sizzling Brownie",
        description: "Warm fudge brownie with vanilla bean cream & hot chocolate pour.",
        price: 229,
        image: `${ASSET_BASE}assets/desserts.jpg`,
        servingSize: "Per serving (210 g)",
        nutrition: {
          calories: 515,
          protein: 7,
          carbohydrates: 62,
          fat: 27,
          fibre: 3,
          sugar: 41,
          sodium: 210,
        },
      },
    ],
  },
];
