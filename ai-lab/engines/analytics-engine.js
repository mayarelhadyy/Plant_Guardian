import { clamp, mean, round, startOfDay, startOfWeek, standardDeviation, CONSTANTS } from "../core/utils.js";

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

export class AnalyticsEngine {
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
