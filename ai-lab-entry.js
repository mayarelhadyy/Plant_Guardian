(() => {
  const tools = document.querySelector(".header-tools");
  if (!tools || document.querySelector(".ai-lab-launch")) return;
  const link = document.createElement("a");
  link.className = "ai-lab-launch";
  link.href = "ai-lab.html";
  link.setAttribute("aria-label", "Open AI Lab");
  link.innerHTML = "<span>🧠</span><strong>AI LAB</strong>";
  const settingsButton = document.getElementById("settingsBtn");
  tools.insertBefore(link, settingsButton || null);
  const style = document.createElement("style");
  style.textContent = `
    .ai-lab-launch{display:inline-flex;min-height:42px;align-items:center;gap:8px;padding:9px 13px;border:1px solid rgba(216,239,104,.25);border-radius:12px;background:linear-gradient(135deg,rgba(95,218,145,.12),rgba(216,239,104,.07));color:var(--lime);text-decoration:none;font-size:.72rem;letter-spacing:.04em;transition:.2s ease;white-space:nowrap}
    .ai-lab-launch:hover{transform:translateY(-2px);border-color:rgba(216,239,104,.48);box-shadow:0 12px 26px rgba(0,0,0,.2)}
    @media(max-width:680px){.ai-lab-launch{flex:1;justify-content:center}}
  `;
  document.head.appendChild(style);
})();
