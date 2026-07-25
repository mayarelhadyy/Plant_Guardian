import { PLANT_DATABASE, PLANT_BY_ID, PLANT_COUNT } from "./knowledge/plants.js";
import { SOIL_DATABASE, SOIL_BY_ID, SOIL_COUNT } from "./knowledge/soils.js";
import { Storage } from "./core/storage.js";
import { TelemetryService } from "./core/telemetry-service.js";
import { clamp, escapeHtml, formatHours, formatInterval, formatTime, round } from "./core/utils.js";
import { AIModelSuite } from "./providers/ai-model-suite.js";
import { MoistureChart } from "./ui/chart-manager.js";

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
