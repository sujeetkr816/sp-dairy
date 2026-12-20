
const pulseItems = [
  "Masoor Dal",
  "Whole Masoor",
  "Chana Dal",
  "Kabuli Chana",
  "Kala Chana",
  "Arhar Dal",
  "Moong Dhuli",
  "Moong Sabut",
  "Urad Dhuli",
  "Urad Sabut",
  "Urad Chilka",
  "Yellow Matar",
  "Green Peas",
  "Rajma",
  "Lobia",
  "Kulthi Dal",
  "Moth Beans",
  "Soybean",
];

const grainItems = [
  "Rice",
  "Basmati Rice",
  "Brown Rice",
  "Wheat",
  "Maize",
  "Barley",
  "Bajra",
  "Jowar",
  "Ragi",
  "Foxtail Millet",
  "Little Millet",
  "Kodo Millet",
  "Barnyard Millet",
  "Oats",
  "Dalia",
];

const pulsesAndGrains = [
  ...pulseItems.map((name, index) => ({
    id: `pulse-${index + 1}`,
    name,
    category: "Pulses",
    quantities: ["500g", "1kg"],
  })),
  ...grainItems.map((name, index) => ({
    id: `grain-${index + 1}`,
    name,
    category: "Grains",
    quantities: ["500g", "1kg"],
  })),
];

export const MARKETPLACE_CATEGORIES = [
  "All",
  "Vegetables",
  "Fruits",
  "Pulses",
  "Grains",
  "Dairy",
  "Grocery",
  "Food & Mess",
];

const vegetableOptions = ["100g", "200g", "250g", "500g", "1kg"];
const largeVegetableOptions = ["500g", "1kg"];

export const MARKETPLACE_PRODUCTS = [
  // VEGETABLES
  { id: "veg-01", name: "Tomato", category: "Vegetables", quantities: ["250g", "500g", "1kg"] },
  { id: "veg-02", name: "Potato", category: "Vegetables", quantities: ["500g", "1kg"] },
  { id: "veg-03", name: "Onion", category: "Vegetables", quantities: ["500g", "1kg"] },
  { id: "veg-04", name: "Garlic", category: "Vegetables", quantities: ["100g", "200g"] },
  { id: "veg-05", name: "Green Chilli", category: "Vegetables", quantities: ["100g", "200g"] },
  { id: "veg-06", name: "Ginger", category: "Vegetables", quantities: ["100g", "200g"] },
  { id: "veg-07", name: "Green Peas", category: "Vegetables", quantities: ["250g"] },
  ...[
    "Lady Finger", "Brinjal", "Cucumber", "Bitter Gourd",
    "Carrot", "Radish", "Beans", "Capsicum", "Beetroot"
  ].map((name, index) => ({
    id: `veg-${String(index + 8).padStart(2, "0")}`,
    name,
    category: "Vegetables",
    quantities: vegetableOptions,
  })),
  ...[
    "Cauliflower", "Cabbage", "Bottle Gourd", "Pumpkin",
    "Ridge Gourd", "Ash Gourd"
  ].map((name, index) => ({
    id: `veg-large-${index + 1}`,
    name,
    category: "Vegetables",
    quantities: largeVegetableOptions,
  })),
  ...[
    "Spinach", "Coriander", "Mint", "Fenugreek"
  ].map((name, index) => ({
    id: `veg-leaf-${index + 1}`,
    name,
    category: "Vegetables",
    quantities: ["100g", "200g", "250g", "500g"],
  })),

  // FRUITS
  ...[
    "Apple", "Grapes", "Guava", "Orange", "Mango",
    "Pomegranate", "Papaya", "Pear", "Sweet Lime"
  ].map((name, index) => ({
    id: `fruit-${index + 1}`,
    name,
    category: "Fruits",
    quantities: ["250g", "500g", "1kg"],
  })),
  { id: "fruit-10", name: "Banana", category: "Fruits", quantities: ["6 pieces", "12 pieces"] },
  { id: "fruit-11", name: "Watermelon", category: "Fruits", quantities: ["1 piece", "2 pieces"] },

  // AGRICULTURE & GRAINS
  // PULSES AND GRAINS
...pulsesAndGrains,
];

export function calculateBulkDelivery(distanceKm, weightKg) {
  if (weightKg <= 25) return 0;

  return (Number(distanceKm) * 1) + (Number(weightKg) * 0.50);
}
