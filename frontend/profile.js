(() => {
  "use strict";

  const el = {
    form: document.getElementById("profileForm"),
    name: document.getElementById("profileName"),
    role: document.getElementById("profileRole"),
    email: document.getElementById("profileEmail"),
    phone: document.getElementById("profilePhone"),
    location: document.getElementById("profileLocation"),
    bio: document.getElementById("profileBio"),
    clearBtn: document.getElementById("clearProfileBtn"),
    previewAvatar: document.getElementById("previewAvatar"),
    previewName: document.getElementById("previewName"),
    previewMeta: document.getElementById("previewMeta"),
    accountSummary: document.getElementById("accountSummary"),
    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  function init() {
    const profile = window.AppShell.getProfile();
    el.name.value = profile.name;
    el.role.value = profile.role;
    el.email.value = profile.email;
    el.phone.value = profile.phone;
    el.location.value = profile.location;
    el.bio.value = profile.bio;
    renderPreview();
    renderSummary();

    [el.name, el.role, el.email, el.location].forEach((input) => {
      input.addEventListener("input", renderPreview);
    });

    el.form.addEventListener("submit", (e) => {
      e.preventDefault();
      window.AppShell.saveProfile({
        name: el.name.value,
        role: el.role.value,
        email: el.email.value,
        phone: el.phone.value,
        location: el.location.value,
        bio: el.bio.value
      });
      renderPreview();
      renderSummary();
      showToast("Profile saved");
    });

    el.clearBtn.addEventListener("click", () => {
      el.name.value = "";
      el.role.value = "";
      el.email.value = "";
      el.phone.value = "";
      el.location.value = "";
      el.bio.value = "";
      window.AppShell.saveProfile({});
      renderPreview();
      renderSummary();
      showToast("Profile cleared");
    });
  }

  function renderPreview() {
    const name = el.name.value.trim();
    const role = el.role.value.trim();
    const location = el.location.value.trim();
    const email = el.email.value.trim();

    el.previewAvatar.textContent = window.AppShell.getInitials(name);
    el.previewName.textContent = name || "Guest user";
    el.previewMeta.textContent = [role, location].filter(Boolean).join(" · ")
      || email
      || "Add your name to personalize the greeting";
  }

  function renderSummary() {
    const keys = window.AppShell.STORAGE_KEYS;
    let noteCount = 0;
    try {
      const notes = JSON.parse(localStorage.getItem(keys.guestNotes) || "{}");
      noteCount = Object.keys(notes).length;
    } catch {
      noteCount = 0;
    }

    let syncLabel = "Guest (local)";
    try {
      const sync = JSON.parse(localStorage.getItem(keys.syncSettings) || "{}");
      if (sync && sync.syncEnabled && sync.workspace) {
        syncLabel = `Sync · ${sync.workspace}`;
      }
    } catch {
      // keep default
    }

    let cityLabel = "Vijayawada";
    try {
      const city = JSON.parse(localStorage.getItem(keys.weatherCity) || "null");
      if (city && city.name) cityLabel = city.name;
    } catch {
      // keep default
    }

    let unit = "°C";
    try {
      const savedUnit = localStorage.getItem(keys.weatherUnit);
      if (savedUnit === "F") unit = "°F";
    } catch {
      // keep default
    }

    const theme = window.AppShell.getTheme() === "dark" ? "Dark" : "Light";

    const rows = [
      ["Greeting preview", window.AppShell.getGreeting(el.name.value.trim())],
      ["Mobile number", el.phone.value.trim() || "Not set"],
      ["Local notes saved", String(noteCount)],
      ["Storage mode", syncLabel],
      ["Weather city", `${cityLabel} (${unit})`],
      ["Appearance", theme]
    ];

    el.accountSummary.innerHTML = "";
    rows.forEach(([label, value]) => {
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
      el.accountSummary.appendChild(row);
    });
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add("hidden"), 2400);
  }

  init();
})();
