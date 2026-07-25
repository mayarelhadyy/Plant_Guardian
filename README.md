# Plant Guardian Dashboard v4.0

A simplified MQTT dashboard for the Plant Guardian smart irrigation system.

## What changed

- Renamed from **Plant Guardian AI** to **Plant Guardian**.
- Removed Moisture History chart.
- Removed Raw ADC, Wi-Fi signal, data freshness, MQTT Activity, Live Topic Monitor, and ESP32 uptime.
- Removed the INNOVATRONICS / IEEE footer line.
- Added local date and time at the top.
- Added optional outdoor temperature using browser geolocation and Open-Meteo.
- Added clear command feedback and ESP32 state confirmation.

## Run

```bash
cd plant_guardian_dashboard_simple_final
python3 -m http.server 8080
```

Open:

```text
http://localhost:8080
```

The dashboard connects to HiveMQ automatically.

## Weather

The browser asks for location permission so it can request current outdoor temperature from Open-Meteo. If permission is denied or the API is unreachable, the dashboard continues to work normally and displays `Weather unavailable`.

## Real control behavior

### Moisture threshold

Releasing the threshold slider publishes an integer threshold to:

```text
plant_guardian/plant-01/cmd/config
```

Example:

```json
{"threshold":35,"source":"dashboard","requestId":"...","ts":"..."}
```

### Manual watering duration

The selected duration is included when **Water Now** is pressed and is published to:

```text
plant_guardian/plant-01/cmd/pump
```

Example:

```json
{"action":"water","durationSec":5,"source":"dashboard","requestId":"...","ts":"..."}
```

The dashboard shows the command as sent after HiveMQ accepts it, then waits for a state or telemetry message from the ESP32 to confirm the action.

## Security

The HiveMQ credential is stored in `config.js` as requested. Anyone with access to the dashboard files can read it. Keep the dashboard private/local and do not commit the real credential to a public repository.
