(() => {
  "use strict";

  const STORAGE_KEYS = {
    theme: "calendar_2027_theme",
    city: "calendar_2027_weather_city",
    unit: "calendar_2027_weather_unit"
  };

  const AP_CITIES = [
    { name: "Vijayawada", region: "Andhra Pradesh, India", lat: 16.5062, lon: 80.6480 },
    { name: "Visakhapatnam", region: "Andhra Pradesh, India", lat: 17.6868, lon: 83.2185 },
    { name: "Tirupati", region: "Andhra Pradesh, India", lat: 13.6288, lon: 79.4192 },
    { name: "Amaravati", region: "Andhra Pradesh, India", lat: 16.5131, lon: 80.5165 },
    { name: "Guntur", region: "Andhra Pradesh, India", lat: 16.3067, lon: 80.4365 },
    { name: "Kakinada", region: "Andhra Pradesh, India", lat: 16.9891, lon: 82.2475 },
    { name: "Nellore", region: "Andhra Pradesh, India", lat: 14.4426, lon: 79.9865 },
    { name: "Kurnool", region: "Andhra Pradesh, India", lat: 15.8281, lon: 78.0373 }
  ];

  const WMO_CODES = {
    0: { label: "Clear sky", icon: "sun" },
    1: { label: "Mainly clear", icon: "sun" },
    2: { label: "Partly cloudy", icon: "partly" },
    3: { label: "Overcast", icon: "cloud" },
    45: { label: "Fog", icon: "fog" },
    48: { label: "Depositing rime fog", icon: "fog" },
    51: { label: "Light drizzle", icon: "rain" },
    53: { label: "Drizzle", icon: "rain" },
    55: { label: "Dense drizzle", icon: "rain" },
    56: { label: "Freezing drizzle", icon: "rain" },
    57: { label: "Dense freezing drizzle", icon: "rain" },
    61: { label: "Light rain", icon: "rain" },
    63: { label: "Rain", icon: "rain" },
    65: { label: "Heavy rain", icon: "rain" },
    66: { label: "Freezing rain", icon: "rain" },
    67: { label: "Heavy freezing rain", icon: "rain" },
    71: { label: "Light snow", icon: "snow" },
    73: { label: "Snow", icon: "snow" },
    75: { label: "Heavy snow", icon: "snow" },
    77: { label: "Snow grains", icon: "snow" },
    80: { label: "Rain showers", icon: "rain" },
    81: { label: "Moderate showers", icon: "rain" },
    82: { label: "Heavy showers", icon: "rain" },
    85: { label: "Snow showers", icon: "snow" },
    86: { label: "Heavy snow showers", icon: "snow" },
    95: { label: "Thunderstorm", icon: "storm" },
    96: { label: "Thunderstorm with hail", icon: "storm" },
    99: { label: "Heavy thunderstorm", icon: "storm" }
  };

  const ICON_PATHS = {
    sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`,
    moon: `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`,
    partly: `<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>`,
    cloud: `<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>`,
    fog: `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>`,
    rain: `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>`,
    snow: `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01"/><path d="M8 19h.01"/><path d="M12 17h.01"/><path d="M12 21h.01"/><path d="M16 15h.01"/><path d="M16 19h.01"/>`,
    storm: `<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>`
  };

  const state = {
    city: AP_CITIES[0],
    unit: "C",
    data: null,
    loading: false
  };

  const el = {
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    unitToggleBtn: document.getElementById("unitToggleBtn"),
    unitLabel: document.getElementById("unitLabel"),
    locateBtn: document.getElementById("locateBtn"),
    refreshBtn: document.getElementById("refreshBtn"),
    citySearchForm: document.getElementById("citySearchForm"),
    citySearchInput: document.getElementById("citySearchInput"),
    searchResults: document.getElementById("searchResults"),
    cityChips: document.getElementById("cityChips"),
    banner: document.getElementById("banner"),
    bannerText: document.getElementById("bannerText"),
    bannerRetryBtn: document.getElementById("bannerRetryBtn"),
    weatherSubtitle: document.getElementById("weatherSubtitle"),
    locationMeta: document.getElementById("locationMeta"),
    cityTitle: document.getElementById("cityTitle"),
    conditionText: document.getElementById("conditionText"),
    heroIcon: document.getElementById("heroIcon"),
    currentTemp: document.getElementById("currentTemp"),
    feelsLike: document.getElementById("feelsLike"),
    humidity: document.getElementById("humidity"),
    windSpeed: document.getElementById("windSpeed"),
    rainChance: document.getElementById("rainChance"),
    hourlyMeta: document.getElementById("hourlyMeta"),
    hourlyStrip: document.getElementById("hourlyStrip"),
    dailyList: document.getElementById("dailyList"),
    updatedMeta: document.getElementById("updatedMeta"),
    detailRows: document.getElementById("detailRows"),
    coordsMeta: document.getElementById("coordsMeta"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function init() {
    initTheme();
    loadPrefs();
    renderCityChips();
    bindEvents();
    fetchWeather();
  }

  function initTheme() {
    const current = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    applyTheme(current, false);

    if (window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", (e) => {
        try {
          if (!localStorage.getItem(STORAGE_KEYS.theme)) {
            applyTheme(e.matches ? "dark" : "light", false);
          }
        } catch {
          // ignore
        }
      });
    }
  }

  function applyTheme(theme, persist = true) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = normalized;
    const nextLabel = normalized === "dark" ? "Switch to light mode" : "Switch to dark mode";
    if (el.themeToggleBtn) {
      el.themeToggleBtn.setAttribute("aria-label", nextLabel);
      el.themeToggleBtn.setAttribute("title", nextLabel);
      el.themeToggleBtn.setAttribute("aria-pressed", String(normalized === "dark"));
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.theme, normalized);
      } catch {
        // ignore
      }
    }
  }

  function loadPrefs() {
    try {
      const savedUnit = localStorage.getItem(STORAGE_KEYS.unit);
      if (savedUnit === "F" || savedUnit === "C") state.unit = savedUnit;
      el.unitLabel.textContent = `°${state.unit}`;

      const savedCity = localStorage.getItem(STORAGE_KEYS.city);
      if (savedCity) {
        const parsed = JSON.parse(savedCity);
        if (parsed && typeof parsed.lat === "number" && typeof parsed.lon === "number" && parsed.name) {
          state.city = parsed;
        }
      }
    } catch {
      // ignore corrupted prefs
    }
  }

  function saveCity(city) {
    state.city = city;
    try {
      localStorage.setItem(STORAGE_KEYS.city, JSON.stringify(city));
    } catch {
      // ignore
    }
  }

  function bindEvents() {
    el.themeToggleBtn.addEventListener("click", () => {
      const isDark = document.documentElement.dataset.theme === "dark";
      applyTheme(isDark ? "light" : "dark", true);
    });

    el.unitToggleBtn.addEventListener("click", () => {
      state.unit = state.unit === "C" ? "F" : "C";
      el.unitLabel.textContent = `°${state.unit}`;
      try {
        localStorage.setItem(STORAGE_KEYS.unit, state.unit);
      } catch {
        // ignore
      }
      if (state.data) renderWeather();
    });

    el.refreshBtn.addEventListener("click", () => {
      fetchWeather(true);
    });

    el.bannerRetryBtn.addEventListener("click", () => fetchWeather(true));
    el.locateBtn.addEventListener("click", useMyLocation);

    el.citySearchForm.addEventListener("submit", handleCitySearch);
    document.addEventListener("click", (e) => {
      if (!el.citySearchForm.contains(e.target)) {
        el.searchResults.classList.add("hidden");
      }
    });
  }

  function renderCityChips() {
    el.cityChips.innerHTML = "";
    AP_CITIES.forEach((city) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive =
        Math.abs(city.lat - state.city.lat) < 0.01 &&
        Math.abs(city.lon - state.city.lon) < 0.01;
      btn.className = `chip${isActive ? " active" : ""}`;
      btn.textContent = city.name;
      btn.addEventListener("click", () => {
        saveCity(city);
        renderCityChips();
        el.searchResults.classList.add("hidden");
        fetchWeather();
      });
      el.cityChips.appendChild(btn);
    });
  }

  function makeIcon(iconKey, sizeClass = "icon") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("class", sizeClass);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = ICON_PATHS[iconKey] || ICON_PATHS.cloud;
    return svg;
  }

  function describeCode(code, isDay = 1) {
    const entry = WMO_CODES[code] || { label: "Cloudy", icon: "cloud" };
    const icon = entry.icon === "sun" && !isDay ? "moon" : entry.icon;
    return { label: entry.label, icon };
  }

  function formatTemp(celsius) {
    if (typeof celsius !== "number" || Number.isNaN(celsius)) return "--°";
    const val = state.unit === "F" ? (celsius * 9) / 5 + 32 : celsius;
    return `${Math.round(val)}°`;
  }

  function compassDirection(deg) {
    if (typeof deg !== "number") return "";
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function formatClock(isoTime) {
    if (!isoTime) return "--";
    const timePart = isoTime.split("T")[1] || "";
    const [hStr, mStr] = timePart.split(":");
    const h = Number(hStr);
    if (Number.isNaN(h)) return isoTime;
    const suffix = h >= 12 ? "pm" : "am";
    const h12 = h % 12 || 12;
    return mStr && mStr !== "00" ? `${h12}:${mStr} ${suffix}` : `${h12} ${suffix}`;
  }

  function formatDayName(isoDate, idx) {
    if (idx === 0) return "Today";
    if (idx === 1) return "Tomorrow";
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  }

  async function handleCitySearch(e) {
    e.preventDefault();
    const query = el.citySearchInput.value.trim();
    if (!query) return;

    try {
      hideBanner();
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`City search failed (${res.status})`);
      const data = await res.json();
      const results = Array.isArray(data.results) ? data.results : [];

      el.searchResults.innerHTML = "";
      if (results.length === 0) {
        const empty = document.createElement("div");
        empty.className = "search-result-empty";
        empty.textContent = `No cities found for "${query}"`;
        el.searchResults.appendChild(empty);
      } else {
        results.forEach((place) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "search-result-item";
          const region = [place.admin1, place.country].filter(Boolean).join(", ");
          const nameSpan = document.createElement("span");
          nameSpan.className = "search-result-name";
          nameSpan.textContent = place.name;
          const metaSpan = document.createElement("span");
          metaSpan.className = "search-result-meta";
          metaSpan.textContent = region || `${place.latitude.toFixed(2)}, ${place.longitude.toFixed(2)}`;
          btn.appendChild(nameSpan);
          btn.appendChild(metaSpan);
          btn.addEventListener("click", () => {
            saveCity({
              name: place.name,
              region: region || "Custom location",
              lat: place.latitude,
              lon: place.longitude
            });
            el.citySearchInput.value = "";
            el.searchResults.classList.add("hidden");
            renderCityChips();
            fetchWeather();
          });
          el.searchResults.appendChild(btn);
        });
      }
      el.searchResults.classList.remove("hidden");
    } catch (err) {
      showBanner(`Unable to search cities: ${err.message}`);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      showBanner("Geolocation is not supported in this browser");
      return;
    }
    el.locateBtn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        el.locateBtn.disabled = false;
        saveCity({
          name: "Current location",
          region: "Device coordinates",
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4))
        });
        renderCityChips();
        fetchWeather(true);
      },
      (err) => {
        el.locateBtn.disabled = false;
        showBanner(`Location unavailable: ${err.message}`);
      },
      { timeout: 10000 }
    );
  }

  async function fetchWeather(notify = false) {
    if (state.loading) return;
    state.loading = true;
    el.refreshBtn.disabled = true;
    el.cityTitle.textContent = state.city.name;
    el.locationMeta.textContent = state.city.region;
    el.conditionText.textContent = "Loading forecast";

    const params = new URLSearchParams({
      latitude: String(state.city.lat),
      longitude: String(state.city.lon),
      timezone: "auto",
      forecast_days: "7",
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m",
      hourly: "temperature_2m,precipitation_probability,weather_code,is_day",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum"
    });

    try {
      hideBanner();
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
      if (!res.ok) throw new Error(`Weather service returned ${res.status}`);
      state.data = await res.json();
      renderWeather();
      if (notify) showToast(`Updated ${state.city.name}`);
    } catch (err) {
      el.conditionText.textContent = "Forecast unavailable";
      showBanner(`Unable to load weather data: ${err.message}`);
    } finally {
      state.loading = false;
      el.refreshBtn.disabled = false;
    }
  }

  function renderWeather() {
    const d = state.data;
    if (!d || !d.current) return;

    const cur = d.current;
    const desc = describeCode(cur.weather_code, cur.is_day);

    el.cityTitle.textContent = state.city.name;
    el.locationMeta.textContent = state.city.region;
    el.conditionText.textContent = desc.label;
    el.heroIcon.innerHTML = "";
    el.heroIcon.appendChild(makeIcon(desc.icon, "hero-svg"));
    el.currentTemp.textContent = formatTemp(cur.temperature_2m);

    const todayRain = d.daily && d.daily.precipitation_probability_max
      ? d.daily.precipitation_probability_max[0]
      : null;

    el.feelsLike.textContent = formatTemp(cur.apparent_temperature);
    el.humidity.textContent = `${Math.round(cur.relative_humidity_2m)}%`;
    const windDir = compassDirection(cur.wind_direction_10m);
    el.windSpeed.textContent = `${Math.round(cur.wind_speed_10m)} km/h${windDir ? ` ${windDir}` : ""}`;
    el.rainChance.textContent = todayRain != null ? `${Math.round(todayRain)}%` : "--%";

    el.weatherSubtitle.textContent = `${d.timezone || "Local time"} · Open-Meteo`;
    el.updatedMeta.textContent = `Updated ${formatClock(cur.time)}`;
    el.coordsMeta.textContent = `${state.city.lat.toFixed(3)}, ${state.city.lon.toFixed(3)}`;

    renderHourly(d);
    renderDaily(d);
    renderDetails(d);
  }

  function renderHourly(d) {
    el.hourlyStrip.innerHTML = "";
    const times = d.hourly && d.hourly.time ? d.hourly.time : [];
    const curHourPrefix = (d.current.time || "").slice(0, 13);
    let startIdx = times.findIndex((t) => t.slice(0, 13) >= curHourPrefix);
    if (startIdx < 0) startIdx = 0;

    const sliceEnd = Math.min(startIdx + 24, times.length);
    for (let i = startIdx; i < sliceEnd; i++) {
      const cell = document.createElement("div");
      cell.className = `hour-item${i === startIdx ? " now" : ""}`;

      const timeEl = document.createElement("span");
      timeEl.className = "hour-time";
      timeEl.textContent = i === startIdx ? "Now" : formatClock(times[i]);

      const info = describeCode(d.hourly.weather_code[i], d.hourly.is_day[i]);
      const iconEl = makeIcon(info.icon, "icon");
      iconEl.setAttribute("title", info.label);

      const tempEl = document.createElement("span");
      tempEl.className = "hour-temp";
      tempEl.textContent = formatTemp(d.hourly.temperature_2m[i]);

      const rainProb = d.hourly.precipitation_probability[i] || 0;
      const rainEl = document.createElement("span");
      rainEl.className = "hour-rain";
      rainEl.textContent = rainProb >= 10 ? `${Math.round(rainProb)}%` : "";

      cell.appendChild(timeEl);
      cell.appendChild(iconEl);
      cell.appendChild(tempEl);
      cell.appendChild(rainEl);
      el.hourlyStrip.appendChild(cell);
    }
    el.hourlyMeta.textContent = `${sliceEnd - startIdx} hours`;
  }

  function renderDaily(d) {
    el.dailyList.innerHTML = "";
    const daily = d.daily;
    if (!daily || !daily.time) return;

    const weekMin = Math.min(...daily.temperature_2m_min);
    const weekMax = Math.max(...daily.temperature_2m_max);
    const span = Math.max(1, weekMax - weekMin);

    daily.time.forEach((dateIso, i) => {
      const row = document.createElement("div");
      row.className = "daily-row";

      const dayEl = document.createElement("span");
      dayEl.className = "daily-day";
      dayEl.textContent = formatDayName(dateIso, i);

      const condWrap = document.createElement("span");
      condWrap.className = "daily-cond";
      const info = describeCode(daily.weather_code[i], 1);
      condWrap.appendChild(makeIcon(info.icon, "icon"));
      const labelEl = document.createElement("span");
      labelEl.className = "daily-cond-text";
      labelEl.textContent = info.label;
      condWrap.appendChild(labelEl);

      const rainProb = daily.precipitation_probability_max[i] || 0;
      const rainEl = document.createElement("span");
      rainEl.className = "daily-rain";
      rainEl.textContent = rainProb >= 10 ? `${Math.round(rainProb)}%` : "—";

      const rangeWrap = document.createElement("span");
      rangeWrap.className = "daily-range";

      const minVal = daily.temperature_2m_min[i];
      const maxVal = daily.temperature_2m_max[i];

      const minEl = document.createElement("span");
      minEl.className = "daily-temp-min";
      minEl.textContent = formatTemp(minVal);

      const track = document.createElement("span");
      track.className = "temp-track";
      const bar = document.createElement("span");
      bar.className = "temp-fill";
      const leftPct = ((minVal - weekMin) / span) * 100;
      const widthPct = Math.max(6, ((maxVal - minVal) / span) * 100);
      bar.style.left = `${leftPct}%`;
      bar.style.width = `${widthPct}%`;
      track.appendChild(bar);

      const maxEl = document.createElement("span");
      maxEl.className = "daily-temp-max";
      maxEl.textContent = formatTemp(maxVal);

      rangeWrap.appendChild(minEl);
      rangeWrap.appendChild(track);
      rangeWrap.appendChild(maxEl);

      row.appendChild(dayEl);
      row.appendChild(condWrap);
      row.appendChild(rainEl);
      row.appendChild(rangeWrap);
      el.dailyList.appendChild(row);
    });
  }

  function renderDetails(d) {
    el.detailRows.innerHTML = "";
    const cur = d.current;
    const daily = d.daily || {};

    const items = [
      ["Sunrise", daily.sunrise ? formatClock(daily.sunrise[0]) : "--"],
      ["Sunset", daily.sunset ? formatClock(daily.sunset[0]) : "--"],
      ["UV index peak", daily.uv_index_max ? daily.uv_index_max[0].toFixed(1) : "--"],
      ["Pressure", cur.surface_pressure != null ? `${Math.round(cur.surface_pressure)} hPa` : "--"],
      ["Precipitation today", daily.precipitation_sum ? `${daily.precipitation_sum[0].toFixed(1)} mm` : "--"],
      ["High / Low", daily.temperature_2m_max ? `${formatTemp(daily.temperature_2m_max[0])} / ${formatTemp(daily.temperature_2m_min[0])}` : "--"]
    ];

    items.forEach(([label, value]) => {
      const row = document.createElement("div");
      row.className = "detail-row";
      const l = document.createElement("span");
      l.className = "detail-label";
      l.textContent = label;
      const v = document.createElement("span");
      v.className = "detail-value";
      v.textContent = value;
      row.appendChild(l);
      row.appendChild(v);
      el.detailRows.appendChild(row);
    });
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
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2400);
  }

  init();
})();
