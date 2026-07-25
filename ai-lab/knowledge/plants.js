const PROFILE_DEFINITIONS = Object.freeze({
  fruitingVegetable: {
    preferredMoistureRange: [48, 68], recommendedThreshold: 42, recommendedWaterDuration: 7,
    recommendedWaterIntervalHours: 18, preferredSoils: ["Loamy", "Organic Potting Mix", "Raised Bed Mix"],
    waterRequirement: "High", sunlightRequirement: "Full sun", rootType: "Fibrous to moderately deep",
    growthStageNotes: "Increase consistency during flowering and fruit set; avoid large wet-dry swings.",
    indoorSuitability: "Limited without strong grow lights", outdoorSuitability: "Excellent in warm seasons",
    overwateringSensitivity: "Medium", droughtSensitivity: "High",
    generalCareNotes: "Water at the root zone, maintain airflow, and support fruiting stems when needed."
  },
  leafyVegetable: {
    preferredMoistureRange: [55, 75], recommendedThreshold: 50, recommendedWaterDuration: 5,
    recommendedWaterIntervalHours: 14, preferredSoils: ["Loamy", "Compost Mix", "Raised Bed Mix"],
    waterRequirement: "High", sunlightRequirement: "Partial sun to full sun", rootType: "Shallow fibrous",
    growthStageNotes: "Young leaves need steady moisture; drought quickly causes bitterness or bolting.",
    indoorSuitability: "Good with bright light", outdoorSuitability: "Excellent in mild weather",
    overwateringSensitivity: "Medium", droughtSensitivity: "High",
    generalCareNotes: "Keep the upper root zone evenly moist and avoid waterlogging around the crown."
  },
  rootVegetable: {
    preferredMoistureRange: [42, 62], recommendedThreshold: 38, recommendedWaterDuration: 6,
    recommendedWaterIntervalHours: 24, preferredSoils: ["Sandy Loam", "Loamy", "Raised Bed Mix"],
    waterRequirement: "Medium", sunlightRequirement: "Full sun", rootType: "Storage root or bulb",
    growthStageNotes: "Maintain even moisture during root expansion but reduce saturation near harvest.",
    indoorSuitability: "Possible in deep containers", outdoorSuitability: "Excellent",
    overwateringSensitivity: "High", droughtSensitivity: "Medium",
    generalCareNotes: "Use loose soil with strong drainage to prevent malformed roots and rot."
  },
  herbMoist: {
    preferredMoistureRange: [48, 68], recommendedThreshold: 43, recommendedWaterDuration: 4,
    recommendedWaterIntervalHours: 20, preferredSoils: ["Organic Potting Mix", "Loamy", "Compost Mix"],
    waterRequirement: "Medium-high", sunlightRequirement: "Bright light to partial sun", rootType: "Shallow fibrous",
    growthStageNotes: "Frequent harvesting increases water demand; protect tender leaves from prolonged dryness.",
    indoorSuitability: "Excellent near a bright window", outdoorSuitability: "Excellent",
    overwateringSensitivity: "Medium", droughtSensitivity: "High",
    generalCareNotes: "Pinch regularly, keep the root zone moist but ventilated, and avoid wet foliage overnight."
  },
  herbDry: {
    preferredMoistureRange: [28, 48], recommendedThreshold: 25, recommendedWaterDuration: 4,
    recommendedWaterIntervalHours: 48, preferredSoils: ["Sandy Loam", "Herb Mix", "Perlite Mix"],
    waterRequirement: "Low", sunlightRequirement: "Full sun", rootType: "Fine woody roots",
    growthStageNotes: "Established plants prefer a drying cycle; young transplants need slightly more moisture.",
    indoorSuitability: "Good with strong light", outdoorSuitability: "Excellent in dry climates",
    overwateringSensitivity: "High", droughtSensitivity: "Low",
    generalCareNotes: "Prioritize drainage and allow the upper soil layer to dry before watering."
  },
  flowering: {
    preferredMoistureRange: [42, 62], recommendedThreshold: 38, recommendedWaterDuration: 5,
    recommendedWaterIntervalHours: 24, preferredSoils: ["Organic Potting Mix", "Loamy", "Flowering Plant Mix"],
    waterRequirement: "Medium", sunlightRequirement: "Varies by species", rootType: "Fibrous",
    growthStageNotes: "Flower bud formation benefits from stable moisture and balanced feeding.",
    indoorSuitability: "Species dependent", outdoorSuitability: "Generally good",
    overwateringSensitivity: "Medium", droughtSensitivity: "Medium",
    generalCareNotes: "Remove spent flowers and water below the foliage to reduce fungal risk."
  },
  tropicalFruit: {
    preferredMoistureRange: [52, 72], recommendedThreshold: 47, recommendedWaterDuration: 9,
    recommendedWaterIntervalHours: 20, preferredSoils: ["Loamy", "Organic Mix", "Tropical Plant Mix"],
    waterRequirement: "High", sunlightRequirement: "Full sun to bright filtered light", rootType: "Spreading fibrous",
    growthStageNotes: "Flowering and fruit fill require consistent moisture and warm root conditions.",
    indoorSuitability: "Limited for mature plants", outdoorSuitability: "Excellent in warm climates",
    overwateringSensitivity: "Medium", droughtSensitivity: "High",
    generalCareNotes: "Use rich but well-drained soil and avoid cold, stagnant root conditions."
  },
  citrusTree: {
    preferredMoistureRange: [38, 58], recommendedThreshold: 34, recommendedWaterDuration: 10,
    recommendedWaterIntervalHours: 36, preferredSoils: ["Citrus Mix", "Sandy Loam", "Loamy"],
    waterRequirement: "Medium", sunlightRequirement: "Full sun", rootType: "Wide fibrous",
    growthStageNotes: "Young trees need more frequent watering; established trees prefer deeper, less frequent cycles.",
    indoorSuitability: "Good for dwarf varieties", outdoorSuitability: "Excellent in suitable climates",
    overwateringSensitivity: "High", droughtSensitivity: "Medium",
    generalCareNotes: "Ensure excellent drainage and water deeply enough to wet the active root zone."
  },
  temperateTree: {
    preferredMoistureRange: [36, 56], recommendedThreshold: 32, recommendedWaterDuration: 12,
    recommendedWaterIntervalHours: 48, preferredSoils: ["Loamy", "Sandy Loam", "Garden Soil"],
    waterRequirement: "Medium", sunlightRequirement: "Full sun", rootType: "Deep and spreading",
    growthStageNotes: "Newly planted trees require frequent checks; mature trees need deep watering during dry periods.",
    indoorSuitability: "Poor", outdoorSuitability: "Excellent",
    overwateringSensitivity: "Medium", droughtSensitivity: "Medium",
    generalCareNotes: "Apply water slowly over a broad root area rather than directly against the trunk."
  },
  berryVine: {
    preferredMoistureRange: [46, 66], recommendedThreshold: 41, recommendedWaterDuration: 7,
    recommendedWaterIntervalHours: 22, preferredSoils: ["Loamy", "Berry Mix", "Raised Bed Mix"],
    waterRequirement: "Medium-high", sunlightRequirement: "Full sun", rootType: "Shallow spreading",
    growthStageNotes: "Fruit development needs consistent moisture; avoid wet fruit and dense, stagnant foliage.",
    indoorSuitability: "Limited", outdoorSuitability: "Excellent",
    overwateringSensitivity: "Medium", droughtSensitivity: "High",
    generalCareNotes: "Mulch lightly and maintain airflow around foliage and fruit clusters."
  },
  legume: {
    preferredMoistureRange: [40, 60], recommendedThreshold: 36, recommendedWaterDuration: 6,
    recommendedWaterIntervalHours: 24, preferredSoils: ["Loamy", "Sandy Loam", "Raised Bed Mix"],
    waterRequirement: "Medium", sunlightRequirement: "Full sun", rootType: "Fibrous with nodules",
    growthStageNotes: "Flowering and pod formation are the most moisture-sensitive stages.",
    indoorSuitability: "Possible for dwarf varieties", outdoorSuitability: "Excellent",
    overwateringSensitivity: "Medium", droughtSensitivity: "Medium-high",
    generalCareNotes: "Avoid heavy nitrogen feeding and keep soil aerated around root nodules."
  },
  cerealGrass: {
    preferredMoistureRange: [38, 58], recommendedThreshold: 34, recommendedWaterDuration: 7,
    recommendedWaterIntervalHours: 24, preferredSoils: ["Loamy", "Silty Loam", "Field Soil"],
    waterRequirement: "Medium", sunlightRequirement: "Full sun", rootType: "Dense fibrous",
    growthStageNotes: "Germination and heading stages require reliable moisture; mature plants tolerate moderate drying.",
    indoorSuitability: "Poor", outdoorSuitability: "Excellent",
    overwateringSensitivity: "Medium", droughtSensitivity: "Medium",
    generalCareNotes: "Favor uniform watering and avoid standing water in compacted field soil."
  },
  tropicalHouseplant: {
    preferredMoistureRange: [44, 64], recommendedThreshold: 39, recommendedWaterDuration: 5,
    recommendedWaterIntervalHours: 36, preferredSoils: ["Indoor Potting Mix", "Organic Potting Mix", "Aroid Mix"],
    waterRequirement: "Medium", sunlightRequirement: "Bright indirect light", rootType: "Fibrous or aerial",
    growthStageNotes: "Active growth needs more moisture; reduce watering during low-light or cool periods.",
    indoorSuitability: "Excellent", outdoorSuitability: "Seasonal in shade",
    overwateringSensitivity: "Medium-high", droughtSensitivity: "Medium",
    generalCareNotes: "Allow partial drying, maintain airflow, and empty standing water from saucers."
  },
  moistureHouseplant: {
    preferredMoistureRange: [55, 75], recommendedThreshold: 50, recommendedWaterDuration: 5,
    recommendedWaterIntervalHours: 24, preferredSoils: ["Indoor Potting Mix", "Peat Mix", "Organic Potting Mix"],
    waterRequirement: "High", sunlightRequirement: "Medium to bright indirect light", rootType: "Fine fibrous",
    growthStageNotes: "Fine roots decline rapidly after prolonged dryness; humidity helps but does not replace watering.",
    indoorSuitability: "Excellent", outdoorSuitability: "Good in protected shade",
    overwateringSensitivity: "Medium", droughtSensitivity: "High",
    generalCareNotes: "Keep evenly moist while preserving drainage and air exchange around the roots."
  },
  dryHouseplant: {
    preferredMoistureRange: [24, 44], recommendedThreshold: 22, recommendedWaterDuration: 4,
    recommendedWaterIntervalHours: 72, preferredSoils: ["Cactus Mix", "Perlite Mix", "Sandy Potting Mix"],
    waterRequirement: "Low", sunlightRequirement: "Bright indirect to direct light", rootType: "Thick storage roots",
    growthStageNotes: "Water less during cool or dormant periods and more during active warm growth.",
    indoorSuitability: "Excellent", outdoorSuitability: "Good in warm shade or sun",
    overwateringSensitivity: "Very high", droughtSensitivity: "Low",
    generalCareNotes: "Let the substrate dry substantially and never leave the pot standing in water."
  },
  succulent: {
    preferredMoistureRange: [18, 36], recommendedThreshold: 16, recommendedWaterDuration: 3,
    recommendedWaterIntervalHours: 120, preferredSoils: ["Succulent Mix", "Cactus Mix", "Pumice Mix"],
    waterRequirement: "Very low", sunlightRequirement: "Bright light to full sun", rootType: "Shallow storage roots",
    growthStageNotes: "Use soak-and-dry cycles and sharply reduce water during dormancy.",
    indoorSuitability: "Excellent with strong light", outdoorSuitability: "Excellent in dry climates",
    overwateringSensitivity: "Very high", droughtSensitivity: "Very low",
    generalCareNotes: "Use a mineral-rich, fast-draining substrate and avoid frequent small watering."
  },
  cactus: {
    preferredMoistureRange: [12, 28], recommendedThreshold: 11, recommendedWaterDuration: 3,
    recommendedWaterIntervalHours: 168, preferredSoils: ["Cactus Mix", "Pumice Mix", "Gravel Mix"],
    waterRequirement: "Very low", sunlightRequirement: "Bright light to full sun", rootType: "Shallow spreading",
    growthStageNotes: "Water only during active growth and keep nearly dry during cool dormancy.",
    indoorSuitability: "Excellent with strong light", outdoorSuitability: "Excellent in arid climates",
    overwateringSensitivity: "Extreme", droughtSensitivity: "Very low",
    generalCareNotes: "Prioritize drainage, ventilation, and complete drying between watering events."
  },
  orchid: {
    preferredMoistureRange: [34, 54], recommendedThreshold: 30, recommendedWaterDuration: 4,
    recommendedWaterIntervalHours: 72, preferredSoils: ["Orchid Bark Mix", "Coco Husk Mix", "Perlite Mix"],
    waterRequirement: "Low-medium", sunlightRequirement: "Bright indirect light", rootType: "Aerial velamen roots",
    growthStageNotes: "Active roots should turn green after watering and silver as they dry; avoid a wet crown.",
    indoorSuitability: "Excellent", outdoorSuitability: "Good in warm protected shade",
    overwateringSensitivity: "Very high", droughtSensitivity: "Medium",
    generalCareNotes: "Use an airy bark-based medium and water thoroughly only after roots approach dryness."
  },
  aquatic: {
    preferredMoistureRange: [78, 95], recommendedThreshold: 72, recommendedWaterDuration: 8,
    recommendedWaterIntervalHours: 10, preferredSoils: ["Aquatic Plant Soil", "Heavy Loam", "Clay Loam"],
    waterRequirement: "Very high", sunlightRequirement: "Full sun to bright light", rootType: "Rhizomatous or fibrous",
    growthStageNotes: "Do not permit the root zone to dry; water level stability is more important than drainage.",
    indoorSuitability: "Possible in water containers", outdoorSuitability: "Excellent in ponds and wet zones",
    overwateringSensitivity: "Very low", droughtSensitivity: "Extreme",
    generalCareNotes: "Maintain continuous moisture and monitor water quality, temperature, and algae."
  }
});

