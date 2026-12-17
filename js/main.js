/* Apariencia y carruseles compartidos por todas las páginas. */
(function () {
  "use strict";

  const root = document.documentElement;
  // Evita dobles inicializaciones si este script se incluye dos veces.
  if (root.dataset.appearanceInitialized === "true") return;
  root.dataset.appearanceInitialized = "true";

  const STORAGE_KEY = "casiel-appearance-v1";
  const PALETTES = [
    { id: "crimson", name: "Crimson" },
    { id: "ocean", name: "Ocean" },
    { id: "sage", name: "Sage" },
    { id: "monochrome", name: "Monochrome" }
  ];
  const MODES = [
    { id: "light", name: "Claro" },
    { id: "dark", name: "Oscuro" },
    { id: "auto", name: "Auto" }
  ];
  const media = typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function getStored() {
    let saved = {};
    let legacy = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
      legacy = localStorage.getItem("theme");
    } catch (_) {
      // El selector también funciona si el almacenamiento está bloqueado.
    }
    return {
      palette: PALETTES.some(p => p.id === saved.palette) ? saved.palette : "crimson",
      mode: MODES.some(m => m.id === saved.mode) ? saved.mode
        : (legacy === "dark" || legacy === "light" ? legacy : "light")
    };
  }

  let appearance = getStored();
  let syncControls = function () {};

  function getResolvedMode() {
    return appearance.mode === "auto"
      ? (media && media.matches ? "dark" : "light")
      : appearance.mode;
  }

  function applyAppearance(persist = false) {
    const mode = getResolvedMode();

    // Se aplica al html sin esperar DOMContentLoaded: evita el flash inicial.
    root.dataset.palette = appearance.palette;
    root.dataset.mode = mode;
    root.dataset.modePreference = appearance.mode;

    // Compatibilidad con las hojas y páginas que consultaban body.dark-mode.
    if (document.body) document.body.classList.toggle("dark-mode", mode === "dark");

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appearance));
      } catch (_) { /* Preferencia disponible al menos en la sesión actual. */ }
    }
    syncControls();
  }

  applyAppearance();

  if (media) {
    const onSystemChange = () => {
      if (appearance.mode === "auto") applyAppearance();
    };
    if (typeof media.addEventListener === "function") media.addEventListener("change", onSystemChange);
    else if (typeof media.addListener === "function") media.addListener(onSystemChange);
  }

  window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY || event.key === null) {
      appearance = getStored();
      applyAppearance();
    }
  });

  // Iconos propios en línea: no requieren fuentes, librerías ni CDN.
  const icon = (paths, extraClass = "") =>
    '<svg class="' + extraClass + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + paths + '</svg>';
  const paletteIcon = icon('<path d="M12 3a9 9 0 1 0 0 18h1.2a1.9 1.9 0 0 0 1.3-3.2 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3C21 6.9 17 3 12 3Z"/><circle cx="7.5" cy="11" r=".7"/><circle cx="10" cy="7.5" r=".7"/><circle cx="14" cy="7.2" r=".7"/><circle cx="17" cy="10" r=".7"/>');
  const chevron = icon('<path d="m6 9 6 6 6-6"/>', 'theme-chevron');
  const check = icon('<path d="m5 12 4 4L19 6"/>', 'theme-tick');
  const modeIcons = {
    light: icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>'),
    dark: icon('<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1 9 9 0 1 0 20.9 13.4Z"/>'),
    auto: icon('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>')
  };

  function createAppearanceSelector() {
    let trigger = document.getElementById("toggle-theme");
    const header = trigger ? trigger.closest("header") : document.querySelector("header");

    // También funciona en subpáginas que usan main.js y no tenían botón.
    if (!trigger) {
      if (!header) return;
      trigger = document.createElement("button");
      trigger.id = "toggle-theme";
      header.appendChild(trigger);
    }

    const wrapper = document.createElement("div");
    wrapper.className = "theme-switcher";
    trigger.before(wrapper);
    wrapper.appendChild(trigger);
    if (header) header.classList.add("has-theme-switcher");

    trigger.className = "theme-toggle";
    trigger.type = "button";
    trigger.setAttribute("aria-label", "Personalizar apariencia");
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", "appearance-panel");
    trigger.innerHTML = paletteIcon + '<span class="theme-trigger-label">Apariencia</span>' + chevron;

    const panel = document.createElement("div");
    panel.id = "appearance-panel";
    panel.className = "theme-panel";
    panel.hidden = true;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", "appearance-title");
    panel.innerHTML =
      '<h2 class="theme-panel-title" id="appearance-title">Personalizar apariencia</h2>' +
      '<div role="group" aria-labelledby="appearance-palette-label">' +
        '<span class="theme-group-label" id="appearance-palette-label">Tema de color</span>' +
        '<div class="theme-palette-grid">' +
          PALETTES.map(p => '<button type="button" class="theme-option" data-palette-choice="' + p.id + '" aria-pressed="false"><span class="theme-swatch" aria-hidden="true"></span><span>' + p.name + '</span>' + check + '</button>').join("") +
        '</div>' +
      '</div>' +
      '<div role="group" aria-labelledby="appearance-mode-label">' +
        '<span class="theme-group-label" id="appearance-mode-label">Modo de visualización</span>' +
        '<div class="theme-mode-row">' +
          MODES.map(m => '<button type="button" class="theme-mode-button" data-mode-choice="' + m.id + '" aria-pressed="false"' + (m.id === "auto" ? ' aria-label="Automático, según el sistema"' : '') + '>' + modeIcons[m.id] + '<span>' + m.name + '</span></button>').join("") +
        '</div>' +
      '</div>';
    wrapper.appendChild(panel);

    const paletteButtons = [...panel.querySelectorAll("[data-palette-choice]")];
    const modeButtons = [...panel.querySelectorAll("[data-mode-choice]")];

    syncControls = function () {
      paletteButtons.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.paletteChoice === appearance.palette)));
      modeButtons.forEach(btn => btn.setAttribute("aria-pressed", String(btn.dataset.modeChoice === appearance.mode)));
      const paletteName = PALETTES.find(p => p.id === appearance.palette).name;
      const modeName = MODES.find(m => m.id === appearance.mode).name;
      trigger.setAttribute("aria-label", "Personalizar apariencia: " + paletteName + ", " + modeName);
      trigger.title = paletteName + " · " + modeName;
    };

    function setOpen(open, restoreFocus = false) {
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
      if (restoreFocus) trigger.focus();
    }

    trigger.addEventListener("click", () => setOpen(panel.hidden));
    paletteButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        appearance.palette = btn.dataset.paletteChoice;
        applyAppearance(true);
      });
    });
    modeButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        appearance.mode = btn.dataset.modeChoice;
        applyAppearance(true);
      });
    });

    document.addEventListener("pointerdown", event => {
      if (!panel.hidden && !wrapper.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) {
        event.preventDefault();
        setOpen(false, true);
      }
    });
    // Permite salir del selector con Tab sin mantener el menú flotante abierto.
    wrapper.addEventListener("focusout", event => {
      if (!panel.hidden && event.relatedTarget && !wrapper.contains(event.relatedTarget)) setOpen(false);
    });

    applyAppearance();
  }

  function initCarousels() {
    document.querySelectorAll(".carousel").forEach(carousel => {
      const images = carousel.querySelectorAll("img");
      if (!images.length) return;
      let currentIndex = 0;
      images[currentIndex].classList.add("active");
      if (images.length === 1) return;
      setInterval(() => {
        images[currentIndex].classList.remove("active");
        currentIndex = (currentIndex + 1) % images.length;
        images[currentIndex].classList.add("active");
      }, 5000);
    });
  }

  function onReady() {
    applyAppearance();
    createAppearanceSelector();
    initCarousels();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onReady, { once: true });
  else onReady();
})();
