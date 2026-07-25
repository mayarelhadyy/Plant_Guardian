(() => {
  "use strict";

  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const installDismissKey = "plant-guardian-install-hint-dismissed";
  let deferredInstallPrompt = null;
  let refreshing = false;
  const hadControllerAtLoad = Boolean(navigator.serviceWorker?.controller);

  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer") || document.getElementById("aiToastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4500);
  }

  function dismissInstallBanner() {
    document.querySelector(".pwa-install-banner")?.remove();
    try { localStorage.setItem(installDismissKey, "1"); } catch (_) {}
  }

  function createInstallBanner({ ios = false } = {}) {
    if (isStandalone() || document.querySelector(".pwa-install-banner")) return;
    try {
      if (localStorage.getItem(installDismissKey) === "1") return;
    } catch (_) {}

    const banner = document.createElement("aside");
    banner.className = "pwa-install-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Install Plant Guardian");
    banner.innerHTML = `
      <img src="assets/plant-guardian-mark-128.png" alt="" width="52" height="52">
      <div class="pwa-install-copy">
        <strong>Install Plant Guardian</strong>
        <span>${ios ? "Tap Share, then Add to Home Screen to open it like an iPhone app." : "Add the dashboard to your home screen for fast full-screen access."}</span>
      </div>
      <div class="pwa-install-actions">
        ${ios ? "" : '<button type="button" class="pwa-install-primary">Install</button>'}
        <button type="button" class="pwa-install-close" aria-label="Dismiss install tip">✕</button>
      </div>`;

    banner.querySelector(".pwa-install-close")?.addEventListener("click", dismissInstallBanner);
    banner.querySelector(".pwa-install-primary")?.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      dismissInstallBanner();
    });
    document.body.appendChild(banner);
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || location.protocol === "file:") return;

    navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
      .then((registration) => {
        window.setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") registration.update().catch(() => {});
        });

        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }

        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              worker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
      })
      .catch((error) => console.warn("Plant Guardian service worker registration failed:", error));

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadControllerAtLoad || refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }

  function setupConnectionRecovery() {
    const disconnectButton = document.getElementById("disconnectBtn");
    const reconnectButton = document.getElementById("reconnectBtn");
    const brokerStatus = document.getElementById("brokerStatus");

    disconnectButton?.addEventListener("click", () => sessionStorage.setItem("plant-guardian-user-disconnected", "1"));
    reconnectButton?.addEventListener("click", () => sessionStorage.removeItem("plant-guardian-user-disconnected"));

    const recover = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine || !reconnectButton || !brokerStatus) return;
      if (sessionStorage.getItem("plant-guardian-user-disconnected") === "1") return;
      const offline = brokerStatus.classList.contains("offline") || brokerStatus.classList.contains("connecting");
      if (offline) window.setTimeout(() => reconnectButton.click(), 450);
    };

    window.addEventListener("online", recover);
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) recover();
    });
    document.addEventListener("visibilitychange", recover);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    window.setTimeout(() => createInstallBanner({ ios: false }), 1200);
  });

  window.addEventListener("appinstalled", () => {
    dismissInstallBanner();
    showToast("Plant Guardian was added to your home screen.", "success");
  });

  document.documentElement.classList.toggle("pwa-standalone", isStandalone());
  registerServiceWorker();
  setupConnectionRecovery();

  if (isIOS() && !isStandalone()) {
    window.setTimeout(() => createInstallBanner({ ios: true }), 1800);
  }

  window.PlantGuardianPWA = Object.freeze({
    isStandalone,
    showInstallHelp: () => createInstallBanner({ ios: isIOS() })
  });
})();