const PLANT_SEEDS = [
  ["Tomato", "fruitingVegetable"], ["Cherry Tomato", "fruitingVegetable"], ["Potato", "rootVegetable"],
  ["Sweet Potato", "rootVegetable"], ["Onion", "rootVegetable"], ["Garlic", "rootVegetable"],
  ["Pepper", "fruitingVegetable"], ["Bell Pepper", "fruitingVegetable"], ["Chili", "fruitingVegetable"],
  ["Jalapeño", "fruitingVegetable"], ["Eggplant", "fruitingVegetable"], ["Okra", "fruitingVegetable"],
  ["Cucumber", "fruitingVegetable"], ["Zucchini", "fruitingVegetable"], ["Pumpkin", "fruitingVegetable"],
  ["Watermelon", "fruitingVegetable"], ["Melon", "fruitingVegetable"], ["Squash", "fruitingVegetable"],
  ["Lettuce", "leafyVegetable"], ["Romaine Lettuce", "leafyVegetable"], ["Spinach", "leafyVegetable"],
  ["Kale", "leafyVegetable"], ["Arugula", "leafyVegetable"], ["Swiss Chard", "leafyVegetable"],
  ["Cabbage", "leafyVegetable"], ["Broccoli", "leafyVegetable"], ["Cauliflower", "leafyVegetable"],
  ["Celery", "leafyVegetable"], ["Bok Choy", "leafyVegetable"], ["Mustard Greens", "leafyVegetable"],
  ["Carrot", "rootVegetable"], ["Beetroot", "rootVegetable"], ["Radish", "rootVegetable"],
  ["Turnip", "rootVegetable"], ["Parsnip", "rootVegetable"], ["Ginger", "rootVegetable"],
  ["Turmeric", "rootVegetable"], ["Mint", "herbMoist"], ["Basil", "herbMoist"],
  ["Parsley", "herbMoist"], ["Coriander", "herbMoist"], ["Dill", "herbMoist"],
  ["Chives", "herbMoist"], ["Lemongrass", "herbMoist"], ["Oregano", "herbDry"],
  ["Rosemary", "herbDry"], ["Thyme", "herbDry"], ["Sage", "herbDry"],
  ["Marjoram", "herbDry"], ["Tarragon", "herbDry"], ["Rose", "flowering"],
  ["Lavender", "herbDry"], ["Sunflower", "flowering"], ["Marigold", "flowering"],
  ["Petunia", "flowering"], ["Geranium", "flowering"], ["Hibiscus", "flowering"],
  ["Jasmine", "flowering"], ["Gardenia", "flowering"], ["Chrysanthemum", "flowering"],
  ["Dahlia", "flowering"], ["Tulip", "flowering"], ["Daffodil", "flowering"],
  ["Lily", "flowering"], ["Lemon", "citrusTree"], ["Orange", "citrusTree"],
  ["Mandarin", "citrusTree"], ["Lime", "citrusTree"], ["Grapefruit", "citrusTree"],
  ["Olive", "temperateTree"], ["Apple", "temperateTree"], ["Pear", "temperateTree"],
  ["Peach", "temperateTree"], ["Plum", "temperateTree"], ["Cherry Tree", "temperateTree"],
  ["Pomegranate", "temperateTree"], ["Fig", "temperateTree"], ["Apricot", "temperateTree"],
  ["Banana", "tropicalFruit"], ["Mango", "tropicalFruit"], ["Papaya", "tropicalFruit"],
  ["Avocado", "tropicalFruit"], ["Guava", "tropicalFruit"], ["Pineapple", "tropicalFruit"],
  ["Passion Fruit", "berryVine"], ["Grapes", "berryVine"], ["Strawberry", "berryVine"],
  ["Blueberry", "berryVine"], ["Raspberry", "berryVine"], ["Blackberry", "berryVine"],
  ["Beans", "legume"], ["Green Beans", "legume"], ["Peas", "legume"],
  ["Chickpea", "legume"], ["Lentil", "legume"], ["Soybean", "legume"],
  ["Peanut", "legume"], ["Corn", "cerealGrass"], ["Rice", "aquatic"],
  ["Wheat", "cerealGrass"], ["Barley", "cerealGrass"], ["Oats", "cerealGrass"],
  ["Rye", "cerealGrass"], ["Sorghum", "cerealGrass"], ["Millet", "cerealGrass"],
  ["Snake Plant", "dryHouseplant"], ["Peace Lily", "moistureHouseplant"], ["Aloe Vera", "succulent"],
  ["Monstera", "tropicalHouseplant"], ["Money Tree", "tropicalHouseplant"], ["Ficus", "tropicalHouseplant"],
  ["Rubber Plant", "tropicalHouseplant"], ["Boston Fern", "moistureHouseplant"], ["Maidenhair Fern", "moistureHouseplant"],
  ["Bird's Nest Fern", "moistureHouseplant"], ["Cactus", "cactus"], ["Golden Barrel Cactus", "cactus"],
  ["Christmas Cactus", "succulent"], ["Succulents", "succulent"], ["Jade Plant", "succulent"],
  ["Echeveria", "succulent"], ["Haworthia", "succulent"], ["Kalanchoe", "succulent"],
  ["Bamboo", "moistureHouseplant"], ["Lucky Bamboo", "moistureHouseplant"], ["Orchid", "orchid"],
  ["Phalaenopsis Orchid", "orchid"], ["Dendrobium Orchid", "orchid"], ["Pothos", "tropicalHouseplant"],
  ["Philodendron", "tropicalHouseplant"], ["Calathea", "moistureHouseplant"], ["Prayer Plant", "moistureHouseplant"],
  ["ZZ Plant", "dryHouseplant"], ["Spider Plant", "tropicalHouseplant"], ["Chinese Evergreen", "tropicalHouseplant"],
  ["Dracaena", "tropicalHouseplant"], ["Croton", "tropicalHouseplant"], ["Dieffenbachia", "tropicalHouseplant"],
  ["Anthurium", "tropicalHouseplant"], ["Alocasia", "moistureHouseplant"], ["Areca Palm", "tropicalHouseplant"],
  ["Parlor Palm", "tropicalHouseplant"], ["Kentia Palm", "tropicalHouseplant"], ["Yucca", "dryHouseplant"],
  ["Bougainvillea", "flowering"], ["Hydrangea", "moistureHouseplant"], ["Azalea", "flowering"],
  ["Begonia", "flowering"], ["African Violet", "flowering"], ["Cyclamen", "flowering"],
  ["Lotus", "aquatic"], ["Water Lily", "aquatic"], ["Papyrus", "aquatic"]
];

