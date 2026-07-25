import { CONSTANTS, safeJsonParse } from "./utils.js";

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

export const Storage = Object.freeze({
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
