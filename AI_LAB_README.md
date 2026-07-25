# Plant Guardian — AI Lab V4

This build fixes the plant/soil dropdown runtime and the Moisture Forecast chart.

## Reliability changes

- Plant and soil options are embedded in the HTML as a fallback.
- AI Lab JavaScript is delivered as a classic production bundle, so it works from a local file or an HTTP server.
- Storage falls back to in-memory state when browser storage is restricted.
- Forecast chart renders from the AI forecast baseline immediately, then switches to live MQTT history when available.
- The original dashboard files, MQTT configuration, topics, payloads, and ESP32 logic are unchanged.

## Recommended launch

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080/` and click **AI LAB**.
