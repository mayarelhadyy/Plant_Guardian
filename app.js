(() => {
  "use strict";

  const CONFIG = window.PLANT_GUARDIAN_CONFIG;
  if (!CONFIG) throw new Error("config.js must load before app.js");

  const $ = (id) => document.getElementById(id);
  const E = {
    currentDate: $("currentDate"), currentTime: $("currentTime"),
    weatherChip: $("weatherChip"), weatherIcon: $("weatherIcon"), weatherTemperature: $("weatherTemperature"), weatherDescription: $("weatherDescription"),
    brokerStatus: $("brokerStatus"), deviceStatus: $("deviceStatus"), settingsBtn: $("settingsBtn"),
    alertBanner: $("alertBanner"), alertIcon: $("alertIcon"), alertTitle: $("alertTitle"), alertText: $("alertText"), dismissAlertBtn: $("dismissAlertBtn"),
    conditionBadge: $("conditionBadge"), conditionText: $("conditionText"), moistureGauge: $("moistureGauge"), moistureValue: $("moistureValue"), thresholdValue: $("thresholdValue"), lastUpdateValue: $("lastUpdateValue"),
    pumpBadge: $("pumpBadge"), autoModeBtn: $("autoModeBtn"), manualModeBtn: $("manualModeBtn"), thresholdInput: $("thresholdInput"), thresholdOutput: $("thresholdOutput"),
    durationInput: $("durationInput"), durationMinusBtn: $("durationMinusBtn"), durationPlusBtn: $("durationPlusBtn"),
    waterNowBtn: $("waterNowBtn"), stopPumpBtn: $("stopPumpBtn"), stopAutoBtn: $("stopAutoBtn"), commandProgress: $("commandProgress"), commandProgressText: $("commandProgressText"), commandCountdown: $("commandCountdown"), progressBar: $("progressBar"),
    commandFeedback: $("commandFeedback"), commandFeedbackIcon: $("commandFeedbackIcon"), commandFeedbackText: $("commandFeedbackText"),
    lastWateringValue: $("lastWateringValue"), deviceIdValue: $("deviceIdValue"), modeValue: $("modeValue"), pumpStatusValue: $("pumpStatusValue"),
    exportEventsBtn: $("exportEventsBtn"),
    autoMoistureValue: $("autoMoistureValue"), autoMoistureNote: $("autoMoistureNote"),
    autoStatusLabel: $("autoStatusLabel"), autoStatusDetail: $("autoStatusDetail"),
    autoNextAction: $("autoNextAction"), autoNextActionDetail: $("autoNextActionDetail"),
    settingsDialog: $("settingsDialog"), closeSettingsBtn: $("closeSettingsBtn"), demoModeBtn: $("demoModeBtn"), disconnectBtn: $("disconnectBtn"), reconnectBtn: $("reconnectBtn"),
    configUrl: $("configUrl"), configUsername: $("configUsername"), configPassword: $("configPassword"), configDeviceId: $("configDeviceId"), connectionMessage: $("connectionMessage"),
    topicTelemetry: $("topicTelemetry"), topicState: $("topicState"), topicEvents: $("topicEvents"), topicStatus: $("topicStatus"), topicPump: $("topicPump"), topicMode: $("topicMode"), topicConfig: $("topicConfig"),
    toastContainer: $("toastContainer")
  };

  function syncGroup(key, value) {
    document.querySelectorAll(`[data-sync="${key}"]`).forEach((el) => { el.textContent = value; });
  }

  const websocketUrl = `wss://${CONFIG.MQTT.HOST}:${CONFIG.MQTT.WEBSOCKET_TLS_PORT}${CONFIG.MQTT.WEBSOCKET_PATH}`;
  const subscriptionTopics = [CONFIG.TOPICS.TELEMETRY, CONFIG.TOPICS.STATE, CONFIG.TOPICS.EVENTS, CONFIG.TOPICS.STATUS];
  const commandTopics = { pump: CONFIG.TOPICS.CMD_PUMP, mode: CONFIG.TOPICS.CMD_MODE, config: CONFIG.TOPICS.CMD_CONFIG };
  const thresholdLimits = Object.freeze({
    min: Number(E.thresholdInput.min) || 10,
    max: Number(E.thresholdInput.max) || 80
  });

  let mqttClient = null;
  let intentionallyDisconnected = false;
  let demoTimer = null;
  let staleTimer = null;
  let clockTimer = null;
  let weatherTimer = null;
  let commandTimer = null;
  let confirmationTimer = null;
  let lastDeviceMessageAt = 0;
  let commandCooldownUntil = 0;
  let weatherCoordinates = null;
  let eventLogs = [];
  let pendingCommand = null;

  let state = {
    moisturePct: null,
    pump: "off",
    mode: "auto",
    threshold: CONFIG.APP.DEFAULT_THRESHOLD,
    lastWatering: null,
    cycle: 0
  };

  function clamp(value, min, max, fallback = null) {
    if (value === null || value === undefined || value === "") return fallback;
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, number));
  }

  function parseBoolean(value) {
    if (typeof value === "boolean") return value;
    return ["true", "1", "online", "on", "yes"].includes(String(value ?? "").trim().toLowerCase());
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function formatDateTime(value) {
    if (!value) return "No record";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString([], { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function formatTimeOnly(value) {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "--";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function setStatus(element, kind, label) {
    element.className = `status-pill ${kind}`;
    const text = element.querySelector("span");
    if (text) text.textContent = label;
  }

  function setBrokerStatus(kind, label) { setStatus(E.brokerStatus, kind, label); }
  function setDeviceStatus(kind, label) { setStatus(E.deviceStatus, kind, label); }

  function showToast(message, type = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    E.toastContainer.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4300);
  }

  function setCommandFeedback(kind, message) {
    E.commandFeedback.className = `command-feedback ${kind}`;
    E.commandFeedbackIcon.textContent = kind === "success" ? "✓" : kind === "error" ? "✕" : kind === "pending" ? "●" : "●";
    E.commandFeedbackText.textContent = message;
  }

  function beginConfirmation(command) {
    pendingCommand = command;
    if (confirmationTimer) clearTimeout(confirmationTimer);
    confirmationTimer = window.setTimeout(() => {
      if (!pendingCommand) return;
      setCommandFeedback("pending", "HiveMQ accepted the command; waiting for ESP32 state confirmation.");
    }, 9000);
  }

  function confirmPendingFromState(source) {
    if (!pendingCommand || source === "local") return;

    const mode = String(state.mode).toLowerCase() === "manual" ? "manual" : "auto";
    const pumpOn = String(state.pump).toLowerCase() === "on" || state.pump === true;
    let confirmed = false;
    let message = "";

    if (pendingCommand.type === "threshold" && Number(state.threshold) === pendingCommand.value) {
      confirmed = true;
      message = `ESP32 confirmed the ${pendingCommand.value}% moisture threshold.`;
    } else if (pendingCommand.type === "mode" && mode === pendingCommand.value) {
      confirmed = true;
      message = `ESP32 confirmed ${pendingCommand.value} mode.`;
    } else if (pendingCommand.type === "water" && pumpOn) {
      confirmed = true;
      message = `ESP32 confirmed pump ON for the requested ${pendingCommand.value} seconds.`;
    } else if (pendingCommand.type === "stop" && !pumpOn) {
      confirmed = true;
      message = "ESP32 confirmed that the pump is OFF.";
    }

    if (confirmed) {
      if (confirmationTimer) clearTimeout(confirmationTimer);
      confirmationTimer = null;
      pendingCommand = null;
      setCommandFeedback("success", message);
    }
  }

  function showAlert(title, message, severity = "warning") {
    E.alertBanner.className = `alert-banner ${severity === "critical" ? "critical" : ""}`;
    E.alertIcon.textContent = severity === "critical" ? "⛔" : "⚠";
    E.alertTitle.textContent = title;
    E.alertText.textContent = message;
  }

  function hideAlert() { E.alertBanner.classList.add("hidden"); }

  function getCondition(moisture, threshold) {
    if (!Number.isFinite(moisture)) return { label: "Waiting for device", detail: "Waiting for the ESP32", className: "unknown", gaugeColor: "var(--green)" };
    if (moisture <= Math.max(10, threshold - 15)) return { label: "Critical dry", detail: "Immediate watering is recommended", className: "critical", gaugeColor: "var(--red)" };
    if (moisture <= threshold) return { label: "Needs water", detail: "Moisture is below the configured target", className: "dry", gaugeColor: "var(--yellow)" };
    return { label: "Healthy", detail: "Soil moisture is above the target", className: "healthy", gaugeColor: "var(--green)" };
  }

  function updateAlertForMoisture(moisture, threshold) {
    if (!Number.isFinite(moisture)) return;
    if (moisture <= Math.max(10, threshold - 15)) {
      showAlert("Critical soil dryness", `Moisture is ${Math.round(moisture)}%, well below the ${threshold}% threshold.`, "critical");
    } else if (moisture <= threshold) {
      showAlert("Plant needs water", `Moisture is ${Math.round(moisture)}%, at or below the configured ${threshold}% threshold.`);
    } else {
      hideAlert();
    }
  }

  function renderState(patch = {}, source = "state") {
    const hadNewMoisture = Object.prototype.hasOwnProperty.call(patch, "moisturePct") && Number.isFinite(Number(patch.moisturePct));
    state = { ...state, ...patch };

    const moisture = clamp(state.moisturePct, 0, 100);
    const threshold = clamp(state.threshold, thresholdLimits.min, thresholdLimits.max, CONFIG.APP.DEFAULT_THRESHOLD);
    const pumpOn = String(state.pump).toLowerCase() === "on" || state.pump === true;
    const mode = String(state.mode).toLowerCase() === "manual" ? "manual" : "auto";

    E.moistureValue.textContent = moisture === null ? "--" : Math.round(moisture);
    syncGroup("moisture-value", moisture === null ? "--%" : `${Math.round(moisture)}%`);
    E.moistureGauge.style.setProperty("--value", moisture ?? 0);
    syncGroup("threshold-value", `${threshold}%`);
    E.thresholdInput.value = threshold;
    E.thresholdOutput.textContent = `${threshold}%`;
    E.lastWateringValue.textContent = formatDateTime(state.lastWatering);
    E.modeValue.textContent = mode === "auto" ? "Auto" : "Manual";
    syncGroup("pump-status", pumpOn ? "Watering" : "Idle");

    E.pumpBadge.className = `pump-badge ${pumpOn ? "on" : "off"}`;
    E.pumpBadge.querySelector("span").textContent = pumpOn ? "ON" : "OFF";
    E.autoModeBtn.classList.toggle("active", mode === "auto");
    E.manualModeBtn.classList.toggle("active", mode === "manual");

    const condition = getCondition(moisture, threshold);
    E.conditionBadge.className = `condition-badge ${condition.className}`;
    E.conditionBadge.textContent = condition.label;
    E.conditionText.textContent = condition.detail;
    syncGroup("condition-detail", condition.detail);
    document.querySelectorAll("[data-sync-class=\"condition\"]").forEach((el) => { el.className = `auto-status-badge ${condition.className}`; });
    syncGroup("condition-label", condition.label);
    E.moistureGauge.style.setProperty("--gauge-color", condition.gaugeColor);

    // Auto-mode info cards — derived purely from already-computed values
    const moistureReady = moisture !== null;
    const relativeNote = !moistureReady ? "--"
      : moisture <= Math.max(10, threshold - 15) ? "Well below threshold"
      : moisture <= threshold ? "Below threshold"
      : "Above threshold";
    syncGroup("condition-relative", relativeNote);
    const nextActionMap = {
      critical: { label: "Watering needed", detail: "Auto mode will start the pump automatically" },
      dry:      { label: "Watering needed", detail: "Auto mode will start the pump automatically" },
      healthy:  { label: "Not required",    detail: "No watering needed at the moment" },
      unknown:  { label: "--",              detail: "--" }
    };
    const nextAction = nextActionMap[condition.className] ?? nextActionMap.unknown;
    if (E.autoNextAction)       E.autoNextAction.textContent       = nextAction.label;
    if (E.autoNextActionDetail) E.autoNextActionDetail.textContent = nextAction.detail;

    if (hadNewMoisture) updateAlertForMoisture(moisture, threshold);
    confirmPendingFromState(source);
  }

  function addEvent(message, level = "info", timestamp = new Date().toISOString()) {
    eventLogs.unshift({ message: String(message), level: String(level), timestamp: timestamp || new Date().toISOString() });
    eventLogs = eventLogs.slice(0, CONFIG.APP.MAX_EVENT_LOGS);
  }

  function exportEventsCsv() {
    if (!eventLogs.length) {
      showToast("There are no events to export.", "warning");
      return;
    }
    const csvEscape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = [["Timestamp", "Level", "Message"], ...eventLogs.map((event) => [event.timestamp, event.level, event.message])];
    const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `plant-guardian-events-${new Date().toISOString().replaceAll(":", "-")}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function parsePayload(message) {
    const text = message.toString();
    try { return JSON.parse(text); } catch { return text; }
  }

  function markDeviceMessage() {
    lastDeviceMessageAt = Date.now();
    E.lastUpdateValue.textContent = formatTimeOnly(new Date());
    setDeviceStatus("online", "Online");
  }

  function checkDeviceFreshness() {
    if (demoTimer || !lastDeviceMessageAt) return;
    if (Date.now() - lastDeviceMessageAt > CONFIG.APP.DEVICE_STALE_AFTER_MS) {
      setDeviceStatus("offline", "Silent");
    }
  }

  function processMessage(topic, message) {
    const payload = parsePayload(message);
    markDeviceMessage();

    if (topic === CONFIG.TOPICS.TELEMETRY) {
      if (payload && typeof payload === "object") renderState(payload, "telemetry");
      return;
    }
    if (topic === CONFIG.TOPICS.STATE) {
      if (payload && typeof payload === "object") renderState(payload, "state");
      return;
    }
    if (topic === CONFIG.TOPICS.EVENTS) {
      if (payload && typeof payload === "object") {
        addEvent(payload.message || payload.event || "Device event", payload.level || "info", payload.ts || payload.timestamp);
      } else {
        addEvent(String(payload));
      }
      return;
    }
    if (topic === CONFIG.TOPICS.STATUS) {
      const online = payload && typeof payload === "object" ? parseBoolean(payload.online) : parseBoolean(payload);
      setDeviceStatus(online ? "online" : "offline", online ? "Online" : "Offline");
      addEvent(online ? "ESP32 reported online." : "ESP32 reported offline.", online ? "success" : "error");
    }
  }

  function validateConfiguration() {
    const required = [CONFIG.MQTT.HOST, CONFIG.MQTT.USERNAME, CONFIG.MQTT.PASSWORD, CONFIG.APP.DEVICE_ID];
    return required.every((value) => typeof value === "string" && value.trim().length > 0);
  }

  function disconnectBroker({ log = true, stopDemo = true } = {}) {
    intentionallyDisconnected = true;
    if (mqttClient) {
      try { mqttClient.end(true); } catch (error) { console.warn(error); }
      mqttClient = null;
    }
    if (stopDemo && demoTimer) {
      clearInterval(demoTimer);
      demoTimer = null;
    }
    setBrokerStatus("offline", "Offline");
    if (!demoTimer) setDeviceStatus("offline", "Offline");
    if (log) addEvent("Dashboard disconnected from HiveMQ Cloud.", "warning");
  }

  function connectBroker() {
    stopDemoMode(false);
    intentionallyDisconnected = false;

    if (!window.mqtt) {
      E.connectionMessage.textContent = "MQTT.js did not load. Check the internet connection and reload the page.";
      setBrokerStatus("offline", "Library error");
      showToast("MQTT.js failed to load.", "error");
      return;
    }
    if (!validateConfiguration()) {
      E.connectionMessage.textContent = "The fixed connection configuration is incomplete.";
      setBrokerStatus("offline", "Config error");
      return;
    }

    if (mqttClient) {
      try { mqttClient.end(true); } catch (error) { console.warn(error); }
      mqttClient = null;
    }

    setBrokerStatus("connecting", "Connecting");
    E.connectionMessage.textContent = "Connecting securely to HiveMQ Cloud…";

    const clientId = `dashboard_${CONFIG.APP.DEVICE_ID}_${Math.random().toString(16).slice(2, 10)}`;
    mqttClient = window.mqtt.connect(websocketUrl, {
      clientId,
      username: CONFIG.MQTT.USERNAME,
      password: CONFIG.MQTT.PASSWORD,
      clean: true,
      keepalive: CONFIG.MQTT.KEEP_ALIVE_SECONDS,
      reconnectPeriod: CONFIG.MQTT.RECONNECT_PERIOD_MS,
      connectTimeout: CONFIG.MQTT.CONNECT_TIMEOUT_MS,
      protocolVersion: CONFIG.MQTT.PROTOCOL_VERSION,
      resubscribe: true
    });

    mqttClient.on("connect", () => {
      setBrokerStatus("online", "Connected");
      E.connectionMessage.textContent = "Broker connected. Subscribing to device topics…";
      mqttClient.subscribe(subscriptionTopics, { qos: 1 }, (error, grants) => {
        if (error) {
          E.connectionMessage.textContent = `Subscription failed: ${error.message}`;
          addEvent(`Subscription failed: ${error.message}`, "error");
          showToast("Connected, but topic subscription failed.", "error");
          return;
        }
        const grantedCount = Array.isArray(grants) ? grants.length : subscriptionTopics.length;
        E.connectionMessage.textContent = `Connected and subscribed to ${grantedCount} topics.`;
        addEvent("Dashboard connected to HiveMQ Cloud.", "success");
        showToast("Dashboard connected successfully.");
      });
    });

    mqttClient.on("message", processMessage);
    mqttClient.on("reconnect", () => {
      if (!intentionallyDisconnected) {
        setBrokerStatus("connecting", "Reconnecting");
        E.connectionMessage.textContent = "Connection lost. Reconnecting automatically…";
      }
    });
    mqttClient.on("offline", () => { if (!intentionallyDisconnected) setBrokerStatus("offline", "Offline"); });
    mqttClient.on("close", () => { if (!intentionallyDisconnected && !demoTimer) setBrokerStatus("offline", "Offline"); });
    mqttClient.on("error", (error) => {
      E.connectionMessage.textContent = `MQTT error: ${error.message || "connection failed"}`;
      addEvent(`MQTT error: ${error.message || "connection failed"}`, "error");
    });
  }

  function publishCommand(type, payload, pendingDescription) {
    if (demoTimer) {
      applyDemoCommand(type, payload);
      return true;
    }
    if (!mqttClient?.connected) {
      showToast("The dashboard is not connected to HiveMQ Cloud.", "warning");
      E.settingsDialog.showModal();
      return false;
    }

    const topic = commandTopics[type];
    if (!topic) {
      showToast("Unknown command topic.", "error");
      return false;
    }

    mqttClient.publish(topic, JSON.stringify(payload), { qos: 1, retain: false }, (error) => {
      if (error) {
        setCommandFeedback("error", `Command failed: ${error.message}`);
        addEvent(`Command failed: ${error.message}`, "error");
        showToast(`Command failed: ${error.message}`, "error");
        return;
      }
      setCommandFeedback("pending", pendingDescription);
      addEvent(`Command published to ${topic}.`, "info");
    });
    return true;
  }

  function commandPayload(extra = {}) {
    return {
      ...extra,
      source: "dashboard",
      requestId: window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      ts: new Date().toISOString()
    };
  }

  function setMode(mode) {
    const normalized = mode === "manual" ? "manual" : "auto";
    const payload = commandPayload({ mode: normalized });
    if (publishCommand("mode", payload, `${normalized} mode sent to HiveMQ. Waiting for ESP32 confirmation…`)) {
      syncGroup("last-command", `${normalized} mode`);
      beginConfirmation({ type: "mode", value: normalized });
      renderState({ mode: normalized }, "local");
    }
  }

  function sendThreshold(value) {
    const threshold = Math.round(clamp(value, thresholdLimits.min, thresholdLimits.max, CONFIG.APP.DEFAULT_THRESHOLD));
    const payload = commandPayload({ threshold });
    if (publishCommand("config", payload, `${threshold}% threshold sent to HiveMQ. Waiting for ESP32 confirmation…`)) {
      syncGroup("last-command", `Threshold ${threshold}%`);
      beginConfirmation({ type: "threshold", value: threshold });
      renderState({ threshold }, "local");
    }
  }

  function setDuration(value) {
    const duration = Math.round(clamp(value, 1, CONFIG.APP.MAX_WATERING_SECONDS, CONFIG.APP.DEFAULT_WATERING_SECONDS));
    E.durationInput.value = duration;
    return duration;
  }

  function startCommandProgress(durationSec) {
    if (commandTimer) clearInterval(commandTimer);
    E.commandProgress.classList.remove("hidden");
    E.commandProgressText.textContent = "Manual watering command sent";
    const startedAt = Date.now();
    const durationMs = durationSec * 1000;

    const update = () => {
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, durationMs - elapsed);
      E.commandCountdown.textContent = `${Math.ceil(remaining / 1000)}s`;
      E.progressBar.style.width = `${Math.min(100, (elapsed / durationMs) * 100)}%`;
      if (remaining <= 0) {
        clearInterval(commandTimer);
        commandTimer = null;
        E.commandProgressText.textContent = "Requested duration completed";
        E.commandCountdown.textContent = "";
        E.progressBar.style.width = "100%";
        window.setTimeout(() => E.commandProgress.classList.add("hidden"), 1800);
      }
    };
    update();
    commandTimer = setInterval(update, 200);
  }

  function waterNow() {
    if (Date.now() < commandCooldownUntil) {
      showToast(`Please wait ${Math.ceil((commandCooldownUntil - Date.now()) / 1000)}s before another watering command.`, "warning");
      return;
    }

    const durationSec = setDuration(E.durationInput.value);
    const confirmed = window.confirm(`Run the water pump for ${durationSec} second${durationSec === 1 ? "" : "s"}?`);
    if (!confirmed) return;

    const payload = commandPayload({ action: "water", durationSec });
    if (!publishCommand("pump", payload, `${durationSec}-second watering command sent. Waiting for ESP32 pump confirmation…`)) return;

    syncGroup("last-command", `Water ${durationSec}s`);
    beginConfirmation({ type: "water", value: durationSec });
    commandCooldownUntil = Date.now() + CONFIG.APP.COMMAND_COOLDOWN_MS;
    E.waterNowBtn.disabled = true;
    startCommandProgress(durationSec);
    window.setTimeout(() => { E.waterNowBtn.disabled = false; }, CONFIG.APP.COMMAND_COOLDOWN_MS);
  }

  function stopPump() {
    const payload = commandPayload({ action: "stop", durationSec: 0 });
    if (publishCommand("pump", payload, "Stop command sent. Waiting for ESP32 confirmation…")) {
      syncGroup("last-command", "Stop pump");
      beginConfirmation({ type: "stop", value: 0 });
      if (commandTimer) clearInterval(commandTimer);
      commandTimer = null;
      E.commandProgress.classList.add("hidden");
      renderState({ pump: "off" }, "local");
    }
  }

  function applyDemoCommand(type, payload) {
    if (type === "mode") {
      renderState({ mode: payload.mode }, "demo");
      setCommandFeedback("success", `Demo confirmed ${payload.mode} mode.`);
      addEvent(`Demo mode changed to ${payload.mode}.`, "info");
    } else if (type === "config") {
      renderState({ threshold: payload.threshold }, "demo");
      setCommandFeedback("success", `Demo confirmed the ${payload.threshold}% threshold.`);
      addEvent(`Demo threshold set to ${payload.threshold}%.`, "info");
    } else if (type === "pump") {
      if (payload.action === "stop") {
        renderState({ pump: "off" }, "demo");
        setCommandFeedback("success", "Demo pump stopped.");
        addEvent("Demo pump stopped.", "warning");
        return;
      }
      renderState({ pump: "on" }, "demo");
      setCommandFeedback("success", `Demo pump started for ${payload.durationSec} seconds.`);
      addEvent(`Demo watering started for ${payload.durationSec}s.`, "success");
      window.setTimeout(() => {
        if (!demoTimer) return;
        renderState({ pump: "off", lastWatering: new Date().toISOString() }, "demo");
        addEvent("Demo watering completed.", "success");
      }, payload.durationSec * 1000);
    }
  }

  function startDemoMode() {
    disconnectBroker({ log: false, stopDemo: true });
    intentionallyDisconnected = true;
    setBrokerStatus("demo", "Demo");
    setDeviceStatus("demo", "Simulated");
    E.connectionMessage.textContent = "Demo mode is running without a broker connection.";
    addEvent("Demo mode started.", "success");
    E.settingsDialog.close();

    let moisture = 54;
    demoTimer = window.setInterval(() => {
      moisture += (Math.random() - 0.56) * 2.4;
      if (String(state.pump).toLowerCase() === "on") moisture += 2.8;
      moisture = Math.max(17, Math.min(79, moisture));
      const telemetry = {
        moisturePct: Number(moisture.toFixed(1)),
        pump: state.pump,
        mode: state.mode,
        threshold: state.threshold,
        lastWatering: state.lastWatering,
        cycle: moisture <= state.threshold ? 1 : 0
      };
      markDeviceMessage();
      renderState(telemetry, "demo");
    }, 3000);
  }

  function stopDemoMode(updateStatuses = true) {
    if (demoTimer) clearInterval(demoTimer);
    demoTimer = null;
    if (updateStatuses) {
      setBrokerStatus("offline", "Offline");
      setDeviceStatus("offline", "Offline");
    }
  }

  function updateClock() {
    const now = new Date();
    E.currentDate.textContent = now.toLocaleDateString([], { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    E.currentTime.textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function weatherLabel(code) {
    if (code === 0) return { icon: "☀️", text: "Clear sky" };
    if ([1, 2].includes(code)) return { icon: "🌤️", text: "Partly cloudy" };
    if (code === 3) return { icon: "☁️", text: "Cloudy" };
    if ([45, 48].includes(code)) return { icon: "🌫️", text: "Fog" };
    if ([51, 53, 55, 56, 57].includes(code)) return { icon: "🌦️", text: "Drizzle" };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { icon: "🌧️", text: "Rain" };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { icon: "🌨️", text: "Snow" };
    if ([95, 96, 99].includes(code)) return { icon: "⛈️", text: "Thunderstorm" };
    return { icon: "🌡️", text: "Local weather" };
  }

  async function fetchWeather(latitude, longitude) {
    try {
      E.weatherDescription.textContent = "Loading weather…";
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", latitude.toFixed(5));
      url.searchParams.set("longitude", longitude.toFixed(5));
      url.searchParams.set("current", "temperature_2m,weather_code");
      url.searchParams.set("temperature_unit", "celsius");
      url.searchParams.set("timezone", "auto");

      const response = await fetch(url.toString(), { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      const temperature = Number(data?.current?.temperature_2m);
      const code = Number(data?.current?.weather_code);
      if (!Number.isFinite(temperature)) throw new Error("No temperature returned");

      const weather = weatherLabel(code);
      E.weatherIcon.textContent = weather.icon;
      E.weatherTemperature.textContent = `${Math.round(temperature)}°C`;
      E.weatherDescription.textContent = weather.text;
    } catch (error) {
      console.warn("Weather error:", error);
      E.weatherIcon.textContent = "🌡️";
      E.weatherTemperature.textContent = "--°C";
      E.weatherDescription.textContent = "Weather unavailable";
    }
  }

  function startWeather() {
    if (!CONFIG.WEATHER?.ENABLED) {
      E.weatherChip.classList.add("hidden");
      return;
    }
    if (!navigator.geolocation) {
      E.weatherDescription.textContent = "Location unsupported";
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        weatherCoordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        fetchWeather(weatherCoordinates.latitude, weatherCoordinates.longitude);
        if (weatherTimer) clearInterval(weatherTimer);
        weatherTimer = window.setInterval(() => {
          if (weatherCoordinates) fetchWeather(weatherCoordinates.latitude, weatherCoordinates.longitude);
        }, CONFIG.WEATHER.REFRESH_MINUTES * 60 * 1000);
      },
      () => {
        E.weatherIcon.textContent = "🌡️";
        E.weatherTemperature.textContent = "--°C";
        E.weatherDescription.textContent = "Allow location for weather";
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 15 * 60 * 1000 }
    );
  }

  function fillConnectionDialog() {
    E.configUrl.value = websocketUrl;
    E.configUsername.value = CONFIG.MQTT.USERNAME;
    E.configPassword.value = CONFIG.MQTT.PASSWORD;
    E.configDeviceId.value = CONFIG.APP.DEVICE_ID;
    E.topicTelemetry.textContent = CONFIG.TOPICS.TELEMETRY;
    E.topicState.textContent = CONFIG.TOPICS.STATE;
    E.topicEvents.textContent = CONFIG.TOPICS.EVENTS;
    E.topicStatus.textContent = CONFIG.TOPICS.STATUS;
    E.topicPump.textContent = CONFIG.TOPICS.CMD_PUMP;
    E.topicMode.textContent = CONFIG.TOPICS.CMD_MODE;
    E.topicConfig.textContent = CONFIG.TOPICS.CMD_CONFIG;
  }

  function initialize() {
    E.deviceIdValue.textContent = CONFIG.APP.DEVICE_ID;
    E.thresholdInput.value = CONFIG.APP.DEFAULT_THRESHOLD;
    E.thresholdOutput.textContent = `${CONFIG.APP.DEFAULT_THRESHOLD}%`;
    setDuration(CONFIG.APP.DEFAULT_WATERING_SECONDS);
    fillConnectionDialog();
    renderState({}, "initial");
    updateClock();
    clockTimer = window.setInterval(updateClock, 1000);
    startWeather();
    staleTimer = window.setInterval(checkDeviceFreshness, 1000);
    window.setTimeout(connectBroker, 250);
  }

  E.settingsBtn.addEventListener("click", () => E.settingsDialog.showModal());
  E.closeSettingsBtn.addEventListener("click", () => E.settingsDialog.close());
  E.dismissAlertBtn.addEventListener("click", hideAlert);
  E.reconnectBtn.addEventListener("click", connectBroker);
  E.disconnectBtn.addEventListener("click", () => disconnectBroker());
  E.demoModeBtn.addEventListener("click", startDemoMode);

  E.autoModeBtn.addEventListener("click", () => setMode("auto"));
  E.manualModeBtn.addEventListener("click", () => setMode("manual"));
  E.thresholdInput.addEventListener("input", () => { E.thresholdOutput.textContent = `${E.thresholdInput.value}%`; });
  E.thresholdInput.addEventListener("change", () => sendThreshold(E.thresholdInput.value));
  E.durationMinusBtn.addEventListener("click", () => setDuration(Number(E.durationInput.value) - 1));
  E.durationPlusBtn.addEventListener("click", () => setDuration(Number(E.durationInput.value) + 1));
  E.durationInput.addEventListener("input", () => setDuration(E.durationInput.value));
  E.durationInput.addEventListener("change", () => setDuration(E.durationInput.value));
  E.waterNowBtn.addEventListener("click", waterNow);
  E.stopPumpBtn.addEventListener("click", stopPump);
  E.stopAutoBtn.addEventListener("click", stopPump);

  E.exportEventsBtn.addEventListener("click", exportEventsCsv);

  window.addEventListener("beforeunload", () => {
    if (staleTimer) clearInterval(staleTimer);
    if (clockTimer) clearInterval(clockTimer);
    if (weatherTimer) clearInterval(weatherTimer);
    if (commandTimer) clearInterval(commandTimer);
    if (confirmationTimer) clearTimeout(confirmationTimer);
    if (mqttClient) mqttClient.end(true);
  });

  initialize();
})();