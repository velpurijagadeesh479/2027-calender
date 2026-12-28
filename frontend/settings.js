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
    holidayWhatsappToggle: document.getElementById("holidayWhatsappToggle"),
    testHolidayWaBtn: document.getElementById("testHolidayWaBtn"),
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
    syncUnitButtons();
    loadWeeklyOffs();
    loadSyncSettings();
    updateNotesCount();

    window.addEventListener("app:themechange", syncThemeButtons);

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
    el.holidayWhatsappToggle.addEventListener("change", saveHolidayAlertPref);
    el.testHolidayWaBtn.addEventListener("click", sendTestHolidayWhatsapp);
    checkGatewayStatus();
    loadHolidayAlertPref();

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
      if (data.smsConfigured && data.whatsappConfigured) {
        el.gatewayStatusBadge.textContent = "SMS + WhatsApp";
        el.gatewayStatusDesc.textContent = `Auto-sending notes (SMS) & ${data.publicHolidayCount || 23} public holidays (WhatsApp) at 08:00 IST`;
      } else if (data.whatsappConfigured) {
        el.gatewayStatusBadge.textContent = "WhatsApp active";
        el.gatewayStatusDesc.textContent = `Auto-sending notes & public holidays via WhatsApp (${data.timezone})`;
      } else if (data.smsConfigured) {
        el.gatewayStatusBadge.textContent = "SMS active";
        el.gatewayStatusDesc.textContent = "Notes auto-send via SMS. Add TWILIO_WHATSAPP_FROM for WhatsApp public holiday alerts";
      } else {
        el.gatewayStatusBadge.textContent = "Needs Twilio env";
        el.gatewayStatusDesc.textContent = "Scheduler ready — set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, and TWILIO_WHATSAPP_FROM";
      }
    } catch {
      el.gatewayStatusBadge.textContent = "API offline";
      el.gatewayStatusDesc.textContent = "Start the backend API with npm run dev to enable automatic scheduling";
    }
  }

  function getSavedCity() {
    try {
      const raw = localStorage.getItem(window.AppShell.STORAGE_KEYS.weatherCity);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.lat === "number" && typeof parsed.lon === "number" && parsed.name) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return { name: "Vijayawada", lat: 16.5062, lon: 80.6480 };
  }

  async function loadHolidayAlertPref() {
    const ws = el.workspace.value.trim();
    const apiBase = (el.apiBase.value || "http://localhost:8080").trim().replace(/\/+$/, "");
    if (!ws) return;
    try {
      const res = await fetch(`${apiBase}/api/reminders/holiday-alerts?workspace=${encodeURIComponent(ws)}`);
      if (!res.ok) return;
      const data = await res.json();
      el.holidayWhatsappToggle.checked = Boolean(data.subscribed);
      if (data.subscribed && data.phone) {
        document.getElementById("holidayAlertDesc").textContent = data.whatsappConfigured
          ? `Active for ${data.phone} (${data.city}) — sends on all 23 public holidays at 08:00 IST`
          : `Queued for ${data.phone} (${data.city}) — set TWILIO_WHATSAPP_FROM on backend to deliver automatically`;
      }
    } catch {
      // backend offline
    }
  }

  async function saveHolidayAlertPref() {
    const enabled = el.holidayWhatsappToggle.checked;
    const ws = el.workspace.value.trim();
    const phone = window.AppShell ? window.AppShell.getProfile().phone : "";
    const apiBase = (el.apiBase.value || "http://localhost:8080").trim().replace(/\/+$/, "");
    const city = getSavedCity();

    if (!ws) {
      el.holidayWhatsappToggle.checked = false;
      showToast("Set a workspace key below first");
      return;
    }
    if (!phone) {
      el.holidayWhatsappToggle.checked = false;
      showToast("Add your mobile number in Profile first");
      return;
    }

    try {
      const res = await fetch(`${apiBase}/api/reminders/holiday-alerts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace: ws, phone, enabled, city: city.name, lat: city.lat, lon: city.lon })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
      document.getElementById("holidayAlertDesc").textContent = enabled
        ? (data.whatsappConfigured
            ? `Active for ${data.phone} (${data.city}) — sends on all 23 public holidays at 08:00 IST`
            : `Queued for ${data.phone} (${data.city}) — set TWILIO_WHATSAPP_FROM on backend to deliver automatically`)
        : "Public holiday WhatsApp alerts paused";
      showToast(enabled ? "Public holiday WhatsApp alerts enabled" : "Holiday alerts paused");
    } catch (err) {
      el.holidayWhatsappToggle.checked = !enabled;
      showToast(`Unable to save alert: ${err.message}`);
    }
  }

  async function sendTestHolidayWhatsapp() {
    const phone = window.AppShell ? window.AppShell.getProfile().phone : "";
    if (!phone) {
      showToast("Add your mobile number in Profile first");
      return;
    }
    const apiBase = (el.apiBase.value || "http://localhost:8080").trim().replace(/\/+$/, "");
    const city = getSavedCity();
    try {
      const res = await fetch(`${apiBase}/api/reminders/holiday-alerts/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, city: city.name, lat: city.lat, lon: city.lon })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`);
      if (data.delivered) {
        showToast(`Test WhatsApp sent for ${data.holidayTitle}`);
      } else {
        window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
        showToast(`Opening WhatsApp for ${data.holidayTitle}`);
      }
    } catch (err) {
      showToast(`Test failed: ${err.message}`);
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
