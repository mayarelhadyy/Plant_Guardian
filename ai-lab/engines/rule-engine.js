import { clamp, round, unique, CONSTANTS } from "../core/utils.js";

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

export class RuleEngine {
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
