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

export const SOIL_DATABASE = Object.freeze(SOILS.map(([name, waterRetention, drainageSpeed, aeration, moistureFactor, dryingSpeed, description]) => Object.freeze({
  id: slugify(name), name, waterRetention, drainageSpeed, aeration, moistureFactor, dryingSpeed, description
})));

export const SOIL_BY_ID = Object.freeze(Object.fromEntries(SOIL_DATABASE.map((soil) => [soil.id, soil])));
export const SOIL_BY_NAME = Object.freeze(Object.fromEntries(SOIL_DATABASE.map((soil) => [soil.name.toLowerCase(), soil])));
export const SOIL_COUNT = SOIL_DATABASE.length;

if (SOIL_COUNT < 25) throw new Error("Soil database must contain at least 25 soil types.");
