/* Plant Guardian AI Lab — production runtime bundle
 * Generated from the modular source files.
 * Keeps the original dashboard, MQTT topics, payloads and controls untouched.
 */
(function(){
  "use strict";

  const UtilsModule = (() => {
const CONSTANTS = Object.freeze({
  MIN_THRESHOLD: 10,
  MAX_THRESHOLD: 80,
  MIN_DURATION_SECONDS: 1,
  MAX_DURATION_SECONDS: 20,
  MIN_INTERVAL_HOURS: 6,
  MAX_INTERVAL_HOURS: 336,
  PUMP_FLOW_ML_PER_SECOND: 18,
  HISTORY_LIMIT: 2500,
  STORAGE_VERSION: 1,
  MIN_PREDICTION_SAMPLES: 8,
  BASELINE_CYCLES_PER_DAY: 4,
  BASELINE_DURATION_SECONDS: 7
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value)));
}

function round(value, digits = 0) {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

function mean(values) {
  const valid = values.filter(Number.isFinite);
  return valid.length ? valid.reduce((sum, value) => sum + value, 0) / valid.length : 0;
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function standardDeviation(values) {
  const valid = values.filter(Number.isFinite);
  if (valid.length < 2) return 0;
  const avg = mean(valid);
  return Math.sqrt(mean(valid.map((value) => (value - avg) ** 2)));
}

function percentile(values, percentileValue) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const index = clamp(percentileValue, 0, 1) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

function formatHours(hours) {
  if (!Number.isFinite(hours)) return "Not expected";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 24) return `${round(hours, 1)} hr`;
  return `${round(hours / 24, 1)} days`;
}

function formatInterval(hours) {
  if (hours <= 12) return `Every ${Math.round(hours)} hours`;
  if (hours < 36) return `About once a day`;
  if (hours < 60) return `Every ${round(hours / 24, 1)} days`;
  return `Every ${round(hours / 24, 1)} days`;
}

function formatDateTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "--";
  return new Intl.DateTimeFormat(undefined, {
    month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit"
  }).format(date);
}

function formatTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "--";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(date);
}

function startOfDay(timestamp = Date.now()) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function startOfWeek(timestamp = Date.now()) {
  const date = new Date(timestamp);
  const day = date.getDay();
  const delta = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - delta);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function createSeededRandom(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function hashString(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function linearRegression(points) {
  const valid = points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
  if (valid.length < 2) return { slope: 0, intercept: valid[0]?.y || 0, r2: 0 };
  const xMean = mean(valid.map((point) => point.x));
  const yMean = mean(valid.map((point) => point.y));
  const numerator = valid.reduce((sum, point) => sum + (point.x - xMean) * (point.y - yMean), 0);
  const denominator = valid.reduce((sum, point) => sum + (point.x - xMean) ** 2, 0);
  const slope = denominator ? numerator / denominator : 0;
  const intercept = yMean - slope * xMean;
  const total = valid.reduce((sum, point) => sum + (point.y - yMean) ** 2, 0);
  const residual = valid.reduce((sum, point) => {
    const predicted = intercept + slope * point.x;
    return sum + (point.y - predicted) ** 2;
  }, 0);
  const r2 = total ? clamp(1 - residual / total, 0, 1) : 0;
  return { slope, intercept, r2 };
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function safeJsonParse(value, fallback = null) {
  try { return JSON.parse(value); } catch { return fallback; }
}
    return Object.freeze({CONSTANTS, clamp, round, mean, median, standardDeviation, percentile, formatHours, formatInterval, formatDateTime, formatTime, startOfDay, startOfWeek, createSeededRandom, hashString, escapeHtml, linearRegression, unique, safeJsonParse});
  })();
  const { CONSTANTS, clamp, round, mean, median, standardDeviation, percentile, formatHours, formatInterval, formatDateTime, formatTime, startOfDay, startOfWeek, createSeededRandom, hashString, escapeHtml, linearRegression, unique, safeJsonParse } = UtilsModule;

  const StorageModule = (() => {
const KEYS = Object.freeze({
  HISTORY: "plantGuardian.aiLab.history.v1",
  PUMP_SESSIONS: "plantGuardian.aiLab.pumpSessions.v1",
  APPLY_SETTINGS: "plantGuardian.aiLab.appliedSettings.v1",
  FORM: "plantGuardian.aiLab.form.v1"
});

function getStorage() {
  try {
    const storage = window.localStorage;
    const probeKey = "plantGuardian.aiLab.storageProbe";
    storage.setItem(probeKey, "1");
    storage.removeItem(probeKey);
    return storage;
  } catch (error) {
    return null;
  }
}

const persistentStorage = getStorage();
const memoryStorage = new Map();

function read(key, fallback) {
  try {
    const raw = persistentStorage ? persistentStorage.getItem(key) : memoryStorage.get(key);
    const parsed = safeJsonParse(raw ?? null, fallback);
    return parsed ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function write(key, value) {
  try {
    const serialized = JSON.stringify(value);
    if (persistentStorage) persistentStorage.setItem(key, serialized);
    else memoryStorage.set(key, serialized);
  } catch (error) {
    console.warn("AI Lab storage unavailable", error);
  }
}

const Storage = Object.freeze({
  getHistory() {
    const history = read(KEYS.HISTORY, []);
    return Array.isArray(history) ? history : [];
  },
  saveHistory(history) {
    write(KEYS.HISTORY, history.slice(-CONSTANTS.HISTORY_LIMIT));
  },
  getPumpSessions() {
    const sessions = read(KEYS.PUMP_SESSIONS, []);
    return Array.isArray(sessions) ? sessions : [];
  },
  savePumpSessions(sessions) {
    write(KEYS.PUMP_SESSIONS, sessions.slice(-500));
  },
  getAppliedSettings() { return read(KEYS.APPLY_SETTINGS, null); },
  saveAppliedSettings(settings) { write(KEYS.APPLY_SETTINGS, settings); },
  getFormState() { return read(KEYS.FORM, null); },
  saveFormState(state) { write(KEYS.FORM, state); }
});
    return Object.freeze({Storage});
  })();
  const { Storage } = StorageModule;

  const PlantsModule = (() => {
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

const PLANT_DATABASE = Object.freeze(PLANT_SEEDS.map(buildPlantRecord));
const PLANT_BY_ID = Object.freeze(Object.fromEntries(PLANT_DATABASE.map((plant) => [plant.id, plant])));
const PLANT_BY_NAME = Object.freeze(Object.fromEntries(PLANT_DATABASE.map((plant) => [plant.name.toLowerCase(), plant])));
const PLANT_COUNT = PLANT_DATABASE.length;

if (PLANT_COUNT < 100) throw new Error("Plant database must contain at least 100 plants.");
    return Object.freeze({PLANT_DATABASE, PLANT_BY_ID, PLANT_BY_NAME, PLANT_COUNT});
  })();
  const { PLANT_DATABASE, PLANT_BY_ID, PLANT_BY_NAME, PLANT_COUNT } = PlantsModule;

  const SoilsModule = (() => {
const SOILS = [
  ["Loamy", 4, 3, 4, 1.00, "Medium", "Balanced mineral soil with reliable moisture storage and drainage."],
  ["Clay", 5, 1, 1, 1.22, "Very slow", "Dense soil that retains water strongly and needs careful irrigation."],
  ["Sandy", 1, 5, 5, 0.76, "Very fast", "Coarse soil with rapid drainage and low nutrient retention."],
  ["Silty", 4, 2, 2, 1.12, "Slow", "Fine-textured soil with good fertility but compaction risk."],
  ["Peat", 5, 2, 3, 1.18, "Slow", "Organic medium with high water retention and acidic tendency."],
  ["Chalk", 2, 4, 3, 0.86, "Fast", "Alkaline, free-draining soil that may limit micronutrient availability."],
  ["Organic Mix", 4, 3, 4, 1.08, "Medium-slow", "Rich organic substrate with good moisture buffering."],
  ["Garden Soil", 4, 2, 2, 1.07, "Medium-slow", "General outdoor soil whose drainage depends on local composition."],
  ["Potting Mix", 3, 4, 4, 0.96, "Medium-fast", "Container substrate designed for balanced drainage and aeration."],
  ["Organic Potting Mix", 4, 3, 4, 1.05, "Medium", "Potting substrate with composted organic matter and moderate retention."],
  ["Indoor Potting Mix", 3, 4, 4, 0.94, "Medium-fast", "Light indoor mix that balances roots, moisture, and airflow."],
  ["Compost Mix", 5, 2, 3, 1.16, "Slow", "Nutrient-rich mix with strong water retention; best blended with aeration material."],
  ["Coco Peat", 5, 3, 4, 1.14, "Slow", "Renewable fiber medium that stores moisture while remaining relatively airy."],
  ["Coco Husk Mix", 3, 5, 5, 0.87, "Fast", "Chunky coconut substrate with excellent airflow and rapid drainage."],
  ["Perlite Mix", 2, 5, 5, 0.82, "Very fast", "Highly aerated mix that reduces water retention and compaction."],
  ["Vermiculite Mix", 5, 2, 3, 1.20, "Slow", "Mineral amendment that strongly stores moisture and nutrients."],
  ["Raised Bed Mix", 4, 4, 4, 1.00, "Medium", "Balanced outdoor blend for vegetables and herbs in raised beds."],
  ["Sandy Loam", 3, 4, 4, 0.91, "Fast", "Loose mineral soil with good drainage and moderate storage."],
  ["Silty Loam", 4, 3, 3, 1.08, "Medium-slow", "Fertile fine soil with better structure than pure silt."],
  ["Clay Loam", 5, 2, 2, 1.16, "Slow", "Moisture-retentive soil that benefits from slow, infrequent watering."],
  ["Field Soil", 3, 3, 3, 1.00, "Medium", "General agricultural soil with moderate retention and drainage."],
  ["Cactus Mix", 1, 5, 5, 0.72, "Very fast", "Mineral-rich, sharply draining substrate for drought-adapted plants."],
  ["Succulent Mix", 2, 5, 5, 0.76, "Very fast", "Fast-draining blend designed for fleshy storage roots and leaves."],
  ["Pumice Mix", 1, 5, 5, 0.68, "Very fast", "Porous mineral substrate with high aeration and minimal water storage."],
  ["Gravel Mix", 1, 5, 5, 0.65, "Very fast", "Coarse mineral mix with extremely rapid drainage."],
  ["Aroid Mix", 3, 5, 5, 0.90, "Fast", "Chunky bark, fiber, and mineral blend for tropical aroids."],
  ["Orchid Bark Mix", 1, 5, 5, 0.70, "Very fast", "Coarse bark medium that supports aerial roots and rapid drying."],
  ["Flowering Plant Mix", 4, 3, 4, 1.04, "Medium", "Organic container mix tailored for flowering ornamentals."],
  ["Herb Mix", 3, 4, 4, 0.90, "Fast", "Lean, well-drained mix suited to culinary Mediterranean herbs."],
  ["Berry Mix", 4, 4, 4, 1.03, "Medium", "Organic, moisture-buffering soil designed for shallow fruiting roots."],
  ["Acidic Peat Mix", 5, 3, 3, 1.15, "Slow", "Acidic organic substrate for blueberries, azaleas, and acid-loving plants."],
  ["Citrus Mix", 3, 5, 4, 0.88, "Fast", "Free-draining mix that protects citrus roots from prolonged saturation."],
  ["Tropical Plant Mix", 4, 4, 4, 1.02, "Medium", "Organic and airy substrate for warm-climate foliage and fruit plants."],
  ["Sandy Potting Mix", 2, 5, 4, 0.80, "Very fast", "Container blend with extra sand for drought-tolerant plants."],
  ["Aquatic Plant Soil", 5, 1, 1, 1.35, "Extremely slow", "Heavy submerged substrate intended to remain continuously saturated."]
];

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

const SOIL_DATABASE = Object.freeze(SOILS.map(([name, waterRetention, drainageSpeed, aeration, moistureFactor, dryingSpeed, description]) => Object.freeze({
  id: slugify(name), name, waterRetention, drainageSpeed, aeration, moistureFactor, dryingSpeed, description
})));

const SOIL_BY_ID = Object.freeze(Object.fromEntries(SOIL_DATABASE.map((soil) => [soil.id, soil])));
const SOIL_BY_NAME = Object.freeze(Object.fromEntries(SOIL_DATABASE.map((soil) => [soil.name.toLowerCase(), soil])));
const SOIL_COUNT = SOIL_DATABASE.length;

if (SOIL_COUNT < 25) throw new Error("Soil database must contain at least 25 soil types.");
    return Object.freeze({SOIL_DATABASE, SOIL_BY_ID, SOIL_BY_NAME, SOIL_COUNT});
  })();
  const { SOIL_DATABASE, SOIL_BY_ID, SOIL_BY_NAME, SOIL_COUNT } = SoilsModule;

  const RuleEngineModule = (() => {
const POT_RULES = Object.freeze({
  small: { threshold: 3, durationMultiplier: 0.82, intervalMultiplier: 0.72, note: "Small pots dry quickly, so watering should be checked more often with shorter pump runs." },
  medium: { threshold: 0, durationMultiplier: 1, intervalMultiplier: 1, note: "A medium pot uses the plant profile without a major size correction." },
  large: { threshold: -1, durationMultiplier: 1.28, intervalMultiplier: 1.18, note: "Large pots store more water but require a longer run to wet the full root zone." },
  extraLarge: { threshold: -2, durationMultiplier: 1.42, intervalMultiplier: 1.35, note: "Extra-large containers retain moisture longer and need slower, deeper watering." }
});

const AGE_RULES = Object.freeze({
  seedling: { threshold: 5, durationMultiplier: 0.62, intervalMultiplier: 0.68, retryDelta: -1, note: "Seedlings have shallow roots and need gentle, frequent moisture without saturation." },
  young: { threshold: 2, durationMultiplier: 0.82, intervalMultiplier: 0.82, retryDelta: 0, note: "Young plants need consistent moisture while roots are still developing." },
  mature: { threshold: 0, durationMultiplier: 1, intervalMultiplier: 1, retryDelta: 0, note: "The mature-stage recommendation follows the normal plant profile." },
  established: { threshold: -2, durationMultiplier: 1.15, intervalMultiplier: 1.18, retryDelta: 0, note: "Established roots tolerate slightly longer intervals and benefit from deeper watering." }
});

function sensitivityScore(value) {
  const normalized = String(value).toLowerCase();
  if (normalized.includes("extreme")) return 4;
  if (normalized.includes("very high")) return 3;
  if (normalized.includes("high")) return 2;
  if (normalized.includes("medium")) return 1;
  return 0;
}

class RuleEngine {
  evaluate(input) {
    const { plant, soil, environment, potSize, plantAge, currentMoisture } = input;
    if (!plant || !soil) throw new Error("Plant and soil are required for recommendation analysis.");

    const reasoning = [];
    const tips = [plant.generalCareNotes, plant.growthStageNotes];
    let threshold = plant.recommendedThreshold;
    let duration = plant.recommendedWaterDuration;
    let intervalHours = plant.recommendedWaterIntervalHours;
    let retryCount = 1;
    let demandMultiplier = 1;

    const soilDelta = round((1 - soil.moistureFactor) * 11, 1);
    threshold += soilDelta;
    intervalHours *= soil.moistureFactor;
    duration *= clamp(1.18 - (soil.waterRetention - 3) * 0.08, 0.72, 1.28);
    reasoning.push(`${soil.name} has ${soil.dryingSpeed.toLowerCase()} drying behavior, so the schedule was corrected using its retention and drainage profile.`);

    if (soil.drainageSpeed >= 5) {
      threshold += 2;
      intervalHours *= 0.82;
      duration *= 0.9;
      reasoning.push("Very fast drainage increases watering frequency while keeping each pump run controlled.");
    }
    if (soil.waterRetention >= 5) {
      threshold -= 3;
      intervalHours *= 1.18;
      duration *= 0.86;
      retryCount = 0;
      reasoning.push("High water retention raises overwatering risk, so the threshold and retry count were reduced.");
    }

    if (environment === "indoor") {
      demandMultiplier *= 0.9;
      threshold -= 2;
      intervalHours *= 1.2;
      duration *= 0.9;
      reasoning.push("Indoor conditions usually reduce wind and evaporation, lowering water demand.");
    } else {
      demandMultiplier *= 1.1;
      threshold += 2;
      intervalHours *= 0.84;
      duration *= 1.08;
      reasoning.push("Outdoor exposure increases evaporation and usually requires earlier intervention.");
    }

    const potRule = POT_RULES[potSize] || POT_RULES.medium;
    threshold += potRule.threshold;
    duration *= potRule.durationMultiplier;
    intervalHours *= potRule.intervalMultiplier;
    reasoning.push(potRule.note);

    const ageRule = AGE_RULES[plantAge] || AGE_RULES.mature;
    threshold += ageRule.threshold;
    duration *= ageRule.durationMultiplier;
    intervalHours *= ageRule.intervalMultiplier;
    retryCount += ageRule.retryDelta;
    reasoning.push(ageRule.note);

    const overwaterRisk = sensitivityScore(plant.overwateringSensitivity);
    const droughtRisk = sensitivityScore(plant.droughtSensitivity);

    if (overwaterRisk >= 3) {
      threshold -= 3;
      duration *= 0.82;
      intervalHours *= 1.18;
      retryCount = 0;
      reasoning.push(`${plant.name} is highly sensitive to overwatering, so the system avoids retries and prolonged pump runtime.`);
      tips.push("Confirm that the pot has unrestricted drainage before using automatic irrigation.");
    } else if (overwaterRisk === 2) {
      duration *= 0.92;
      retryCount = Math.min(retryCount, 1);
    }

    if (droughtRisk >= 3) {
      threshold += 4;
      intervalHours *= 0.8;
      reasoning.push(`${plant.name} has high drought sensitivity, so the recommendation reacts before severe drying.`);
    } else if (droughtRisk === 0) {
      threshold -= 2;
      intervalHours *= 1.18;
    }

    if (plant.profileKey === "fruitingVegetable" && soil.name === "Sandy") {
      threshold += 3;
      intervalHours *= 0.8;
      duration *= 0.9;
      reasoning.push("Fruiting vegetables in sandy soil need more frequent checks because the root zone loses water quickly.");
    }
    if (plant.profileKey === "cactus" || plant.profileKey === "succulent") {
      threshold = Math.min(threshold, plant.recommendedThreshold + 1);
      intervalHours = Math.max(intervalHours, plant.recommendedWaterIntervalHours);
      retryCount = 0;
      reasoning.push("The drought-adapted profile enforces a complete drying cycle and disables automatic retries.");
    }
    if (plant.profileKey === "aquatic") {
      threshold = Math.max(threshold, 68);
      intervalHours = Math.min(intervalHours, 12);
      reasoning.push("Aquatic and wetland roots must remain continuously moist, so the minimum threshold is kept high.");
    }

    const moisture = clamp(currentMoisture, 0, 100);
    let urgency = "Normal";
    if (moisture <= threshold - 10) {
      urgency = "Critical";
      duration *= 1.12;
      retryCount = Math.max(retryCount, 1);
      reasoning.push("Current moisture is far below the calculated threshold, indicating an urgent but still safety-limited watering need.");
    } else if (moisture <= threshold) {
      urgency = "Water soon";
      reasoning.push("Current moisture is at or below the recommended trigger point.");
    } else if (moisture >= plant.preferredMoistureRange[1] + 8) {
      urgency = "Hold watering";
      retryCount = 0;
      reasoning.push("Current moisture is above the preferred range, so watering should be delayed.");
    }

    threshold = Math.round(clamp(threshold, Math.max(CONSTANTS.MIN_THRESHOLD, plant.recommendedThreshold - 10), Math.min(CONSTANTS.MAX_THRESHOLD, plant.recommendedThreshold + 10)));
    duration = Math.round(clamp(duration * demandMultiplier, CONSTANTS.MIN_DURATION_SECONDS, CONSTANTS.MAX_DURATION_SECONDS));
    intervalHours = Math.round(clamp(intervalHours / demandMultiplier, CONSTANTS.MIN_INTERVAL_HOURS, CONSTANTS.MAX_INTERVAL_HOURS));
    retryCount = Math.round(clamp(retryCount, 0, 2));

    const rangeAdjustment = threshold - plant.recommendedThreshold;
    const preferredMoistureRange = [
      Math.round(clamp(plant.preferredMoistureRange[0] + rangeAdjustment * 0.45, 8, 88)),
      Math.round(clamp(plant.preferredMoistureRange[1] + rangeAdjustment * 0.35, 15, 95))
    ];

    if (preferredMoistureRange[1] <= preferredMoistureRange[0]) preferredMoistureRange[1] = preferredMoistureRange[0] + 10;

    return Object.freeze({
      threshold,
      durationSeconds: duration,
      retryCount,
      intervalHours,
      preferredMoistureRange,
      urgency,
      reasoning: unique(reasoning),
      tips: unique([
        ...tips,
        `Preferred soil options: ${plant.preferredSoils.join(", ")}.`,
        `Light requirement: ${plant.sunlightRequirement}.`,
        `Root profile: ${plant.rootType}.`
      ])
    });
  }
}
    return Object.freeze({RuleEngine});
  })();
  const { RuleEngine } = RuleEngineModule;

  const RecommendationModule = (() => {
class RecommendationEngine {
  constructor(ruleEngine = new RuleEngine()) {
    this.ruleEngine = ruleEngine;
  }

  generate(input) {
    const result = this.ruleEngine.evaluate(input);
    const { plant, soil, environment, potSize, plantAge } = input;
    const summary = `${plant.name} in ${soil.name.toLowerCase()} soil is best managed around a ${result.threshold}% trigger with a ${result.durationSeconds}-second pump run. ${formatInterval(result.intervalHours)} is the estimated review interval under the selected ${environment} conditions.`;
    return Object.freeze({
      ...result,
      summary,
      context: Object.freeze({
        plant: plant.name,
        soil: soil.name,
        environment,
        potSize,
        plantAge
      })
    });
  }
}
    return Object.freeze({RecommendationEngine});
  })();
  const { RecommendationEngine } = RecommendationModule;

  const PredictionModule = (() => {
function normalizeSample(sample) {
  const timestamp = Number(sample.timestamp ?? sample.ts ?? Date.now());
  const moisture = Number(sample.moisture ?? sample.moisturePct);
  if (!Number.isFinite(timestamp) || !Number.isFinite(moisture)) return null;
  return {
    timestamp,
    moisture: clamp(moisture, 0, 100),
    pump: String(sample.pump || "off").toLowerCase(),
    mode: String(sample.mode || "auto").toLowerCase()
  };
}

class PredictionEngine {
  prepareHistory(history, currentMoisture = 43, threshold = 35) {
    const normalized = history.map(normalizeSample).filter(Boolean).sort((a, b) => a.timestamp - b.timestamp);
    if (normalized.length >= CONSTANTS.MIN_PREDICTION_SAMPLES) return { samples: normalized, baseline: false };
    return { samples: this.generateForecastBaseline(currentMoisture, threshold), baseline: true };
  }

  generateForecastBaseline(currentMoisture, threshold) {
    const now = Date.now();
    const seed = hashString(`${new Date().toISOString().slice(0, 10)}-${Math.round(currentMoisture)}-${threshold}`);
    const random = createSeededRandom(seed);
    const samples = [];
    let moisture = clamp(currentMoisture + 9, threshold + 4, 78);
    let pump = "off";
    for (let index = 47; index >= 0; index -= 1) {
      const timestamp = now - index * 30 * 60 * 1000;
      const hour = new Date(timestamp).getHours();
      const evaporation = hour >= 10 && hour <= 17 ? 0.78 : 0.38;
      moisture -= evaporation + (random() - 0.5) * 0.18;
      pump = "off";
      if (moisture <= threshold + 0.8) {
        pump = "on";
        moisture += 12.5 + random() * 2.5;
      }
      samples.push({ timestamp, moisture: round(clamp(moisture, 8, 92), 1), pump, mode: "auto" });
    }
    const difference = samples.at(-1).moisture - currentMoisture;
    samples.forEach((sample, index) => {
      const correction = difference * (index / Math.max(1, samples.length - 1));
      sample.moisture = round(clamp(sample.moisture - correction, 5, 95), 1);
    });
    return samples;
  }

  calculate(history, threshold, currentMoisture = null) {
    const valid = history.map(normalizeSample).filter(Boolean).sort((a, b) => a.timestamp - b.timestamp);
    if (!valid.length) throw new Error("Prediction requires moisture history.");
    const recent = valid.slice(-36);
    const latest = currentMoisture == null ? recent.at(-1).moisture : clamp(currentMoisture, 0, 100);
    const firstTimestamp = recent[0].timestamp;
    const nonPumpPoints = recent
      .filter((sample) => sample.pump !== "on")
      .map((sample) => ({ x: (sample.timestamp - firstTimestamp) / 3_600_000, y: sample.moisture }));
    const regression = linearRegression(nonPumpPoints.length >= 5 ? nonPumpPoints : recent.map((sample) => ({
      x: (sample.timestamp - firstTimestamp) / 3_600_000,
      y: sample.moisture
    })));

    const negativeChanges = [];
    for (let index = 1; index < recent.length; index += 1) {
      const previous = recent[index - 1];
      const current = recent[index];
      const hours = (current.timestamp - previous.timestamp) / 3_600_000;
      const change = current.moisture - previous.moisture;
      if (hours > 0 && change < 0 && previous.pump !== "on" && current.pump !== "on") negativeChanges.push(-change / hours);
    }

    const segmentDropRate = mean(negativeChanges);
    const regressionDropRate = Math.max(0, -regression.slope);
    const dropRate = round(clamp(segmentDropRate * 0.65 + regressionDropRate * 0.35, 0, 12), 2);
    const hoursUntilThreshold = dropRate > 0 && latest > threshold ? (latest - threshold) / dropRate : latest <= threshold ? 0 : Infinity;
    const expectedTimestamp = Number.isFinite(hoursUntilThreshold) ? Date.now() + hoursUntilThreshold * 3_600_000 : null;
    const variability = standardDeviation(recent.map((sample) => sample.moisture));
    const sampleScore = clamp(recent.length / 30, 0, 1);
    const fitScore = clamp(regression.r2, 0, 1);
    const stabilityScore = clamp(1 - variability / 18, 0, 1);
    const confidence = Math.round(clamp((sampleScore * 0.38 + fitScore * 0.38 + stabilityScore * 0.24) * 100, 42, 98));

    let trend = "Stable";
    if (dropRate >= 3) trend = "Rapid drying";
    else if (dropRate >= 1.2) trend = "Steady drying";
    else if (dropRate > 0.25) trend = "Slow drying";
    else if (regression.slope > 0.25) trend = "Moisture recovery";

    let summary;
    if (latest <= threshold) {
      summary = `Moisture is already at the ${threshold}% trigger. The next automatic watering decision is due now, subject to the ESP32 safety rules.`;
    } else if (!Number.isFinite(hoursUntilThreshold) || dropRate < 0.05) {
      summary = `The recent moisture trend is stable, so the threshold is not expected to be reached soon. Confidence is limited by the very small drying slope.`;
    } else {
      summary = `Moisture is falling by about ${dropRate}% per hour. At this rate, the ${threshold}% threshold should be reached in ${formatHours(hoursUntilThreshold)}. Confidence reflects sample count, trend consistency, and regression fit.`;
    }

    const projection = this.buildProjection(recent, latest, dropRate, threshold, hoursUntilThreshold);
    return Object.freeze({
      currentMoisture: round(latest, 1),
      threshold,
      averageDropRate: dropRate,
      hoursUntilThreshold,
      expectedTimestamp,
      expectedWateringTime: expectedTimestamp ? new Date(expectedTimestamp) : null,
      confidence,
      trend,
      summary,
      history: recent,
      projection,
      regression: Object.freeze({ slope: regression.slope, r2: regression.r2 }),
      variability: round(variability, 2)
    });
  }

  buildProjection(history, latest, dropRate, threshold, hoursUntilThreshold) {
    const lastTimestamp = history.at(-1).timestamp;
    const horizon = Number.isFinite(hoursUntilThreshold) ? clamp(Math.ceil(hoursUntilThreshold) + 3, 4, 24) : 12;
    const points = [];
    for (let hour = 0; hour <= horizon; hour += 1) {
      points.push({
        timestamp: lastTimestamp + hour * 3_600_000,
        moisture: round(clamp(latest - dropRate * hour, 0, 100), 1),
        threshold
      });
    }
    return points;
  }
}
    return Object.freeze({PredictionEngine});
  })();
  const { PredictionEngine } = PredictionModule;

  const AnalyticsModule = (() => {
function normalizeSession(session) {
  const start = Number(session.start);
  const end = Number(session.end);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return {
    start,
    end,
    durationSeconds: Number(session.durationSeconds) || (end - start) / 1000,
    mode: String(session.mode || "auto").toLowerCase()
  };
}

class AnalyticsEngine {
  calculate(history, sessions, options = {}) {
    const now = Date.now();
    const todayStart = startOfDay(now);
    const weekStart = startOfWeek(now);
    const normalizedSessions = sessions.map(normalizeSession).filter(Boolean);
    const todaySessions = normalizedSessions.filter((session) => session.start >= todayStart);
    const weekSessions = normalizedSessions.filter((session) => session.start >= weekStart);
    const todayRuntime = todaySessions.reduce((sum, session) => sum + session.durationSeconds, 0);
    const weekRuntime = weekSessions.reduce((sum, session) => sum + session.durationSeconds, 0);
    const todayWaterMl = todayRuntime * CONSTANTS.PUMP_FLOW_ML_PER_SECOND;
    const weekWaterMl = weekRuntime * CONSTANTS.PUMP_FLOW_ML_PER_SECOND;
    const averageDuration = todaySessions.length ? todayRuntime / todaySessions.length : 0;
    const todayHistory = history.filter((sample) => Number(sample.timestamp) >= todayStart && Number.isFinite(Number(sample.moisture)));
    const moistureValues = todayHistory.map((sample) => Number(sample.moisture));
    const averageMoisture = moistureValues.length ? mean(moistureValues) : Number(options.currentMoisture || 0);
    const moistureVariation = standardDeviation(moistureValues);
    const autoWaterCount = todaySessions.filter((session) => session.mode === "auto").length;
    const manualWaterCount = todaySessions.filter((session) => session.mode === "manual").length;
    const baselineRuntime = CONSTANTS.BASELINE_CYCLES_PER_DAY * CONSTANTS.BASELINE_DURATION_SECONDS;
    const waterSaving = baselineRuntime > 0 ? clamp((baselineRuntime - todayRuntime) / baselineRuntime * 100, 0, 80) : 0;
    const preferredRange = options.preferredRange || [35, 65];
    const withinRangeCount = moistureValues.filter((value) => value >= preferredRange[0] && value <= preferredRange[1]).length;
    const stabilityRatio = moistureValues.length ? withinRangeCount / moistureValues.length : 0.7;
    const runtimePenalty = clamp(todayRuntime / 80, 0, 1);
    const efficiency = clamp((stabilityRatio * 0.72 + (1 - runtimePenalty) * 0.28) * 100, 35, 99);
    const overwateringDetected = moistureValues.some((value) => value > preferredRange[1] + 12) || averageDuration > CONSTANTS.MAX_DURATION_SECONDS * 0.85;
    const drySamples = moistureValues.filter((value) => value < Number(options.threshold || 35)).length;

    const insights = [];
    if (stabilityRatio >= 0.82) insights.push("Excellent moisture stability: the root zone stayed inside the healthy range for most recorded samples.");
    else if (stabilityRatio >= 0.6) insights.push("Moisture stability is acceptable, but the irrigation window can be tightened further.");
    else insights.push("Moisture moved outside the preferred range frequently; review soil drainage and threshold selection.");
    if (waterSaving >= 12) insights.push(`Estimated water consumption is ${Math.round(waterSaving)}% lower than the fixed-schedule baseline.`);
    if (efficiency >= 85) insights.push("Pump runtime is efficient relative to the achieved moisture stability.");
    if (!overwateringDetected) insights.push("No overwatering pattern was detected in today's samples.");
    else insights.push("Possible overwatering was detected from high moisture or extended pump runtime.");
    if (drySamples === 0) insights.push("The soil did not cross the configured dry threshold today.");
    if (manualWaterCount > autoWaterCount + 2) insights.push("Manual watering dominates today; confirm that automatic mode and threshold settings match the plant profile.");

    return Object.freeze({
      waterUsedTodayMl: round(todayWaterMl, 0),
      waterUsedWeekMl: round(weekWaterMl, 0),
      averageMoisture: round(averageMoisture, 1),
      pumpRuntimeSeconds: round(todayRuntime, 1),
      averageWaterDurationSeconds: round(averageDuration, 1),
      autoWaterCount,
      manualWaterCount,
      estimatedWaterSavingPercent: round(waterSaving, 0),
      estimatedPumpEfficiencyPercent: round(efficiency, 0),
      moistureVariation: round(moistureVariation, 1),
      stabilityRatio: round(stabilityRatio, 3),
      overwateringDetected,
      insights: Object.freeze(insights)
    });
  }
}
    return Object.freeze({AnalyticsEngine});
  })();
  const { AnalyticsEngine } = AnalyticsModule;

  const ModelSuiteModule = (() => {
/**
 * Stable orchestration layer between the UI and the intelligence engines.
 * Future providers can implement the same public methods without changing UI code.
 */
class AIModelSuite {
  constructor({ recommendationModel, predictionModel, optimizationModel } = {}) {
    this.recommendationModel = recommendationModel || new RecommendationEngine();
    this.predictionModel = predictionModel || new PredictionEngine();
    this.optimizationModel = optimizationModel || new AnalyticsEngine();
    this.models = Object.freeze([
      "Plant Intelligence Model",
      "Moisture Forecast Model",
      "Water Optimization Model"
    ]);
  }

  recommend(input) {
    return this.recommendationModel.generate(input);
  }

  prepareHistory(history, currentMoisture, threshold) {
    return this.predictionModel.prepareHistory(history, currentMoisture, threshold);
  }

  predict(history, threshold, currentMoisture) {
    return this.predictionModel.calculate(history, threshold, currentMoisture);
  }

  analyze(history, sessions, options) {
    return this.optimizationModel.calculate(history, sessions, options);
  }
}
    return Object.freeze({AIModelSuite});
  })();
  const { AIModelSuite } = ModelSuiteModule;

  const TelemetryModule = (() => {
function parsePayload(message) {
  const text = message.toString();
  try { return JSON.parse(text); } catch { return null; }
}

function parseTimestamp(payload) {
  const candidate = payload?.ts ?? payload?.timestamp;
  const parsed = candidate ? Date.parse(candidate) : NaN;
  return Number.isFinite(parsed) ? parsed : Date.now();
}

class TelemetryService {
  constructor(config) {
    this.config = config;
    this.client = null;
    this.history = Storage.getHistory();
    this.sessions = Storage.getPumpSessions();
    this.listeners = new Set();
    this.statusListeners = new Set();
    this.lastPumpState = this.history.at(-1)?.pump || "off";
    this.activePumpSession = null;
  }

  onData(listener) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  onStatus(listener) { this.statusListeners.add(listener); return () => this.statusListeners.delete(listener); }
  emitData(sample) { this.listeners.forEach((listener) => listener(sample, this.getHistory(), this.getSessions())); }
  emitStatus(status, detail = "") { this.statusListeners.forEach((listener) => listener(status, detail)); }
  getHistory() { return [...this.history]; }
  getSessions() { return [...this.sessions]; }

  start() {
    if (!window.mqtt || !this.config?.MQTT || !this.config?.TOPICS) {
      this.emitStatus("offline", "Forecast baseline available");
      return;
    }
    const url = `wss://${this.config.MQTT.HOST}:${this.config.MQTT.WEBSOCKET_TLS_PORT}${this.config.MQTT.WEBSOCKET_PATH}`;
    const clientId = `ai_lab_${this.config.APP.DEVICE_ID}_${Math.random().toString(16).slice(2, 10)}`;
    this.emitStatus("connecting", "Connecting to telemetry");
    this.client = window.mqtt.connect(url, {
      clientId,
      username: this.config.MQTT.USERNAME,
      password: this.config.MQTT.PASSWORD,
      clean: true,
      keepalive: this.config.MQTT.KEEP_ALIVE_SECONDS,
      reconnectPeriod: this.config.MQTT.RECONNECT_PERIOD_MS,
      connectTimeout: this.config.MQTT.CONNECT_TIMEOUT_MS,
      protocolVersion: this.config.MQTT.PROTOCOL_VERSION,
      resubscribe: true
    });
    this.client.on("connect", () => {
      this.client.subscribe([this.config.TOPICS.TELEMETRY, this.config.TOPICS.STATE, this.config.TOPICS.STATUS], { qos: 1 });
      this.emitStatus("online", "Live telemetry connected");
    });
    this.client.on("message", (topic, message) => this.handleMessage(topic, message));
    this.client.on("reconnect", () => this.emitStatus("connecting", "Reconnecting"));
    this.client.on("offline", () => this.emitStatus("offline", "Telemetry unavailable"));
    this.client.on("close", () => this.emitStatus("offline", "Telemetry unavailable"));
    this.client.on("error", () => this.emitStatus("offline", "Telemetry unavailable"));
  }

  stop() {
    if (this.client) this.client.end(true);
    this.client = null;
  }

  handleMessage(topic, message) {
    const payload = parsePayload(message);
    if (!payload || typeof payload !== "object") return;
    if (topic === this.config.TOPICS.STATUS) {
      const online = payload.online === true || String(payload.online).toLowerCase() === "true";
      this.emitStatus(online ? "online" : "offline", online ? "Device online" : "Device offline");
      return;
    }
    const moisture = Number(payload.moisturePct ?? payload.moisture);
    if (!Number.isFinite(moisture)) return;
    const sample = {
      timestamp: parseTimestamp(payload),
      moisture: clamp(moisture, 0, 100),
      pump: String(payload.pump || "off").toLowerCase(),
      mode: String(payload.mode || "auto").toLowerCase(),
      threshold: Number(payload.threshold),
      source: "mqtt"
    };
    this.trackPumpSession(sample);
    const last = this.history.at(-1);
    if (!last || sample.timestamp > last.timestamp || sample.moisture !== last.moisture || sample.pump !== last.pump) {
      this.history.push(sample);
      this.history = this.history.slice(-2500);
      Storage.saveHistory(this.history);
    }
    this.emitData(sample);
  }

  trackPumpSession(sample) {
    if (sample.pump === "on" && this.lastPumpState !== "on") {
      this.activePumpSession = { start: sample.timestamp, mode: sample.mode };
    }
    if (sample.pump !== "on" && this.lastPumpState === "on" && this.activePumpSession) {
      const end = sample.timestamp;
      this.sessions.push({
        ...this.activePumpSession,
        end,
        durationSeconds: Math.max(1, (end - this.activePumpSession.start) / 1000)
      });
      this.sessions = this.sessions.slice(-500);
      Storage.savePumpSessions(this.sessions);
      this.activePumpSession = null;
    }
    this.lastPumpState = sample.pump;
  }
}
    return Object.freeze({TelemetryService});
  })();
  const { TelemetryService } = TelemetryModule;

  const ChartModule = (() => {
class MoistureChart {
  constructor(canvas) {
    this.canvas = canvas;
    this.history = [];
    this.projection = [];
    this.threshold = 35;
    this.resizeObserver = null;
    if (typeof window.ResizeObserver === "function") {
      this.resizeObserver = new ResizeObserver(() => this.draw());
      this.resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", () => this.draw(), { passive: true });
    }
    window.requestAnimationFrame(() => this.draw());
  }

  update({ history, projection, threshold }) {
    this.history = history || [];
    this.projection = projection || [];
    this.threshold = Number(threshold) || 35;
    this.draw();
  }

  draw() {
    const canvas = this.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = window.devicePixelRatio || 1;
    const width = rect.width;
    const height = Math.max(260, rect.height || 300);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const padding = { top: 22, right: 18, bottom: 34, left: 42 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const all = [...this.history, ...this.projection];
    if (all.length < 2) return this.drawEmpty(ctx, width, height);
    const minTime = Math.min(...all.map((point) => point.timestamp));
    const maxTime = Math.max(...all.map((point) => point.timestamp));
    const x = (timestamp) => padding.left + ((timestamp - minTime) / Math.max(1, maxTime - minTime)) * chartWidth;
    const y = (value) => padding.top + chartHeight - (value / 100) * chartHeight;

    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    [0, 25, 50, 75, 100].forEach((tick) => {
      const yy = y(tick);
      ctx.strokeStyle = "rgba(255,255,255,.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, yy);
      ctx.lineTo(padding.left + chartWidth, yy);
      ctx.stroke();
      ctx.fillStyle = "rgba(155,181,167,.82)";
      ctx.fillText(String(tick), 8, yy);
    });

    const thresholdY = y(this.threshold);
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = "rgba(255,200,87,.72)";
    ctx.beginPath();
    ctx.moveTo(padding.left, thresholdY);
    ctx.lineTo(padding.left + chartWidth, thresholdY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,200,87,.95)";
    ctx.fillText(`Threshold ${this.threshold}%`, padding.left + 6, thresholdY - 11);

    this.drawArea(ctx, this.history, x, y, padding.top + chartHeight);
    this.drawLine(ctx, this.history, x, y, "#5fda91", 2.6, []);
    if (this.projection.length) {
      const projection = [this.history.at(-1), ...this.projection.slice(1)].filter(Boolean);
      this.drawLine(ctx, projection, x, y, "#70baff", 2.4, [8, 6]);
    }

    const labels = 5;
    for (let index = 0; index < labels; index += 1) {
      const timestamp = minTime + (maxTime - minTime) * (index / (labels - 1));
      const xx = x(timestamp);
      ctx.fillStyle = "rgba(155,181,167,.78)";
      ctx.textAlign = index === 0 ? "left" : index === labels - 1 ? "right" : "center";
      ctx.fillText(formatTime(timestamp), xx, height - 12);
    }
    ctx.textAlign = "left";
  }

  drawArea(ctx, points, x, y, baseline) {
    if (points.length < 2) return;
    const gradient = ctx.createLinearGradient(0, 20, 0, baseline);
    gradient.addColorStop(0, "rgba(95,218,145,.28)");
    gradient.addColorStop(1, "rgba(95,218,145,.015)");
    ctx.beginPath();
    ctx.moveTo(x(points[0].timestamp), baseline);
    points.forEach((point) => ctx.lineTo(x(point.timestamp), y(point.moisture)));
    ctx.lineTo(x(points.at(-1).timestamp), baseline);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  drawLine(ctx, points, x, y, color, width, dash) {
    if (points.length < 2) return;
    ctx.beginPath();
    points.forEach((point, index) => {
      const xx = x(point.timestamp);
      const yy = y(point.moisture);
      if (index === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawEmpty(ctx, width, height) {
    ctx.fillStyle = "rgba(155,181,167,.75)";
    ctx.font = "13px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Waiting for moisture history", width / 2, height / 2);
    ctx.textAlign = "left";
  }
}
    return Object.freeze({MoistureChart});
  })();
  const { MoistureChart } = ChartModule;

  // UI bootstrap
const CONFIG = window.PLANT_GUARDIAN_CONFIG;
const modelSuite = new AIModelSuite();
const telemetry = new TelemetryService(CONFIG);

const byId = (id) => document.getElementById(id);
const E = Object.freeze({
  plantCount: byId("plantCount"),
  soilCount: byId("soilCount"),
  advisorForm: byId("advisorForm"),
  plantSelect: byId("plantSelect"),
  soilSelect: byId("soilSelect"),
  environmentInput: byId("environmentInput"),
  potSizeInput: byId("potSizeInput"),
  plantAgeInput: byId("plantAgeInput"),
  currentMoistureInput: byId("currentMoistureInput"),
  analyzeBtn: byId("analyzeBtn"),
  resetAdvisorBtn: byId("resetAdvisorBtn"),
  recommendationUrgency: byId("recommendationUrgency"),
  recThreshold: byId("recThreshold"),
  recDuration: byId("recDuration"),
  recRetries: byId("recRetries"),
  recRange: byId("recRange"),
  recInterval: byId("recInterval"),
  recommendationSummary: byId("recommendationSummary"),
  reasoningList: byId("reasoningList"),
  careTipsList: byId("careTipsList"),
  applySettingsBtn: byId("applySettingsBtn"),
  applySettingsNote: byId("applySettingsNote"),
  historySourceBadge: byId("historySourceBadge"),
  predCurrent: byId("predCurrent"),
  predDropRate: byId("predDropRate"),
  predTime: byId("predTime"),
  predWateringTime: byId("predWateringTime"),
  predConfidence: byId("predConfidence"),
  predTrend: byId("predTrend"),
  predictionSummary: byId("predictionSummary"),
  predictionChart: byId("predictionChart"),
  waterToday: byId("waterToday"),
  waterWeek: byId("waterWeek"),
  analyticsAverageMoisture: byId("analyticsAverageMoisture"),
  pumpRuntime: byId("pumpRuntime"),
  averageDuration: byId("averageDuration"),
  autoWaterCount: byId("autoWaterCount"),
  manualWaterCount: byId("manualWaterCount"),
  waterSaving: byId("waterSaving"),
  pumpEfficiency: byId("pumpEfficiency"),
  optimizerInsights: byId("optimizerInsights"),
  aiToastContainer: byId("aiToastContainer")
});

const chart = new MoistureChart(E.predictionChart);
let currentRecommendation = null;
let latestPrediction = null;
let latestAnalytics = null;
let analysisTimer = null;

function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  E.aiToastContainer.appendChild(toast);
  window.setTimeout(() => toast.remove(), 4200);
}

function populateSelect(select, records, defaultId) {
  const fragment = document.createDocumentFragment();
  [...records]
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((record) => {
      const option = document.createElement("option");
      option.value = record.id;
      option.textContent = record.name;
      fragment.appendChild(option);
    });
  select.replaceChildren(fragment);
  select.value = defaultId;
}

function readForm() {
  const plant = PLANT_BY_ID[E.plantSelect.value];
  const soil = SOIL_BY_ID[E.soilSelect.value];
  if (!plant || !soil) throw new Error("Select both a plant and soil type.");
  return {
    plant,
    soil,
    environment: E.environmentInput.value,
    potSize: E.potSizeInput.value,
    plantAge: E.plantAgeInput.value,
    currentMoisture: clamp(Number(E.currentMoistureInput.value), 0, 100)
  };
}

function persistForm(input) {
  Storage.saveFormState({
    plantId: input.plant.id,
    soilId: input.soil.id,
    environment: input.environment,
    potSize: input.potSize,
    plantAge: input.plantAge,
    currentMoisture: input.currentMoisture
  });
}

function setUrgency(urgency) {
  const className = String(urgency).toLowerCase().replaceAll(" ", "-");
  E.recommendationUrgency.className = `ai-state-badge ${className === "normal" ? "normal" : className}`;
  E.recommendationUrgency.textContent = urgency;
}

function renderList(element, items) {
  element.innerHTML = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function renderRecommendation(recommendation) {
  setUrgency(recommendation.urgency);
  E.recThreshold.textContent = `${recommendation.threshold}%`;
  E.recDuration.textContent = `${recommendation.durationSeconds}s`;
  E.recRetries.textContent = String(recommendation.retryCount);
  E.recRange.textContent = `${recommendation.preferredMoistureRange[0]}–${recommendation.preferredMoistureRange[1]}%`;
  E.recInterval.textContent = formatInterval(recommendation.intervalHours);
  E.recommendationSummary.textContent = recommendation.summary;
  renderList(E.reasoningList, recommendation.reasoning.slice(0, 7));
  renderList(E.careTipsList, recommendation.tips.slice(0, 6));
  E.applySettingsBtn.disabled = false;
}

function deriveSessionsFromHistory(history) {
  const existing = telemetry.getSessions();
  if (existing.length) return existing;
  return history
    .filter((sample) => sample.pump === "on")
    .map((sample) => ({
      start: sample.timestamp,
      end: sample.timestamp + (currentRecommendation?.durationSeconds || CONFIG.APP.DEFAULT_WATERING_SECONDS) * 1000,
      durationSeconds: currentRecommendation?.durationSeconds || CONFIG.APP.DEFAULT_WATERING_SECONDS,
      mode: sample.mode || "auto"
    }));
}

function renderPrediction(prediction, baseline) {
  E.historySourceBadge.className = `data-source-badge ${baseline ? "baseline" : "live"}`;
  E.historySourceBadge.textContent = baseline ? "AI Baseline Forecast" : "Live Telemetry Forecast";
  E.predCurrent.textContent = `${prediction.currentMoisture}%`;
  E.predDropRate.textContent = `${prediction.averageDropRate}% / hr`;
  E.predTime.textContent = formatHours(prediction.hoursUntilThreshold);
  E.predWateringTime.textContent = prediction.expectedWateringTime ? formatTime(prediction.expectedWateringTime) : "Not expected";
  E.predConfidence.textContent = `${prediction.confidence}%`;
  E.predTrend.textContent = prediction.trend;
  E.predictionSummary.textContent = prediction.summary;
  chart.update({ history: prediction.history, projection: prediction.projection, threshold: prediction.threshold });
}

function formatWater(ml) {
  return ml >= 1000 ? `${round(ml / 1000, 2)} L` : `${Math.round(ml)} mL`;
}

function formatRuntime(seconds) {
  if (seconds < 60) return `${round(seconds, 1)} s`;
  return `${round(seconds / 60, 1)} min`;
}

function renderAnalytics(analytics) {
  E.waterToday.textContent = formatWater(analytics.waterUsedTodayMl);
  E.waterWeek.textContent = formatWater(analytics.waterUsedWeekMl);
  E.analyticsAverageMoisture.textContent = `${analytics.averageMoisture}%`;
  E.pumpRuntime.textContent = formatRuntime(analytics.pumpRuntimeSeconds);
  E.averageDuration.textContent = `${analytics.averageWaterDurationSeconds}s`;
  E.autoWaterCount.textContent = String(analytics.autoWaterCount);
  E.manualWaterCount.textContent = String(analytics.manualWaterCount);
  E.waterSaving.textContent = `${analytics.estimatedWaterSavingPercent}%`;
  E.pumpEfficiency.textContent = `${analytics.estimatedPumpEfficiencyPercent}%`;
  E.optimizerInsights.innerHTML = analytics.insights
    .map((insight) => `<div class="optimizer-insight"><span>✓</span><p>${escapeHtml(insight)}</p></div>`)
    .join("");
}

function analyze({ silent = false } = {}) {
  try {
    const input = readForm();
    persistForm(input);

    currentRecommendation = modelSuite.recommend(input);
    renderRecommendation(currentRecommendation);

    const prepared = modelSuite.prepareHistory(
      telemetry.getHistory(),
      input.currentMoisture,
      currentRecommendation.threshold
    );
    latestPrediction = modelSuite.predict(
      prepared.samples,
      currentRecommendation.threshold,
      input.currentMoisture
    );
    renderPrediction(latestPrediction, prepared.baseline);

    const sessions = deriveSessionsFromHistory(prepared.samples);
    latestAnalytics = modelSuite.analyze(prepared.samples, sessions, {
      currentMoisture: input.currentMoisture,
      threshold: currentRecommendation.threshold,
      preferredRange: currentRecommendation.preferredMoistureRange
    });
    renderAnalytics(latestAnalytics);

    if (!silent) showToast("AI model analysis completed.");
  } catch (error) {
    showToast(error.message || "Unable to complete the analysis.", "error");
  }
}

function scheduleAnalysis(delay = 250) {
  clearTimeout(analysisTimer);
  analysisTimer = window.setTimeout(() => analyze({ silent: true }), delay);
}

function applyRecommendationPreview() {
  if (!currentRecommendation) return;
  const payload = {
    threshold: currentRecommendation.threshold,
    durationSeconds: currentRecommendation.durationSeconds,
    retryCount: currentRecommendation.retryCount,
    intervalHours: currentRecommendation.intervalHours,
    appliedAt: new Date().toISOString(),
    source: "ai-lab-preview"
  };
  Storage.saveAppliedSettings(payload);
  E.applySettingsNote.textContent = `AI recommendation preview updated at ${formatTime(payload.appliedAt)}. Device settings remain unchanged.`;
  showToast("AI recommendation preview applied.");
}

function resetAdvisor() {
  E.plantSelect.value = "tomato";
  E.soilSelect.value = "loamy";
  E.environmentInput.value = "indoor";
  E.potSizeInput.value = "medium";
  E.plantAgeInput.value = "mature";
  E.currentMoistureInput.value = "43";
  Storage.saveFormState(null);
  analyze({ silent: true });
}

function initializeForm() {
  const saved = Storage.getFormState() || {};
  const latestMoisture = telemetry.getHistory().at(-1)?.moisture;

  populateSelect(E.plantSelect, PLANT_DATABASE, "tomato");
  populateSelect(E.soilSelect, SOIL_DATABASE, "loamy");

  E.plantSelect.value = PLANT_BY_ID[saved.plantId] ? saved.plantId : "tomato";
  E.soilSelect.value = SOIL_BY_ID[saved.soilId] ? saved.soilId : "loamy";
  E.environmentInput.value = ["indoor", "outdoor"].includes(saved.environment) ? saved.environment : "indoor";
  E.potSizeInput.value = ["small", "medium", "large", "extraLarge"].includes(saved.potSize) ? saved.potSize : "medium";
  E.plantAgeInput.value = ["seedling", "young", "mature", "established"].includes(saved.plantAge) ? saved.plantAge : "mature";
  E.currentMoistureInput.value = Number.isFinite(Number(latestMoisture))
    ? round(latestMoisture, 1)
    : Number(saved.currentMoisture ?? 43);
}

function bindEvents() {
  E.advisorForm.addEventListener("submit", (event) => {
    event.preventDefault();
    analyze();
  });
  E.resetAdvisorBtn.addEventListener("click", resetAdvisor);
  E.applySettingsBtn.addEventListener("click", applyRecommendationPreview);
  [E.plantSelect, E.soilSelect, E.environmentInput, E.potSizeInput, E.plantAgeInput]
    .forEach((element) => element.addEventListener("change", () => scheduleAnalysis()));
  E.currentMoistureInput.addEventListener("input", () => scheduleAnalysis(350));
  document.querySelectorAll(".ai-subnav a").forEach((link) => link.addEventListener("click", () => {
    document.querySelectorAll(".ai-subnav a").forEach((item) => item.removeAttribute("aria-current"));
    link.setAttribute("aria-current", "page");
  }));
}

function initializeTelemetry() {
  telemetry.onStatus(() => {
    if (currentRecommendation && latestPrediction && latestAnalytics) scheduleAnalysis(50);
  });
  telemetry.onData((sample) => {
    if (document.activeElement !== E.currentMoistureInput) {
      E.currentMoistureInput.value = round(sample.moisture, 1);
    }
    scheduleAnalysis(80);
  });
  telemetry.start();
}

function initialize() {
  E.plantCount.textContent = String(PLANT_COUNT);
  E.soilCount.textContent = String(SOIL_COUNT);
  initializeForm();
  bindEvents();
  initializeTelemetry();

  const applied = Storage.getAppliedSettings();
  if (applied?.appliedAt) {
    E.applySettingsNote.textContent = `Last AI recommendation preview: ${formatTime(applied.appliedAt)}. Device settings remain unchanged.`;
  }
  analyze({ silent: true });
}

window.addEventListener("beforeunload", () => telemetry.stop());
initialize();

})();
