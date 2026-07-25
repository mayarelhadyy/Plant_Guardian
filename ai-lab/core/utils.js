export const CONSTANTS = Object.freeze({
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

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value)));
}

export function round(value, digits = 0) {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function mean(values) {
  const valid = values.filter(Number.isFinite);
  return valid.length ? valid.reduce((sum, value) => sum + value, 0) / valid.length : 0;
}

export function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function standardDeviation(values) {
  const valid = values.filter(Number.isFinite);
  if (valid.length < 2) return 0;
  const avg = mean(valid);
  return Math.sqrt(mean(valid.map((value) => (value - avg) ** 2)));
}

export function percentile(values, percentileValue) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const index = clamp(percentileValue, 0, 1) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

export function formatHours(hours) {
  if (!Number.isFinite(hours)) return "Not expected";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`;
  if (hours < 24) return `${round(hours, 1)} hr`;
  return `${round(hours / 24, 1)} days`;
}

export function formatInterval(hours) {
  if (hours <= 12) return `Every ${Math.round(hours)} hours`;
  if (hours < 36) return `About once a day`;
  if (hours < 60) return `Every ${round(hours / 24, 1)} days`;
  return `Every ${round(hours / 24, 1)} days`;
}

export function formatDateTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "--";
  return new Intl.DateTimeFormat(undefined, {
    month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit"
  }).format(date);
}

export function formatTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "--";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(date);
}

export function startOfDay(timestamp = Date.now()) {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function startOfWeek(timestamp = Date.now()) {
  const date = new Date(timestamp);
  const day = date.getDay();
  const delta = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - delta);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function createSeededRandom(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

export function hashString(value) {
  let hash = 2166136261;
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function linearRegression(points) {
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

export function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function safeJsonParse(value, fallback = null) {
  try { return JSON.parse(value); } catch { return fallback; }
}
