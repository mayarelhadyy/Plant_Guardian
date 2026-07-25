# Plant Guardian — iPhone Web App Installation

## 1. Deploy the folder over HTTPS

Upload the **contents** of this folder to a static hosting service such as Cloudflare Pages, Netlify, Vercel, or GitHub Pages. Do not open `index.html` directly from the Files app because iOS requires an HTTPS website for the installable web-app features and service worker.

The deployment root must contain:

- `index.html`
- `ai-lab.html`
- `manifest.webmanifest`
- `service-worker.js`
- `pwa-register.js`
- `icons/`
- `assets/`

## 2. Add it to the iPhone Home Screen

1. Open the deployed HTTPS link in **Safari**.
2. Tap the **Share** icon.
3. Tap **Add to Home Screen**.
4. Keep the name `Plant Guardian`.
5. Tap **Add**.

The app then opens in standalone mode with its own icon and without the normal Safari toolbar.

## 3. First launch

- Keep the iPhone connected to Wi-Fi or mobile data.
- Allow location access only when outdoor temperature is desired.
- The dashboard connects automatically to HiveMQ Cloud using the existing configuration.
- The ESP32 and iPhone do not need to use the same Wi-Fi network. Both only need internet access.

## 4. Live-control requirements

The interface shell can remain installed and cached, but live functions require internet access:

- HiveMQ broker connection
- ESP32 status and telemetry
- Pump commands
- Threshold and mode commands
- Outdoor temperature

When iOS suspends the app in the background, reopening it triggers the existing automatic MQTT reconnection flow.

## 5. Deployment note

The MQTT dashboard credential is stored in browser-side JavaScript as requested. Keep its HiveMQ permission restricted to:

`plant_guardian/plant-01/#`

Do not reuse the HiveMQ account password or the ESP32 credential in public frontend code.
