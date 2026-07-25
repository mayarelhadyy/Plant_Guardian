import { Storage } from "./storage.js";
import { clamp } from "./utils.js";

function parsePayload(message) {
  const text = message.toString();
  try { return JSON.parse(text); } catch { return null; }
}

function parseTimestamp(payload) {
  const candidate = payload?.ts ?? payload?.timestamp;
  const parsed = candidate ? Date.parse(candidate) : NaN;
  return Number.isFinite(parsed) ? parsed : Date.now();
}

export class TelemetryService {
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
