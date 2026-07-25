/*
 * Plant Guardian — fixed dashboard configuration
 *
 * The dashboard connects automatically when the page opens.
 * Security note: browser-side credentials are visible to anyone who can open
 * these files. Keep this dashboard private/local and restrict the HiveMQ user
 * to plant_guardian/plant-01/# only.
 */
window.PLANT_GUARDIAN_CONFIG = Object.freeze({
  APP: Object.freeze({
    NAME: "Plant Guardian",
    VERSION: "4.0.0",
    DEVICE_ID: "plant-01",
    DEFAULT_THRESHOLD: 35,
    DEFAULT_WATERING_SECONDS: 5,
    MAX_WATERING_SECONDS: 20,
    COMMAND_COOLDOWN_MS: 10000,
    DEVICE_STALE_AFTER_MS: 20000,
    MAX_EVENT_LOGS: 100
  }),

  MQTT: Object.freeze({
    HOST: "97f8a2014c1d412e9bd39ecdd26db34d.s1.eu.hivemq.cloud",
    MQTT_TLS_PORT: 8883,
    WEBSOCKET_TLS_PORT: 8884,
    WEBSOCKET_PATH: "/mqtt",
    USERNAME: "plant_dashboard",
    PASSWORD: "123456plant",
    KEEP_ALIVE_SECONDS: 45,
    RECONNECT_PERIOD_MS: 3000,
    CONNECT_TIMEOUT_MS: 12000,
    PROTOCOL_VERSION: 4
  }),

  WEATHER: Object.freeze({
    ENABLED: true,
    REFRESH_MINUTES: 15
  }),

  TOPICS: Object.freeze({
    TELEMETRY: "plant_guardian/plant-01/telemetry",
    STATE: "plant_guardian/plant-01/state",
    EVENTS: "plant_guardian/plant-01/events",
    STATUS: "plant_guardian/plant-01/status",
    CMD_PUMP: "plant_guardian/plant-01/cmd/pump",
    CMD_MODE: "plant_guardian/plant-01/cmd/mode",
    CMD_CONFIG: "plant_guardian/plant-01/cmd/config"
  })
});