const PLANT_OVERRIDES = Object.freeze({
  Tomato: { recommendedThreshold: 45, recommendedWaterDuration: 7, droughtSensitivity: "Very high" },
  "Cherry Tomato": { recommendedThreshold: 44 },
  Cucumber: { preferredMoistureRange: [55, 72], recommendedThreshold: 50, droughtSensitivity: "Very high" },
  Lettuce: { preferredMoistureRange: [58, 76], recommendedThreshold: 52 },
  Mint: { preferredMoistureRange: [55, 75], recommendedThreshold: 50 },
  Lavender: { preferredMoistureRange: [22, 42], recommendedThreshold: 20, overwateringSensitivity: "Very high" },
  Strawberry: { preferredMoistureRange: [52, 70], recommendedThreshold: 47 },
  Blueberry: { preferredSoils: ["Acidic Peat Mix", "Berry Mix", "Organic Mix"], generalCareNotes: "Use acidic, organic-rich, well-drained soil and avoid alkaline irrigation water." },
  Banana: { preferredMoistureRange: [58, 78], recommendedThreshold: 54, recommendedWaterDuration: 11 },
  Aloe_Vera: {},
  "Peace Lily": { preferredMoistureRange: [58, 75], recommendedThreshold: 52 },
  "Snake Plant": { preferredMoistureRange: [20, 38], recommendedThreshold: 18, recommendedWaterIntervalHours: 120 },
  Monstera: { preferredMoistureRange: [42, 62], recommendedThreshold: 38 },
  "Lucky Bamboo": { preferredMoistureRange: [70, 90], recommendedThreshold: 68 },
  Orchid: { recommendedThreshold: 28, recommendedWaterIntervalHours: 84 }
});

function slugify(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function buildPlantRecord([name, profileKey]) {
  const base = PROFILE_DEFINITIONS[profileKey];
  if (!base) throw new Error(`Unknown plant profile: ${profileKey}`);
  const override = PLANT_OVERRIDES[name] || {};
  return Object.freeze({
    id: slugify(name), name, profileKey,
    ...base,
    ...override,
    preferredMoistureRange: Object.freeze([...(override.preferredMoistureRange || base.preferredMoistureRange)]),
    preferredSoils: Object.freeze([...(override.preferredSoils || base.preferredSoils)])
  });
}

export const PLANT_DATABASE = Object.freeze(PLANT_SEEDS.map(buildPlantRecord));
export const PLANT_BY_ID = Object.freeze(Object.fromEntries(PLANT_DATABASE.map((plant) => [plant.id, plant])));
export const PLANT_BY_NAME = Object.freeze(Object.fromEntries(PLANT_DATABASE.map((plant) => [plant.name.toLowerCase(), plant])));
export const PLANT_COUNT = PLANT_DATABASE.length;

if (PLANT_COUNT < 100) throw new Error("Plant database must contain at least 100 plants.");
