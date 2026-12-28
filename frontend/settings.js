(() => {
  "use strict";

  const el = {
    themeLightBtn: document.getElementById("themeLightBtn"),
    themeDarkBtn: document.getElementById("themeDarkBtn"),
    weeklyOffsSetting: document.getElementById("weeklyOffsSetting"),
    unitCBtn: document.getElementById("unitCBtn"),
    unitFBtn: document.getElementById("unitFBtn"),
    enableNotifBtn: document.getElementById("enableNotifBtn"),
    gatewayStatusBadge: document.getElementById("gatewayStatusBadge"),
    gatewayStatusDesc: document.getElementById("gatewayStatusDesc"),
    syncStatusText: document.getElementById("syncStatusText"),
    syncForm: document.getElementById("syncSettingsForm"),
    apiBase: document.getElementById("settingsApiBase"),
    workspace: document.getElementById("settingsWorkspace"),
    syncEnabled: document.getElementById("settingsSyncEnabled"),
    testApiBtn: document.getElementById("testApiBtn"),
    localNotesCount: document.getElementById("localNotesCount"),
    exportBtn: document.getElementById("settingsExportBtn"),
    clearNotesBtn: document.getElementById("clearNotesBtn"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;
  let clearConfirm = false;

  function init() {
    syncThemeButtons();
    syncSkyButtons();
    syncUnitButtons();
    loadWeeklyOffs();
    loadSyncSettings();
    updateNotesCount();

    window.addEventListener("app:themechange", syncThemeButtons);
    window.addEventListener("app:skychange", syncSkyButtons);

    document.querySelectorAll("[data-sky-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.skyBtn;
        const resolved = window.AppShell.applySkyBackground(mode, true);
        syncSkyButtons();
        showToast(mode === "auto" ? `Sky set to Auto (${resolved})` : `Sky preview: ${mode}`);
      });
    });

    el.themeLightBtn.addEventListener("click", () => {
      window.AppShell.applyTheme("light", true);
      showToast("Switched to light mode");
    });

    el.themeDarkBtn.addEventListener("click", () => {
      window.AppShell.applyTheme("dark", true);
      showToast("Switched to dark mode");
    });

    el.weeklyOffsSetting.addEventListener("change", () => {
      try {
        localStorage.setItem(window.AppShell.STORAGE_KEYS.showWeeklyOffs, String(el.weeklyOffsSetting.checked));
      } catch {
        // ignore
      }
      showToast("Calendar preference saved");
    });

    el.unitCBtn.addEventListener("click", () => setUnit("C"));
    el.unitFBtn.addEventListener("click", () => setUnit("F"));
    syncNotifButton();
    el.enableNotifBtn.addEventListener("click", requestNotifPermission);
    checkGatewayStatus();

    el.syncForm.addEventListener("submit", saveSyncSettings);
    el.testApiBtn.addEventListener("click", testApiConnection);
    el.exportBtn.addEventListener("click", exportNotes);
    el.clearNotesBtn.addEventListener("click", clearLocalNotes);
  }

  function syncThemeButtons() {
    const isDark = window.AppShell.getTheme() === "dark";
    el.themeLightBtn.classList.toggle("active", !isDark);
    el.themeDarkBtn.classList.toggle("active", isDark);
  }

  function syncSkyButtons() {
    const mode = window.AppShell.getSkyMode();
    document.querySelectorAll("[data-sky-btn]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.skyBtn === mode);
    });
  }

  function syncUnitButtons() {
    let unit = "C";
    try {
      const saved = localStorage.getItem(window.AppShell.STORAGE_KEYS.weatherUnit);
      if (saved === "F") unit = "F";
    } catch {
      // ignore
    }
    el.unitCBtn.classList.toggle("active", unit === "C");
    el.unitFBtn.classList.toggle("active", unit === "F");
  }

  function syncNotifButton() {
    if (!("Notification" in window)) {
      el.enableNotifBtn.textContent = "Unsupported";
      el.enableNotifBtn.disabled = true;
      return;
    }
    if (Notification.permission === "granted") {
      el.enableNotifBtn.textContent = "Alerts enabled";
    } else if (Notification.permission === "denied") {
      el.enableNotifBtn.textContent = "Blocked in browser";
    } else {
      el.enableNotifBtn.textContent = "Enable alerts";
    }
  }

  async function requestNotifPermission() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification("Gridday alerts active", {
        body: "You will receive calendar note and weather reminders here."
      });
      showToast("Test notification sent");
      return;
    }
    const perm = await Notification.requestPermission();
    syncNotifButton();
    showToast(perm === "granted" ? "Browser alerts enabled" : "Notification permission not granted");
  }

  async function checkGatewayStatus() {
    const apiBase = (el.apiBase.value || "http://localhost:8080").trim().replace(/\/+$/, "");
    try {
      const res = await fetch(`${apiBase}/api/reminders/status`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.autoDeliveryReady) {
        const channel = data.whatsappConfigured ? "WhatsApp" : "SMS";
        el.gatewayStatusBadge.textContent = `${channel} active`;
        el.gatewayStatusDesc.textContent = `Auto-sending daily via Twilio (${data.timezone})`;
      } else {
        el.gatewayStatusBadge.textContent = "Needs Twilio env";
        el.gatewayStatusDesc.textContent = "Scheduler ready — set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER";
      }
    } catch {
      el.gatewayStatusBadge.textContent = "API offline";
      el.gatewayStatusDesc.textContent = "Start the backend API with npm run dev to enable automatic scheduling";
    }
  }

  function setUnit(unit) {
    try {
      localStorage.setItem(window.AppShell.STORAGE_KEYS.weatherUnit, unit);
    } catch {
      // ignore
    }
    syncUnitButtons();
    showToast(`Weather unit set to °${unit}`);
  }

  function loadWeeklyOffs() {
    try {
      const saved = localStorage.getItem(window.AppShell.STORAGE_KEYS.showWeeklyOffs);
      el.weeklyOffsSetting.checked = saved === null ? true : saved === "true";
    } catch {
      el.weeklyOffsSetting.checked = true;
    }
  }

  function loadSyncSettings() {
    try {
      const raw = localStorage.getItem(window.AppShell.STORAGE_KEYS.syncSettings);
      const parsed = raw ? JSON.parse(raw) : {};
      el.apiBase.value = parsed.apiBase || "http://localhost:8080";
      el.workspace.value = parsed.workspace || "";
      el.syncEnabled.checked = Boolean(parsed.syncEnabled);
      el.syncStatusText.textContent = parsed.syncEnabled && parsed.workspace
        ? `Sync · ${parsed.workspace}`
        : "Guest mode";
    } catch {
      el.apiBase.value = "http://localhost:8080";
    }
  }

  function saveSyncSettings(e) {
    e.preventDefault();
    const apiBase = (el.apiBase.value || "http://localhost:8080").trim().replace(/\/+$/, "");
    const workspace = el.workspace.value.trim();
    const syncEnabled = el.syncEnabled.checked;

    if (syncEnabled && !/^[A-Za-z0-9_-]{1,100}$/.test(workspace)) {
      showToast("Enter a valid workspace key first");
      return;
    }

    try {
      localStorage.setItem(
        window.AppShell.STORAGE_KEYS.syncSettings,
        JSON.stringify({ apiBase, workspace, syncEnabled })
      );
      el.syncStatusText.textContent = syncEnabled ? `Sync · ${workspace}` : "Guest mode";
      showToast("Sync settings saved");
    } catch {
      showToast("Unable to save settings");
    }
  }

  async function testApiConnection() {
    const apiBase = (el.apiBase.value || "http://localhost:8080").trim().replace(/\/+$/, "");
    try {
      const res = await fetch(`${apiBase}/api/health`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === "ok") {
        el.syncStatusText.textContent = "API online";
        showToast("Connected to backend API");
      } else {
        el.syncStatusText.textContent = "API error";
        showToast(`API responded with ${res.status}`);
      }
    } catch {
      el.syncStatusText.textContent = "API offline";
      showToast(`Unreachable at ${apiBase}`);
    }
  }

  function getNotesMap() {
    try {
      return JSON.parse(localStorage.getItem(window.AppShell.STORAGE_KEYS.guestNotes) || "{}");
    } catch {
      return {};
    }
  }

  function updateNotesCount() {
    const count = Object.keys(getNotesMap()).length;
    el.localNotesCount.textContent = `${count} note${count === 1 ? "" : "s"}`;
  }

  function exportNotes() {
    const notes = Object.entries(getNotesMap())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({ date, content: val.content, updatedAt: val.updatedAt || null }));
    const payload = {
      app: "gridday",
      year: 2027,
      region: "IN-AP",
      workspace: "guest",
      exportedAt: new Date().toISOString(),
      notes
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gridday-notes-guest.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${notes.length} note${notes.length === 1 ? "" : "s"}`);
  }

  function clearLocalNotes() {
    if (!clearConfirm) {
      clearConfirm = true;
      el.clearNotesBtn.textContent = "Confirm clear";
      setTimeout(() => {
        clearConfirm = false;
        el.clearNotesBtn.textContent = "Clear notes";
      }, 4000);
      return;
    }
    clearConfirm = false;
    el.clearNotesBtn.textContent = "Clear notes";
    try {
      localStorage.removeItem(window.AppShell.STORAGE_KEYS.guestNotes);
    } catch {
      // ignore
    }
    updateNotesCount();
    showToast("Local notes cleared");
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2400);
  }

  init();
})();
