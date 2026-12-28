(() => {
  "use strict";

  const YEAR = 2027;
  const REGION = "IN-AP";
  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const MONTH_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];
  const WEEKDAYS = [
    "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"
  ];

  const STORAGE_KEYS = {
    guestNotes: "calendar_2027_guest_notes",
    syncSettings: "calendar_2027_sync_settings",
    showWeeklyOffs: "calendar_2027_show_offs"
  };

  const state = {
    month: 0,
    selectedDate: null,
    activeCategories: new Set(["national", "state", "festival", "optional"]),
    showWeeklyOffs: true,
    holidays: Array.isArray(window.HOLIDAYS_2027_IN_AP) ? [...window.HOLIDAYS_2027_IN_AP] : [],
    notes: {},
    syncEnabled: false,
    apiBase: "http://localhost:8080",
    workspace: "",
    connected: false
  };

  const el = {
    modeLabel: document.getElementById("modeLabel"),
    statusDot: document.getElementById("statusDot"),
    syncPanelBtn: document.getElementById("syncPanelBtn"),
    syncPanel: document.getElementById("syncPanel"),
    apiBaseInput: document.getElementById("apiBaseInput"),
    workspaceInput: document.getElementById("workspaceInput"),
    syncToggle: document.getElementById("syncToggle"),
    testConnectBtn: document.getElementById("testConnectBtn"),
    pushLocalBtn: document.getElementById("pushLocalBtn"),
    exportBtn: document.getElementById("exportBtn"),
    importInput: document.getElementById("importInput"),
    banner: document.getElementById("banner"),
    bannerText: document.getElementById("bannerText"),
    bannerCloseBtn: document.getElementById("bannerCloseBtn"),
    prevMonthBtn: document.getElementById("prevMonthBtn"),
    nextMonthBtn: document.getElementById("nextMonthBtn"),
    monthDisplay: document.getElementById("monthDisplay"),
    monthSelect: document.getElementById("monthSelect"),
    monthStrip: document.getElementById("monthStrip"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    showWeeklyOffs: document.getElementById("showWeeklyOffs"),
    calendarGrid: document.getElementById("calendarGrid"),
    summaryTitle: document.getElementById("summaryTitle"),
    summaryMeta: document.getElementById("summaryMeta"),
    summaryList: document.getElementById("summaryList"),
    notesMeta: document.getElementById("notesMeta"),
    notesList: document.getElementById("notesList"),
    drawerBackdrop: document.getElementById("drawerBackdrop"),
    noteDrawer: document.getElementById("noteDrawer"),
    closeDrawerBtn: document.getElementById("closeDrawerBtn"),
    drawerWeekday: document.getElementById("drawerWeekday"),
    drawerDateTitle: document.getElementById("drawerDateTitle"),
    drawerStatusChips: document.getElementById("drawerStatusChips"),
    drawerHolidays: document.getElementById("drawerHolidays"),
    noteForm: document.getElementById("noteForm"),
    noteTextarea: document.getElementById("noteTextarea"),
    charCount: document.getElementById("charCount"),
    noteMeta: document.getElementById("noteMeta"),
    saveNoteBtn: document.getElementById("saveNoteBtn"),
    deleteNoteBtn: document.getElementById("deleteNoteBtn"),
    reminderCityLabel: document.getElementById("reminderCityLabel"),
    drawerWeatherText: document.getElementById("drawerWeatherText"),
    reminderPhoneInput: document.getElementById("reminderPhoneInput"),
    sendNotifBtn: document.getElementById("sendNotifBtn"),
    sendWhatsappBtn: document.getElementById("sendWhatsappBtn"),
    sendSmsBtn: document.getElementById("sendSmsBtn"),
    reminderHint: document.getElementById("reminderHint"),
    toast: document.getElementById("toast")
  };

  let drawerWeatherSummary = "Forecast unavailable";
  let drawerCity = { name: "Vijayawada", lat: 16.5062, lon: 80.6480 };

  let toastTimer = null;
  let drawerHideTimer = null;

  function createMoonSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("class", "moon-mark");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z");
    svg.appendChild(path);
    return svg;
  }

  function createEventBadge(h, includeCategoryLabel = false) {
    const pill = document.createElement("span");
    pill.className = `event-pill ${h.category}${h.isTentative ? " tentative" : ""}`;
    if (h.isTentative) {
      pill.appendChild(createMoonSvg());
    }
    const text = document.createElement("span");
    text.className = "event-pill-text";
    text.textContent = includeCategoryLabel
      ? (h.isTentative ? `${capitalize(h.category)} · tentative` : capitalize(h.category))
      : h.title;
    pill.appendChild(text);
    pill.title = `${h.title} (${capitalize(h.category)}${h.isTentative ? ", tentative" : ""})`;
    return pill;
  }

  function capitalize(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
  }

  function init() {
    loadSettings();
    loadGuestNotes();
    populateMonthSelect();
    bindEvents();

    const today = new Date();
    if (today.getFullYear() === YEAR) {
      state.month = today.getMonth();
      el.monthSelect.value = String(state.month);
    }

    updateCategoryCounts();
    updateModeUI();
    render();

    if (state.syncEnabled && state.workspace) {
      connectAndLoad();
    }
  }

  function populateMonthSelect() {
    el.monthSelect.innerHTML = "";
    MONTHS.forEach((name, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = `${name} ${YEAR}`;
      el.monthSelect.appendChild(opt);
    });
    el.monthSelect.value = String(state.month);
  }

  function updateCategoryCounts() {
    const counts = { national: 0, state: 0, festival: 0, optional: 0 };
    state.holidays.forEach((h) => {
      if (Object.prototype.hasOwnProperty.call(counts, h.category)) counts[h.category]++;
    });
    Object.entries(counts).forEach(([cat, total]) => {
      const node = document.getElementById(`count-${cat}`);
      if (node) node.textContent = String(total);
    });
  }

  function bindEvents() {
    el.prevMonthBtn.addEventListener("click", () => changeMonth(-1));
    el.nextMonthBtn.addEventListener("click", () => changeMonth(1));
    el.monthSelect.addEventListener("change", () => {
      state.month = Number(el.monthSelect.value);
      onMonthChanged();
    });

    document.querySelectorAll(".chip[data-filter]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const cat = btn.dataset.filter;
        if (e.shiftKey) {
          isolateCategory(cat);
          return;
        }
        const wasActive = state.activeCategories.has(cat);
        if (wasActive) {
          state.activeCategories.delete(cat);
        } else {
          state.activeCategories.add(cat);
        }
        syncFilterChipUI();
        render();

        const currentPrefix = toYearMonth(YEAR, state.month);
        const inMonth = state.holidays.filter((h) => h.date.startsWith(currentPrefix) && h.category === cat).length;
        if (wasActive) {
          showToast(inMonth > 0 ? `${capitalize(cat)} hidden (${inMonth} in ${MONTH_SHORT[state.month]})` : `${capitalize(cat)} hidden`);
        } else if (inMonth === 0) {
          const next = state.holidays.find((h) => h.category === cat);
          showToast(next ? `${capitalize(cat)} shown · first is ${formatShortDate(next.date)} ${MONTH_SHORT[Number(next.date.slice(5, 7)) - 1]}` : `${capitalize(cat)} shown`);
        } else {
          showToast(`${capitalize(cat)} shown (${inMonth} in ${MONTH_SHORT[state.month]})`);
        }
      });

      btn.addEventListener("dblclick", () => {
        isolateCategory(btn.dataset.filter);
      });
    });

    if (el.resetFiltersBtn) {
      el.resetFiltersBtn.addEventListener("click", () => {
        state.activeCategories = new Set(["national", "state", "festival", "optional"]);
        syncFilterChipUI();
        render();
        showToast("Showing all holiday categories");
      });
    }

    el.showWeeklyOffs.addEventListener("change", () => {
      state.showWeeklyOffs = el.showWeeklyOffs.checked;
      try {
        localStorage.setItem(STORAGE_KEYS.showWeeklyOffs, String(state.showWeeklyOffs));
      } catch {
        // ignore
      }
      render();
    });

    el.syncPanelBtn.addEventListener("click", () => {
      el.syncPanel.classList.toggle("hidden");
    });

    el.syncToggle.addEventListener("change", () => {
      state.syncEnabled = el.syncToggle.checked;
      saveSettings();
      if (state.syncEnabled) {
        if (!validateWorkspaceInput()) {
          state.syncEnabled = false;
          el.syncToggle.checked = false;
          saveSettings();
          return;
        }
        connectAndLoad();
      } else {
        state.connected = false;
        state.holidays = Array.isArray(window.HOLIDAYS_2027_IN_AP) ? [...window.HOLIDAYS_2027_IN_AP] : [];
        loadGuestNotes();
        updateCategoryCounts();
        hideBanner();
        updateModeUI();
        render();
        showToast("Switched to guest mode");
      }
    });

    el.testConnectBtn.addEventListener("click", () => {
      state.apiBase = normalizeApiBase(el.apiBaseInput.value);
      state.workspace = el.workspaceInput.value.trim();
      if (!validateWorkspaceInput()) return;
      state.syncEnabled = true;
      el.syncToggle.checked = true;
      saveSettings();
      connectAndLoad();
    });

    el.pushLocalBtn.addEventListener("click", pushLocalNotesToApi);
    el.exportBtn.addEventListener("click", exportNotesJson);
    el.importInput.addEventListener("change", handleImportFile);
    el.bannerCloseBtn.addEventListener("click", hideBanner);

    el.closeDrawerBtn.addEventListener("click", closeDrawer);
    el.drawerBackdrop.addEventListener("click", closeDrawer);
    el.noteTextarea.addEventListener("input", updateCharCount);
    el.noteForm.addEventListener("submit", handleSaveNote);
    el.deleteNoteBtn.addEventListener("click", handleDeleteNote);
    el.sendNotifBtn.addEventListener("click", sendBrowserReminder);
    el.sendWhatsappBtn.addEventListener("click", () => sendPhoneReminder("whatsapp"));
    el.sendSmsBtn.addEventListener("click", () => sendPhoneReminder("sms"));

    el.noteTextarea.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        el.noteForm.requestSubmit();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && el.noteDrawer.classList.contains("open")) {
        closeDrawer();
      }
    });
  }

  function isolateCategory(cat) {
    state.activeCategories = new Set([cat]);
    syncFilterChipUI();
    const currentPrefix = toYearMonth(YEAR, state.month);
    const hasInCurrent = state.holidays.some((h) => h.date.startsWith(currentPrefix) && h.category === cat);
    if (!hasInCurrent) {
      const first = state.holidays.find((h) => h.category === cat);
      if (first) {
        const mIdx = Number(first.date.slice(5, 7)) - 1;
        state.month = mIdx;
        el.monthSelect.value = String(mIdx);
      }
    }
    render();
    showToast(`Showing only ${capitalize(cat)}`);
  }

  function syncFilterChipUI() {
    document.querySelectorAll(".chip[data-filter]").forEach((btn) => {
      const active = state.activeCategories.has(btn.dataset.filter);
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    if (el.resetFiltersBtn) {
      el.resetFiltersBtn.classList.toggle("hidden", state.activeCategories.size === 4);
    }
  }

  function changeMonth(delta) {
    const next = state.month + delta;
    if (next < 0 || next > 11) return;
    state.month = next;
    el.monthSelect.value = String(state.month);
    onMonthChanged();
  }

  function selectMonth(idx) {
    if (idx < 0 || idx > 11 || idx === state.month) return;
    state.month = idx;
    el.monthSelect.value = String(state.month);
    onMonthChanged();
  }

  function onMonthChanged() {
    if (state.syncEnabled && state.connected) {
      fetchMonthNotes().then(render).catch((err) => showBanner(err.message));
    } else {
      render();
    }
  }

  // ----- Date helpers -----
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function toIsoDate(year, monthIndex, day) {
    return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
  }

  function toYearMonth(year, monthIndex) {
    return `${year}-${pad2(monthIndex + 1)}`;
  }

  function isValidIsoDate(str) {
    if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function isWeeklyOff(year, monthIndex, day) {
    const dow = new Date(year, monthIndex, day).getDay();
    if (dow === 0) return { off: true, label: "Sunday" };
    if (dow === 6 && day >= 8 && day <= 14) return { off: true, label: "2nd Saturday" };
    return { off: false, label: "" };
  }

  function getHolidaysForDate(isoDate) {
    return state.holidays.filter(
      (h) => h.date === isoDate && state.activeCategories.has(h.category)
    );
  }

  // ----- Rendering -----
  function render() {
    el.monthDisplay.textContent = MONTHS[state.month];
    el.prevMonthBtn.disabled = state.month === 0;
    el.nextMonthBtn.disabled = state.month === 11;
    renderMonthStrip();
    renderGrid();
    renderLedger();
  }

  function renderMonthStrip() {
    el.monthStrip.innerHTML = "";
    MONTH_SHORT.forEach((short, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `month-tab${idx === state.month ? " active" : ""}`;
      btn.textContent = short;
      const prefix = toYearMonth(YEAR, idx);
      const hasNote = Object.keys(state.notes).some((d) => d.startsWith(prefix));
      const hasFilteredHoliday = state.activeCategories.size < 4 &&
        state.holidays.some((h) => h.date.startsWith(prefix) && state.activeCategories.has(h.category));
      if (hasNote || hasFilteredHoliday) {
        const dot = document.createElement("span");
        dot.className = "tab-dot";
        dot.title = hasNote ? "Has notes" : "Has matching holidays";
        btn.appendChild(dot);
      }
      btn.addEventListener("click", () => selectMonth(idx));
      el.monthStrip.appendChild(btn);
    });
  }

  function renderGrid() {
    el.calendarGrid.innerHTML = "";
    const firstDow = new Date(YEAR, state.month, 1).getDay();
    const daysInMonth = new Date(YEAR, state.month + 1, 0).getDate();
    const today = new Date();
    const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

    const frag = document.createDocumentFragment();

    for (let i = 0; i < firstDow; i++) {
      const empty = document.createElement("div");
      empty.className = "day-cell empty";
      frag.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(YEAR, state.month, day);
      const offInfo = isWeeklyOff(YEAR, state.month, day);
      const dayHolidays = getHolidaysForDate(iso);
      const note = state.notes[iso];

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "day-cell";
      if (state.showWeeklyOffs && offInfo.off) btn.classList.add("weekly-off");
      if (iso === todayIso) btn.classList.add("today");
      if (iso === state.selectedDate) btn.classList.add("selected");
      btn.dataset.date = iso;
      btn.setAttribute("aria-label", `${day} ${MONTHS[state.month]} ${YEAR}`);

      const head = document.createElement("div");
      head.className = "day-head";

      const num = document.createElement("span");
      num.className = "day-num";
      num.textContent = String(day);

      const badges = document.createElement("span");
      badges.className = "day-badges";
      if (state.showWeeklyOffs && offInfo.off) {
        const offTag = document.createElement("span");
        offTag.className = "off-tag";
        offTag.textContent = offInfo.label === "Sunday" ? "Sun" : "2nd";
        badges.appendChild(offTag);
      }
      if (note) {
        const dot = document.createElement("span");
        dot.className = "note-dot";
        dot.title = "Has note";
        badges.appendChild(dot);
      }

      head.appendChild(num);
      head.appendChild(badges);
      btn.appendChild(head);

      if (dayHolidays.length > 0) {
        const stack = document.createElement("div");
        stack.className = "events-stack";
        dayHolidays.slice(0, 3).forEach((h) => stack.appendChild(createEventBadge(h, false)));
        btn.appendChild(stack);
      }

      if (note && note.content) {
        const preview = document.createElement("div");
        preview.className = "note-preview";
        preview.textContent = note.content.replace(/\s+/g, " ").trim();
        btn.appendChild(preview);
      }

      btn.addEventListener("click", () => openDrawer(iso));
      frag.appendChild(btn);
    }

    const totalCells = firstDow + daysInMonth;
    const trailing = (7 - (totalCells % 7)) % 7;
    for (let i = 0; i < trailing; i++) {
      const empty = document.createElement("div");
      empty.className = "day-cell empty";
      frag.appendChild(empty);
    }

    el.calendarGrid.appendChild(frag);
  }

  function renderLedger() {
    const prefix = toYearMonth(YEAR, state.month);
    const isFiltered = state.activeCategories.size < 4;
    el.summaryTitle.textContent = `${MONTHS[state.month]} observances`;

    const monthHolidays = state.holidays
      .filter((h) => h.date.startsWith(prefix) && state.activeCategories.has(h.category))
      .sort((a, b) => a.date.localeCompare(b.date));

    const totalInMonth = state.holidays.filter((h) => h.date.startsWith(prefix)).length;
    el.summaryMeta.textContent = isFiltered
      ? `${monthHolidays.length} of ${totalInMonth} shown`
      : `${monthHolidays.length} total`;
    el.summaryList.innerHTML = "";

    if (monthHolidays.length === 0) {
      const empty = document.createElement("p");
      empty.className = "summary-empty";
      empty.textContent = "No observances match the active filters";
      el.summaryList.appendChild(empty);
    } else {
      monthHolidays.forEach((h) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "summary-row";
        row.addEventListener("click", () => openDrawer(h.date));

        const dateEl = document.createElement("span");
        dateEl.className = "summary-date";
        dateEl.textContent = formatShortDate(h.date);

        const titleEl = document.createElement("span");
        titleEl.className = "summary-title";
        titleEl.textContent = h.title;

        const badge = createEventBadge(h, true);

        row.appendChild(dateEl);
        row.appendChild(titleEl);
        row.appendChild(badge);
        el.summaryList.appendChild(row);
      });
    }

    const monthNotes = Object.entries(state.notes)
      .filter(([d]) => d.startsWith(prefix))
      .sort(([a], [b]) => a.localeCompare(b));

    el.notesMeta.textContent = `${monthNotes.length} saved`;
    el.notesList.innerHTML = "";

    if (monthNotes.length === 0) {
      const empty = document.createElement("p");
      empty.className = "summary-empty";
      empty.textContent = "Select any date to add a note";
      el.notesList.appendChild(empty);
    } else {
      monthNotes.forEach(([iso, note]) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "summary-row summary-note-row";
        row.addEventListener("click", () => openDrawer(iso));

        const dateEl = document.createElement("span");
        dateEl.className = "summary-date";
        dateEl.textContent = formatShortDate(iso);

        const titleEl = document.createElement("span");
        titleEl.className = "summary-title";
        titleEl.textContent = note.content.replace(/\s+/g, " ").trim();

        row.appendChild(dateEl);
        row.appendChild(titleEl);
        el.notesList.appendChild(row);
      });
    }
  }

  function formatShortDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${pad2(d)} ${WEEKDAYS[dt.getDay()].slice(0, 3)}`;
  }

  // ----- Drawer -----
  function openDrawer(iso) {
    if (drawerHideTimer) {
      clearTimeout(drawerHideTimer);
      drawerHideTimer = null;
    }

    state.selectedDate = iso;
    renderGrid();

    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    el.drawerWeekday.textContent = WEEKDAYS[dt.getDay()];
    el.drawerDateTitle.textContent = `${d} ${MONTHS[m - 1]} ${y}`;

    el.drawerStatusChips.innerHTML = "";
    const offInfo = isWeeklyOff(y, m - 1, d);
    if (offInfo.off) {
      const chip = document.createElement("span");
      chip.className = "drawer-off-chip";
      chip.textContent = `${offInfo.label} · AP offices closed`;
      el.drawerStatusChips.appendChild(chip);
    }

    el.drawerHolidays.innerHTML = "";
    const allForDate = state.holidays.filter((h) => h.date === iso);
    allForDate.forEach((h) => {
      const box = document.createElement("div");
      box.className = "holiday-detail";

      const head = document.createElement("div");
      head.className = "holiday-detail-head";
      const title = document.createElement("h3");
      title.textContent = h.title;
      head.appendChild(title);
      head.appendChild(createEventBadge(h, true));

      const src = document.createElement("p");
      src.className = "holiday-source";
      src.textContent = h.source || "AP G.O. Rt. No. 2231 · 30 Nov 2026";

      box.appendChild(head);
      box.appendChild(src);
      el.drawerHolidays.appendChild(box);
    });

    const existing = state.notes[iso];
    el.noteTextarea.value = existing ? existing.content : "";
    el.deleteNoteBtn.classList.toggle("hidden", !existing);
    el.noteMeta.textContent = existing && existing.updatedAt
      ? `Saved ${new Date(existing.updatedAt).toLocaleString()}`
      : (state.syncEnabled && state.connected ? `Workspace: ${state.workspace}` : "Stored locally");
    updateCharCount();
    loadDrawerReminder(iso);

    el.drawerBackdrop.classList.remove("hidden");
    el.noteDrawer.classList.remove("hidden");
    requestAnimationFrame(() => {
      el.drawerBackdrop.classList.add("open");
      el.noteDrawer.classList.add("open");
    });
    setTimeout(() => el.noteTextarea.focus(), 80);
  }

  function closeDrawer() {
    state.selectedDate = null;
    el.drawerBackdrop.classList.remove("open");
    el.noteDrawer.classList.remove("open");
    renderGrid();
    drawerHideTimer = setTimeout(() => {
      el.drawerBackdrop.classList.add("hidden");
      el.noteDrawer.classList.add("hidden");
      drawerHideTimer = null;
    }, 340);
  }

  function updateCharCount() {
    el.charCount.textContent = `${el.noteTextarea.value.length} / 5000`;
  }

  async function handleSaveNote(e) {
    e.preventDefault();
    if (!state.selectedDate) return;
    const content = el.noteTextarea.value.trim();
    if (!content) {
      showToast("Note content cannot be empty");
      return;
    }

    const iso = state.selectedDate;
    if (state.syncEnabled && state.connected) {
      try {
        const res = await apiFetch(`/api/notes/${encodeURIComponent(iso)}?workspace=${encodeURIComponent(state.workspace)}`, {
          method: "PUT",
          body: JSON.stringify({ workspace: state.workspace, content })
        });
        state.notes[iso] = { content: res.content, updatedAt: res.updatedAt || new Date().toISOString() };
        el.deleteNoteBtn.classList.remove("hidden");
        el.noteMeta.textContent = `Synced ${new Date(state.notes[iso].updatedAt).toLocaleString()}`;
        render();
        showToast("Saved to workspace");
        maybeAutoNotify(iso, content);
        scheduleAutoReminderIfPossible(iso, content);
      } catch (err) {
        showBanner(err.message);
      }
    } else {
      const now = new Date().toISOString();
      state.notes[iso] = { content, updatedAt: now };
      saveGuestNotes();
      el.deleteNoteBtn.classList.remove("hidden");
      el.noteMeta.textContent = `Saved ${new Date(now).toLocaleString()}`;
      render();
      showToast("Saved locally");
      maybeAutoNotify(iso, content);
    }
  }

  function getSavedWeatherCity() {
    try {
      const raw = localStorage.getItem("calendar_2027_weather_city");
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

  function describeWmoShort(code) {
    const map = {
      0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
      45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
      61: "Light rain", 63: "Rain", 65: "Heavy rain", 80: "Rain showers",
      81: "Moderate showers", 82: "Heavy showers", 95: "Thunderstorm",
      96: "Thunderstorm with hail", 99: "Heavy thunderstorm"
    };
    return map[code] || "Cloudy";
  }

  async function loadDrawerReminder(iso) {
    drawerCity = getSavedWeatherCity();
    el.reminderCityLabel.textContent = drawerCity.name;
    if (window.AppShell) {
      const profile = window.AppShell.getProfile();
      el.reminderPhoneInput.value = profile.phone || "";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = iso.split("-").map(Number);
    const target = new Date(y, m - 1, d);
    const diffDays = Math.round((target - today) / 86_400_000);

    if (diffDays < 0) {
      drawerWeatherSummary = "Date is in the past (no live forecast)";
      el.drawerWeatherText.textContent = drawerWeatherSummary;
      return;
    }
    if (diffDays > 15) {
      drawerWeatherSummary = `Live forecast unlocks within 16 days of ${iso}`;
      el.drawerWeatherText.textContent = drawerWeatherSummary;
      return;
    }

    el.drawerWeatherText.textContent = "Loading weather forecast...";
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${drawerCity.lat}&longitude=${drawerCity.lon}&timezone=auto&start_date=${iso}&end_date=${iso}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const daily = data.daily;
      if (!daily || !daily.temperature_2m_max || daily.temperature_2m_max.length === 0) {
        drawerWeatherSummary = "No forecast available for this date";
      } else {
        const unit = localStorage.getItem("calendar_2027_weather_unit") === "F" ? "F" : "C";
        const fmt = (c) => `${Math.round(unit === "F" ? (c * 9) / 5 + 32 : c)}°${unit}`;
        const label = describeWmoShort(daily.weather_code[0]);
        const hi = fmt(daily.temperature_2m_max[0]);
        const lo = fmt(daily.temperature_2m_min[0]);
        const rain = Math.round(daily.precipitation_probability_max[0] || 0);
        drawerWeatherSummary = `${label} · High ${hi} / Low ${lo} · Rain ${rain}%`;
      }
      el.drawerWeatherText.textContent = drawerWeatherSummary;
    } catch {
      drawerWeatherSummary = "Unable to load live weather right now";
      el.drawerWeatherText.textContent = drawerWeatherSummary;
    }
  }

  function composeReminderMessage(iso, noteText) {
    const publicHolidays = state.holidays
      .filter((h) => h.date === iso && h.category !== "optional")
      .map((h) => h.title);
    const holidayLine = publicHolidays.length > 0
      ? `\nPublic holiday: ${publicHolidays.join(", ")}`
      : "";
    return `Gridday Reminder (${iso})${holidayLine}\nNote: ${noteText}\nWeather (${drawerCity.name}): ${drawerWeatherSummary}`;
  }

  async function scheduleAutoReminderIfPossible(iso, content) {
    if (!state.syncEnabled || !state.connected) return;
    const rawPhone = (el.reminderPhoneInput.value || (window.AppShell ? window.AppShell.getProfile().phone : "")).trim();
    if (!/^\+?[0-9][0-9\s()-]{6,18}$/.test(rawPhone)) return;
    const digits = rawPhone.replace(/[^0-9]/g, "");
    const e164 = `+${digits}`;
    try {
      const res = await apiFetch("/api/reminders/schedule", {
        method: "POST",
        body: JSON.stringify({
          workspace: state.workspace,
          phone: e164,
          date: iso,
          note: content,
          city: drawerCity.name,
          lat: drawerCity.lat,
          lon: drawerCity.lon
        })
      });
      el.reminderHint.textContent = res.autoDeliveryReady
        ? `Auto-scheduled for ${iso} at 08:00 IST to ${e164}`
        : `Queued for ${iso} at 08:00 IST. Add Twilio env vars on the backend to enable carrier SMS`;
    } catch {
      // Non-fatal: note is already saved
    }
  }

  function maybeAutoNotify(iso, content) {
    if ("Notification" in window && Notification.permission === "granted") {
      const publicHolidays = state.holidays
        .filter((h) => h.date === iso && h.category !== "optional")
        .map((h) => h.title);
      const prefix = publicHolidays.length > 0 ? `Public Holiday: ${publicHolidays.join(", ")}\n` : "";
      new Notification(`Gridday · ${iso}`, {
        body: `${prefix}${content}\nWeather (${drawerCity.name}): ${drawerWeatherSummary}`
      });
    }
  }

  async function sendBrowserReminder() {
    if (!state.selectedDate) return;
    const noteText = el.noteTextarea.value.trim();
    if (!noteText) {
      showToast("Write a note first");
      return;
    }
    if (!("Notification" in window)) {
      showBanner("Browser notifications are not supported on this device");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
    }
    if (perm !== "granted") {
      showToast("Allow notifications to get alerts");
      return;
    }
    new Notification(`Gridday · ${state.selectedDate}`, {
      body: `${noteText}\nWeather (${drawerCity.name}): ${drawerWeatherSummary}`
    });
    showToast("Notification sent");
  }

  async function sendPhoneReminder(channel) {
    if (!state.selectedDate) return;
    const noteText = el.noteTextarea.value.trim();
    if (!noteText) {
      showToast("Write a note first");
      return;
    }
    const rawPhone = el.reminderPhoneInput.value.trim();
    if (!/^\+?[0-9][0-9\s()-]{6,18}$/.test(rawPhone)) {
      showToast("Enter a valid mobile number (e.g. +919876543210)");
      el.reminderPhoneInput.focus();
      return;
    }

    if (window.AppShell) {
      const profile = window.AppShell.getProfile();
      if (profile.phone !== rawPhone) {
        window.AppShell.saveProfile({ ...profile, phone: rawPhone });
      }
    }

    const digits = rawPhone.replace(/[^0-9]/g, "");
    const e164 = rawPhone.startsWith("+") ? `+${digits}` : `+${digits}`;
    const msg = composeReminderMessage(state.selectedDate, noteText);

    // Try backend automated SMS first when API is connected and user clicks SMS
    if (channel === "sms" && state.syncEnabled && state.connected) {
      try {
        const res = await apiFetch("/api/reminders/send", {
          method: "POST",
          body: JSON.stringify({
            phone: e164,
            date: state.selectedDate,
            note: noteText,
            city: drawerCity.name,
            lat: drawerCity.lat,
            lon: drawerCity.lon
          })
        });
        if (res.delivered) {
          el.reminderHint.textContent = res.providerNote;
          showToast(`SMS sent to ${e164}`);
          return;
        }
        el.reminderHint.textContent = res.providerNote;
        window.location.href = res.smsUrl;
        showToast("Opening SMS app with note and weather");
        return;
      } catch {
        // Fall back to native sms: link below
      }
    }

    const encoded = encodeURIComponent(msg);
    if (channel === "whatsapp") {
      window.open(`https://wa.me/${digits}?text=${encoded}`, "_blank", "noopener,noreferrer");
      showToast("Opening WhatsApp with note and weather");
    } else {
      window.location.href = `sms:${e164}?body=${encoded}`;
      showToast("Opening SMS app with note and weather");
    }
  }

  async function handleDeleteNote() {
    if (!state.selectedDate) return;
    const iso = state.selectedDate;
    if (!state.notes[iso]) return;

    if (state.syncEnabled && state.connected) {
      try {
        await apiFetch(`/api/notes/${encodeURIComponent(iso)}?workspace=${encodeURIComponent(state.workspace)}`, {
          method: "DELETE"
        });
        apiFetch(`/api/reminders/${encodeURIComponent(iso)}?workspace=${encodeURIComponent(state.workspace)}`, {
          method: "DELETE"
        }).catch(() => {});
        delete state.notes[iso];
        el.noteTextarea.value = "";
        el.deleteNoteBtn.classList.add("hidden");
        el.noteMeta.textContent = `Deleted from ${state.workspace}`;
        updateCharCount();
        render();
        showToast("Note deleted");
      } catch (err) {
        showBanner(err.message);
      }
    } else {
      delete state.notes[iso];
      saveGuestNotes();
      el.noteTextarea.value = "";
      el.deleteNoteBtn.classList.add("hidden");
      el.noteMeta.textContent = "Stored locally";
      updateCharCount();
      render();
      showToast("Note deleted");
    }
  }

  // ----- Local storage -----
  function loadGuestNotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.guestNotes);
      state.notes = raw ? JSON.parse(raw) : {};
    } catch {
      state.notes = {};
    }
  }

  function saveGuestNotes() {
    try {
      localStorage.setItem(STORAGE_KEYS.guestNotes, JSON.stringify(state.notes));
    } catch {
      showBanner("Browser storage is full or unavailable — export notes to JSON");
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.syncSettings);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.apiBase) state.apiBase = normalizeApiBase(parsed.apiBase);
        if (parsed.workspace) state.workspace = parsed.workspace;
        state.syncEnabled = Boolean(parsed.syncEnabled);
      }
    } catch {
      // ignore corrupted settings
    }
    try {
      const savedOffs = localStorage.getItem(STORAGE_KEYS.showWeeklyOffs);
      if (savedOffs !== null) {
        state.showWeeklyOffs = savedOffs === "true";
      }
    } catch {
      // ignore
    }
    el.showWeeklyOffs.checked = state.showWeeklyOffs;
    el.apiBaseInput.value = state.apiBase;
    el.workspaceInput.value = state.workspace;
    el.syncToggle.checked = state.syncEnabled;
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.syncSettings, JSON.stringify({
      apiBase: state.apiBase,
      workspace: state.workspace,
      syncEnabled: state.syncEnabled
    }));
  }

  // ----- API Sync -----
  function normalizeApiBase(raw) {
    return (raw || "http://localhost:8080").trim().replace(/\/+$/, "");
  }

  function validateWorkspaceInput() {
    const ws = el.workspaceInput.value.trim();
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(ws)) {
      showBanner("Workspace key must be 1–100 characters: letters, numbers, '-' or '_'");
      return false;
    }
    state.workspace = ws;
    state.apiBase = normalizeApiBase(el.apiBaseInput.value);
    return true;
  }

  async function apiFetch(path, options = {}) {
    const headers = { Accept: "application/json", ...(options.headers || {}) };
    if (options.body) headers["Content-Type"] = "application/json";

    const response = await fetch(`${state.apiBase}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.message || `API request failed (${response.status})`);
    }
    return data;
  }

  async function connectAndLoad() {
    try {
      hideBanner();
      await apiFetch("/api/health");
      const holidayRes = await apiFetch(`/api/holidays?year=${YEAR}&region=${REGION}`);
      if (Array.isArray(holidayRes.holidays) && holidayRes.holidays.length > 0) {
        state.holidays = holidayRes.holidays;
        updateCategoryCounts();
      }
      state.connected = true;
      await fetchMonthNotes();
      updateModeUI();
      render();
      showToast(`Connected to ${state.workspace}`);
    } catch (err) {
      state.connected = false;
      updateModeUI(true);
      showBanner(`API unreachable at ${state.apiBase} — staying in guest mode`);
    }
  }

  async function fetchMonthNotes() {
    const ym = toYearMonth(YEAR, state.month);
    const res = await apiFetch(`/api/notes?workspace=${encodeURIComponent(state.workspace)}&month=${ym}`);
    const nextNotes = {};
    (res.notes || []).forEach((n) => {
      nextNotes[n.date] = { content: n.content, updatedAt: n.updatedAt };
    });
    state.notes = nextNotes;
  }

  async function pushLocalNotesToApi() {
    if (!validateWorkspaceInput()) return;
    let localNotes = {};
    try {
      localNotes = JSON.parse(localStorage.getItem(STORAGE_KEYS.guestNotes) || "{}");
    } catch {
      localNotes = {};
    }
    const items = Object.entries(localNotes)
      .filter(([date, val]) => isValidIsoDate(date) && val && typeof val.content === "string" && val.content.trim())
      .map(([date, val]) => ({ date, content: val.content.trim() }));

    if (items.length === 0) {
      showToast("No local notes to push");
      return;
    }

    try {
      const res = await apiFetch("/api/notes/import", {
        method: "POST",
        body: JSON.stringify({ workspace: state.workspace, notes: items })
      });
      state.syncEnabled = true;
      state.connected = true;
      el.syncToggle.checked = true;
      saveSettings();
      await fetchMonthNotes();
      updateModeUI();
      render();
      showToast(`Pushed ${res.importedCount} notes to ${state.workspace}`);
    } catch (err) {
      showBanner(err.message);
    }
  }

  // ----- Export / Import JSON -----
  function exportNotesJson() {
    const notesArray = Object.entries(state.notes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date,
        content: val.content,
        updatedAt: val.updatedAt || null
      }));

    const payload = {
      app: "gridday",
      year: YEAR,
      region: REGION,
      workspace: state.syncEnabled && state.connected ? state.workspace : "guest",
      exportedAt: new Date().toISOString(),
      notes: notesArray
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gridday-notes-${payload.workspace}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${notesArray.length} note${notesArray.length === 1 ? "" : "s"}`);
  }

  async function handleImportFile(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.notes) ? parsed.notes : null);
      if (!list) {
        throw new Error("Expected JSON with a 'notes' array of { date, content } entries");
      }

      const validItems = [];
      for (const item of list) {
        if (!item || !isValidIsoDate(item.date) || typeof item.content !== "string" || !item.content.trim()) {
          throw new Error(`Invalid entry for date ${item && item.date}`);
        }
        validItems.push({ date: item.date, content: item.content.trim().slice(0, 5000) });
      }

      if (validItems.length === 0) {
        showToast("No notes found in file");
        return;
      }

      if (state.syncEnabled && state.connected) {
        const res = await apiFetch("/api/notes/import", {
          method: "POST",
          body: JSON.stringify({ workspace: state.workspace, notes: validItems })
        });
        await fetchMonthNotes();
        render();
        showToast(`Imported ${res.importedCount} notes`);
      } else {
        const now = new Date().toISOString();
        validItems.forEach((item) => {
          state.notes[item.date] = { content: item.content, updatedAt: now };
        });
        saveGuestNotes();
        render();
        showToast(`Imported ${validItems.length} notes locally`);
      }
    } catch (err) {
      showBanner(`Import failed: ${err.message}`);
    }
  }

  // ----- UI Feedback -----
  function updateModeUI(hasError = false) {
    el.statusDot.classList.remove("connected", "error");
    if (state.syncEnabled && state.connected) {
      el.statusDot.classList.add("connected");
      el.modeLabel.textContent = `Synced · ${state.workspace}`;
    } else if (hasError) {
      el.statusDot.classList.add("error");
      el.modeLabel.textContent = "Guest · API offline";
    } else {
      el.modeLabel.textContent = "Guest · Local";
    }
  }

  function showBanner(msg) {
    el.bannerText.textContent = msg;
    el.banner.classList.remove("hidden");
  }

  function hideBanner() {
    el.banner.classList.add("hidden");
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2600);
  }

  init();
})();
