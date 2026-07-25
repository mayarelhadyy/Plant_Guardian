import { clamp, createSeededRandom, formatHours, hashString, linearRegression, mean, round, standardDeviation, CONSTANTS } from "../core/utils.js";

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

export class PredictionEngine {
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
