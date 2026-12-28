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
            phone: typeof parsed.phone === "string" ? parsed.phone.trim() : "",
            bio: typeof parsed.bio === "string" ? parsed.bio.trim() : ""
          };
        }
      }
    } catch {
      // ignore corrupted profile
    }
    return { name: "", role: "", location: "", email: "", phone: "", bio: "" };
  }

  function saveProfile(profile) {
    const clean = {
      name: (profile.name || "").trim().slice(0, 60),
      role: (profile.role || "").trim().slice(0, 80),
      location: (profile.location || "").trim().slice(0, 80),
      email: (profile.email || "").trim().slice(0, 120),
      phone: (profile.phone || "").trim().slice(0, 24),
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

  const SKY_SCENES = {
    morning: `
      <svg class="sky-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="gm-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c9e4f6"/>
            <stop offset="52%" stop-color="#f7e6c4"/>
            <stop offset="100%" stop-color="#f8f2e4"/>
          </linearGradient>
          <radialGradient id="gm-sun" cx="84%" cy="18%" r="36%">
            <stop offset="0%" stop-color="#ffe89c" stop-opacity="0.95"/>
            <stop offset="35%" stop-color="#f7c86b" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#f7c86b" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#gm-sky)"/>
        <rect width="1440" height="900" fill="url(#gm-sun)"/>
        <circle cx="1210" cy="162" r="56" fill="#fff1bf" opacity="0.92"/>
        <circle cx="1210" cy="162" r="88" fill="#ffd97d" opacity="0.28"/>
        <path d="M180 210c0-22 18-40 40-40 6-18 23-31 44-31 24 0 44 19 46 43 16 4 28 19 28 36 0 21-17 38-38 38H218c-21 0-38-17-38-38z" fill="#ffffff" opacity="0.58"/>
        <path d="M560 150c0-16 13-29 29-29 5-14 18-23 33-23 18 0 33 14 35 32 12 3 21 14 21 27 0 15-12 28-28 28h-62c-15 0-28-13-28-28z" fill="#ffffff" opacity="0.48"/>
        <path d="M0 780 Q360 700 720 755 T1440 720 L1440 900 L0 900 Z" fill="#eedbb8" opacity="0.55"/>
        <path d="M0 830 Q420 765 900 815 T1440 785 L1440 900 L0 900 Z" fill="#e6cfa4" opacity="0.48"/>
      </svg>`,
    afternoon: `
      <svg class="sky-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ga-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#b9daf4"/>
            <stop offset="55%" stop-color="#e3f0fa"/>
            <stop offset="100%" stop-color="#f7f4ee"/>
          </linearGradient>
          <radialGradient id="ga-sun" cx="76%" cy="11%" r="34%">
            <stop offset="0%" stop-color="#fff4c4" stop-opacity="0.92"/>
            <stop offset="38%" stop-color="#fde38a" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#fde38a" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#ga-sky)"/>
        <rect width="1440" height="900" fill="url(#ga-sun)"/>
        <circle cx="1095" cy="100" r="46" fill="#fff8d6" opacity="0.94"/>
        <path d="M240 165c0-20 16-36 36-36 5-17 21-29 40-29 22 0 40 17 42 39 14 4 25 17 25 32 0 18-15 33-33 33h-77c-18 0-33-15-33-33z" fill="#ffffff" opacity="0.65"/>
        <path d="M720 220c0-18 14-32 32-32 5-14 19-24 35-24 19 0 35 15 37 34 12 3 22 14 22 28 0 16-13 29-29 29h-68c-16 0-29-13-29-29z" fill="#ffffff" opacity="0.52"/>
        <path d="M1220 285c0-15 12-27 27-27 4-12 15-21 29-21 16 0 29 13 30 28 11 3 19 12 19 24 0 14-11 25-25 25h-55c-14 0-25-11-25-25z" fill="#ffffff" opacity="0.46"/>
      </svg>`,
    evening: `
      <svg class="sky-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="ge-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4e4b6c"/>
            <stop offset="32%" stop-color="#b97a7e"/>
            <stop offset="68%" stop-color="#efbd95"/>
            <stop offset="100%" stop-color="#f3dfd2"/>
          </linearGradient>
          <radialGradient id="ge-sun" cx="79%" cy="46%" r="36%">
            <stop offset="0%" stop-color="#ffe0a3" stop-opacity="0.95"/>
            <stop offset="34%" stop-color="#ec9662" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#ec9662" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#ge-sky)"/>
        <rect width="1440" height="900" fill="url(#ge-sun)"/>
        <circle cx="1138" cy="410" r="64" fill="#ffe4b5" opacity="0.88"/>
        <path d="M120 340c0-18 14-32 32-32 5-14 19-24 35-24 20 0 36 16 38 35 12 3 22 14 22 27 0 16-13 28-28 28h-71c-15 0-28-13-28-28z" fill="#f7c8ae" opacity="0.34"/>
        <path d="M0 740 Q380 650 760 720 T1440 690 L1440 900 L0 900 Z" fill="#5e4356" opacity="0.28"/>
        <path d="M0 805 Q460 735 940 795 T1440 760 L1440 900 L0 900 Z" fill="#463344" opacity="0.24"/>
      </svg>`,
    night: `
      <svg class="sky-art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="gn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0d1324"/>
            <stop offset="52%" stop-color="#1b2640"/>
            <stop offset="100%" stop-color="#2c3954"/>
          </linearGradient>
          <radialGradient id="gn-moon" cx="84%" cy="18%" r="24%">
            <stop offset="0%" stop-color="#e7eefc" stop-opacity="0.38"/>
            <stop offset="48%" stop-color="#b8c9ec" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#b8c9ec" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1440" height="900" fill="url(#gn-sky)"/>
        <rect width="1440" height="900" fill="url(#gn-moon)"/>
        <g fill="#f6f1e4">
          <circle cx="180" cy="110" r="1.6" opacity="0.82"/>
          <circle cx="310" cy="195" r="1.2" opacity="0.58"/>
          <circle cx="460" cy="82" r="1.8" opacity="0.9"/>
          <circle cx="620" cy="160" r="1.1" opacity="0.5"/>
          <circle cx="780" cy="95" r="1.5" opacity="0.74"/>
          <circle cx="920" cy="210" r="1.2" opacity="0.62"/>
          <circle cx="1060" cy="120" r="1.7" opacity="0.8"/>
          <circle cx="1320" cy="240" r="1.4" opacity="0.66"/>
          <circle cx="240" cy="310" r="1.1" opacity="0.46"/>
          <circle cx="540" cy="290" r="1.3" opacity="0.54"/>
          <circle cx="880" cy="340" r="1.1" opacity="0.42"/>
          <circle cx="1290" cy="80" r="1.5" opacity="0.75"/>
          <circle cx="680" cy="60" r="1.1" opacity="0.6"/>
          <circle cx="1010" cy="68" r="1.3" opacity="0.7"/>
        </g>
        <path d="M1238 118a48 48 0 1 0 38 78 39 39 0 1 1-38-78z" fill="#f5eedc" opacity="0.92"/>
        <path d="M0 780 Q390 715 760 765 T1440 735 L1440 900 L0 900 Z" fill="#111829" opacity="0.65"/>
        <path d="M0 835 Q480 780 960 825 T1440 795 L1440 900 L0 900 Z" fill="#0b101d" opacity="0.72"/>
      </svg>`
  };

  function ensureSkyBackdrop() {
    let layer = document.getElementById("skyBackdrop");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "skyBackdrop";
      layer.className = "sky-backdrop";
      layer.setAttribute("aria-hidden", "true");
      document.body.prepend(layer);
    }
    return layer;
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

    const layer = ensureSkyBackdrop();
    if (resolved === "off") {
      layer.innerHTML = "";
    } else {
      layer.innerHTML = SKY_SCENES[resolved] || "";
    }

    document.querySelectorAll("[data-quick-sky]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.quickSky === valid);
    });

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

    const previewRow = document.createElement("div");
    previewRow.className = "sky-quick-row";
    previewRow.setAttribute("role", "group");
    previewRow.setAttribute("aria-label", "Preview sky background");
    [
      ["auto", "Auto"],
      ["morning", "AM"],
      ["evening", "Eve"],
      ["night", "Night"]
    ].forEach(([mode, label]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `sky-quick-btn${getSkyMode() === mode ? " active" : ""}`;
      b.dataset.quickSky = mode;
      b.textContent = label;
      b.title = mode === "auto" ? "Automatic by local time" : `Preview ${mode} background`;
      b.addEventListener("click", () => {
        applySkyBackground(mode, true);
        updateClock();
      });
      previewRow.appendChild(b);
    });
    clock.appendChild(previewRow);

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
