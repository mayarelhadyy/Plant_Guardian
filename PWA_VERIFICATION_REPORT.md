# Plant Guardian Mobile PWA — Verification Report

## Result

**PASS** — the dashboard and AI Lab are ready for responsive iPhone use and Home Screen installation.

## Changes added

- Installable PWA manifest.
- iPhone Home Screen icon and Apple touch icon.
- Service worker and offline interface shell.
- Standalone iOS metadata and safe-area support.
- Responsive overrides for Dashboard and AI Lab.
- Touch-friendly controls with 48 px primary targets.
- iOS input sizing to prevent automatic Safari zoom.
- App-resume MQTT reconnection helper using the existing Reconnect button.
- Install guidance banner for iPhone Safari.
- Existing MQTT logic, topics, payloads, broker configuration, and AI engines were left unchanged.

## Core-logic integrity

The following production files are byte-identical to the verified input version:

- `app.js`
- `config.js`
- `ai-lab.bundle.js`

The seven MQTT topics remain unchanged:

- `plant_guardian/plant-01/telemetry`
- `plant_guardian/plant-01/state`
- `plant_guardian/plant-01/events`
- `plant_guardian/plant-01/status`
- `plant_guardian/plant-01/cmd/pump`
- `plant_guardian/plant-01/cmd/mode`
- `plant_guardian/plant-01/cmd/config`

## Runtime logic test

A deterministic MQTT client was used to test the complete browser flow.

Verified outbound commands:

- Manual mode command.
- Threshold command with value `41`.
- Water command with duration `7` seconds.
- Stop-pump command.

Verified inbound state handling:

- Broker connected.
- Device online.
- Moisture updated to `43%`.
- Threshold confirmation updated to `41%`.
- Manual mode confirmation.
- Pump-stop confirmation.

Result: **0 runtime JavaScript exceptions**.

## AI Lab test

- Plant entries: `153`.
- Soil entries: `35`.
- Forecast chart rendered.
- MQTT moisture input displayed.
- Tomato + Sandy Soil recommendation completed.
- Recommended threshold: `55%`.
- Recommended duration: `7s`.
- Retry count: `1`.

Result: **PASS**.

## Responsive viewport sweep

No horizontal overflow was detected on either page at:

- 320 px
- 375 px
- 390 px
- 414 px
- 430 px
- 768 px
- Desktop 1440 px

## PWA static validation

- Manifest JSON valid.
- Service-worker JavaScript syntax valid.
- All pre-cached local assets exist.
- Both pages register the same PWA service worker.
- Apple touch icon: 180 × 180.
- Standard icons: 192 × 192 and 512 × 512.
- Maskable icon: 512 × 512.
- No duplicate HTML IDs.
- All local file references resolve.

## External connection note

The execution environment used for packaging does not permit a live outbound DNS/WebSocket session to HiveMQ. Therefore, the end-to-end broker flow was tested with a protocol-compatible MQTT mock, while the production HiveMQ host, credentials, WebSocket port, topics, payload construction, subscriptions, and reconnection settings were preserved exactly.
