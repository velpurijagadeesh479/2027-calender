(() => {
  "use strict";

  const STORAGE_KEYS = {
    theme: "calendar_2027_theme",
    profile: "calendar_2027_profile",
    guestNotes: "calendar_2027_guest_notes",
    syncSettings: "calendar_2027_sync_settings",
    showWeeklyOffs: "calendar_2027_show_offs",
    weatherCity: "calendar_2027_weather_city",
    weatherUnit: "calendar_2027_weather_unit",
    skyMode: "calendar_2027_sky_mode"
  };

  function getProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.profile);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            name: typeof parsed.name === "string" ? parsed.name.trim() : "",
            role: typeof parsed.role === "string" ? parsed.role.trim() : "",
            location: typeof parsed.location === "string" ? parsed.location.trim() : "",
            email: typeof parsed.email === "string" ? parsed.email.trim() : "",
            bio: typeof parsed.bio === "string" ? parsed.bio.trim() : ""
          };
        }
      }
    } catch {
      // ignore corrupted profile
    }
    return { name: "", role: "", location: "", email: "", bio: "" };
  }

  function saveProfile(profile) {
    const clean = {
      name: (profile.name || "").trim().slice(0, 60),
      role: (profile.role || "").trim().slice(0, 80),
      location: (profile.location || "").trim().slice(0, 80),
      email: (profile.email || "").trim().slice(0, 120),
      bio: (profile.bio || "").trim().slice(0, 400)
    };
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(clean));
    } catch {
      // ignore storage errors
    }
    updateShellUI();
    return clean;
  }

  function getTimeOfDay(hour = new Date().getHours()) {
    if (hour >= 5 && hour < 12) return "morning";
    if (hour >= 12 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 21) return "evening";
    return "night";
  }

  function getSkyMode() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.skyMode);
      if (["auto", "morning", "afternoon", "evening", "night", "off"].includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return "auto";
  }

  function applySkyBackground(mode = getSkyMode(), persist = false) {
    const valid = ["auto", "morning", "afternoon", "evening", "night", "off"].includes(mode)
      ? mode
      : "auto";
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.skyMode, valid);
      } catch {
        // ignore
      }
    }
    const resolved = valid === "auto" ? getTimeOfDay() : valid;
    document.documentElement.dataset.sky = resolved;
    window.dispatchEvent(new CustomEvent("app:skychange", { detail: { mode: valid, sky: resolved } }));
    return resolved;
  }

  function getGreetingPrefix(hour = new Date().getHours()) {
    const tod = getTimeOfDay(hour);
    if (tod === "morning") return "Good morning";
    if (tod === "afternoon") return "Good afternoon";
    if (tod === "evening") return "Good evening";
    return "Good night";
  }

  function getGreeting(name) {
    const prefix = getGreetingPrefix();
    const cleanName = (name || "").trim();
    return cleanName ? `${prefix}, ${cleanName}` : prefix;
  }

  function getInitials(name) {
    const parts = (name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getTheme() {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist = true) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = normalized;
    const label = normalized === "dark" ? "Light mode" : "Dark mode";
    const aria = normalized === "dark" ? "Switch to light mode" : "Switch to dark mode";

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", aria);
      btn.setAttribute("title", aria);
      btn.setAttribute("aria-pressed", String(normalized === "dark"));
      const textEl = btn.querySelector("[data-theme-label]");
      if (textEl) textEl.textContent = label;
    });

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.theme, normalized);
      } catch {
        // ignore
      }
    }
    window.dispatchEvent(new CustomEvent("app:themechange", { detail: { theme: normalized } }));
  }

  function updateShellUI() {
    const profile = getProfile();
    const displayName = profile.name || "Guest user";
    const subText = profile.role || profile.location || profile.email || "Set up profile";

    const avatarEl = document.getElementById("sidebarAvatar");
    const nameEl = document.getElementById("sidebarUserName");
    const subEl = document.getElementById("sidebarUserSub");

    if (avatarEl) avatarEl.textContent = getInitials(profile.name);
    if (nameEl) nameEl.textContent = displayName;
    if (subEl) subEl.textContent = subText;

    const greetingEl = document.getElementById("greetingText");
    if (greetingEl) greetingEl.textContent = getGreeting(profile.name);

    const greetingMetaEl = document.getElementById("greetingDate");
    if (greetingMetaEl) {
      const now = new Date();
      greetingMetaEl.textContent = now.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });
    }

    const setupLink = document.getElementById("greetingProfileLink");
    if (setupLink) {
      setupLink.classList.toggle("hidden", Boolean(profile.name));
    }
  }

  function initMobileDrawer() {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    const openBtn = document.getElementById("mobileMenuBtn");
    const closeBtn = document.getElementById("sidebarCloseBtn");
    if (!sidebar || !backdrop || !openBtn) return;

    function open() {
      sidebar.classList.add("open");
      backdrop.classList.remove("hidden");
      requestAnimationFrame(() => backdrop.classList.add("open"));
    }

    function close() {
      sidebar.classList.remove("open");
      backdrop.classList.remove("open");
      setTimeout(() => backdrop.classList.add("hidden"), 200);
    }

    openBtn.addEventListener("click", open);
    backdrop.addEventListener("click", close);
    if (closeBtn) closeBtn.addEventListener("click", close);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && sidebar.classList.contains("open")) close();
    });
  }

  function formatLiveTime(now = new Date()) {
    return now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });
  }

  function updateClock() {
    const now = new Date();
    const clockTimeEl = document.getElementById("sidebarClockTime");
    const clockDateEl = document.getElementById("sidebarClockDate");
    const clockPeriodEl = document.getElementById("sidebarClockPeriod");
    if (clockTimeEl) clockTimeEl.textContent = formatLiveTime(now);
    if (clockDateEl) {
      clockDateEl.textContent = now.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    }
    if (clockPeriodEl) {
      const sky = document.documentElement.dataset.sky || getTimeOfDay(now.getHours());
      const labels = {
        morning: "Morning sky",
        afternoon: "Afternoon sky",
        evening: "Evening sky",
        night: "Night sky",
        off: "Plain theme"
      };
      clockPeriodEl.textContent = labels[sky] || "Auto sky";
    }
  }

  function ensureSidebarClock() {
    if (document.getElementById("sidebarClock")) return;
    const brand = document.querySelector(".sidebar .sidebar-brand");
    if (!brand) return;
    const clock = document.createElement("div");
    clock.id = "sidebarClock";
    clock.className = "sidebar-clock";
    clock.setAttribute("aria-label", "Current local time");
    const timeEl = document.createElement("span");
    timeEl.id = "sidebarClockTime";
    timeEl.className = "sidebar-clock-time";
    const dateEl = document.createElement("span");
    dateEl.id = "sidebarClockDate";
    dateEl.className = "sidebar-clock-date";
    const periodEl = document.createElement("span");
    periodEl.id = "sidebarClockPeriod";
    periodEl.className = "sidebar-clock-period";
    clock.appendChild(timeEl);
    clock.appendChild(dateEl);
    clock.appendChild(periodEl);
    brand.insertAdjacentElement("afterend", clock);
    updateClock();
  }

  function initShell() {
    applyTheme(getTheme(), false);
    applySkyBackground(getSkyMode(), false);
    ensureSidebarClock();

    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(getTheme() === "dark" ? "light" : "dark", true);
      });
    });

    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
        try {
          if (!localStorage.getItem(STORAGE_KEYS.theme)) {
            applyTheme(e.matches ? "dark" : "light", false);
          }
        } catch {
          // ignore
        }
      });
    }

    initMobileDrawer();
    updateShellUI();

    // Keep live clock ticking, greeting fresh, and sky aligned with time of day
    setInterval(() => {
      updateClock();
      updateShellUI();
      if (getSkyMode() === "auto") {
        const expected = getTimeOfDay();
        if (document.documentElement.dataset.sky !== expected) {
          applySkyBackground("auto", false);
        }
      }
    }, 1000);
    window.addEventListener("app:skychange", updateClock);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && getSkyMode() === "auto") {
        applySkyBackground("auto", false);
        updateClock();
        updateShellUI();
      }
    });
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEYS.profile) updateShellUI();
      if (e.key === STORAGE_KEYS.theme && e.newValue) applyTheme(e.newValue, false);
      if (e.key === STORAGE_KEYS.skyMode) applySkyBackground(e.newValue || "auto", false);
    });
  }

  window.AppShell = {
    STORAGE_KEYS,
    getProfile,
    saveProfile,
    getGreeting,
    getGreetingPrefix,
    getInitials,
    getTheme,
    applyTheme,
    getTimeOfDay,
    getSkyMode,
    applySkyBackground,
    updateShellUI,
    initShell
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initShell);
  } else {
    initShell();
  }
})();
