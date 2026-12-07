import "./index.css";
import { localApi } from "./local-api.js";

console.log("SmartPod iniciado correctamente");

const root = document.querySelector("#root");
const toastRoot = document.querySelector("#toast-root");

const state = {
  view: "login",
  plants: [],
  plant: null,
  history: [],
  pollTimer: null,
  wasWatering: false,
  useLocalApi: false,
};

const icons = {
  leaf: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 3.2C12.5 3 5.5 6 4.1 12.4c-.5 2.3.2 4.3 1.7 5.7M20.8 3.2c.3 7.7-3.4 13-9 13.5-2.4.2-4.6-.8-5.9-2.7M20.8 3.2C14 7 9.2 11.7 5.1 19.8"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>`,
  wifi: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6a10.7 10.7 0 0 1 14 0M2 9.2a15 15 0 0 1 20 0M8.7 16a5.2 5.2 0 0 1 6.6 0M12 20h.01"/></svg>`,
  drop: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2S5.5 9.2 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 9.2 12 2 12 2Z"/></svg>`,
  tank: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14v15H5zM8 2h8M9 16c1.3-2 2.7-2 4 0 1.3 2 2.7 2 4 0"/></svg>`,
  battery: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h15v10H4zM21 10v4M12.5 9 9 13h3l-.5 3 3.5-4h-3z"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17.5h.01"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`,
  user: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6M14 8l4 4-4 4M8 12h10"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>`,
};

function icon(name, className = "") {
  return `<span class="icon ${className}">${icons[name]}</span>`;
}

async function api(url, options = {}) {
  if (state.useLocalApi) return localApi(url, options);

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    });
  } catch {
    state.useLocalApi = true;
    return localApi(url, options);
  }

  const contentType = response.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    state.useLocalApi = true;
    return localApi(url, options);
  }

  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "No se pudo conectar con el servidor");
  return data;
}

function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-mark">${type === "success" ? "✓" : "!"}</span><span>${message}</span>`;
  toastRoot.append(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  }, 3500);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showDialog(content) {
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `<section class="app-modal" role="dialog" aria-modal="true">${content}</section>`;
  root.append(overlay);

  const close = () => {
    document.removeEventListener("keydown", handleKeydown);
    overlay.remove();
  };
  const handleKeydown = (event) => {
    if (event.key === "Escape") close();
  };
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay || event.target.closest("[data-modal-close]")) close();
  });
  document.addEventListener("keydown", handleKeydown);
  window.requestAnimationFrame(() => overlay.querySelector("input, button")?.focus());
  return { overlay, close };
}

function stopPolling() {
  if (state.pollTimer) window.clearInterval(state.pollTimer);
  state.pollTimer = null;
}

function renderLogin() {
  stopPolling();
  state.view = "login";
  root.innerHTML = `
    <main class="login-screen">
      <section class="login-visual" aria-hidden="true">
        <div class="visual-shape shape-one"></div>
        <div class="visual-shape shape-two"></div>
        <div class="brand-lockup light">
          <div class="brand-mark">${icon("leaf")}</div>
          <span>SmartPot</span>
        </div>
        <div class="visual-copy">
          <span class="eyebrow">CULTIVA CON INTELIGENCIA</span>
          <h2>El cuidado perfecto,<br />incluso cuando no estás.</h2>
          <p>Sensores precisos. Riego automático. Plantas felices.</p>
        </div>
      </section>
      <section class="phone-shell login-panel">
        <div class="mobile-login-brand">
          <div class="brand-mark">${icon("leaf")}</div>
          <span>SmartPot</span>
        </div>
        <div class="login-content">
          <div class="login-heading">
            <span class="login-kicker">BIENVENIDO DE NUEVO</span>
            <h1>Cuida de lo que crece.</h1>
            <p>Accede a tu jardín inteligente.</p>
          </div>
          <form id="login-form" class="login-form">
            <label>
              <span>Correo electrónico</span>
              <span class="input-wrap">${icon("user")}<input name="username" type="email" value="admin@smartpot.es" autocomplete="username" required /></span>
            </label>
            <label>
              <span>Contraseña</span>
              <span class="input-wrap">${icon("lock")}<input name="password" type="password" value="smartpot" autocomplete="current-password" required /></span>
            </label>
            <div class="login-meta"><label class="remember"><input type="checkbox" checked /> <span>Recordarme</span></label><button type="button" class="text-button">¿Olvidaste tu contraseña?</button></div>
            <button class="primary-button login-button" type="submit"><span>Entrar a mi jardín</span><span class="button-arrow">→</span></button>
            <p class="demo-note"><span></span> Acceso demo preparado para un clic</p>
          </form>
        </div>
        <p class="login-footer">SmartPot IoT · Conexión cifrada</p>
      </section>
    </main>`;

  document.querySelector("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("button[type=submit]");
    const formData = new FormData(event.currentTarget);
    button.disabled = true;
    button.querySelector("span").textContent = "Conectando...";
    try {
      await api("/api/login", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(formData)),
      });
      await loadPlants();
    } catch (error) {
      showToast(error.message, "error");
      button.disabled = false;
      button.querySelector("span").textContent = "Entrar a mi jardín";
    }
  });
}

async function loadPlants() {
  try {
    const data = await api("/api/macetas");
    state.plants = data.plants;
    renderPlantList();
  } catch (error) {
    showToast(error.message, "error");
  }
}

function moistureStatus(plant) {
  if (plant.moisture < plant.minThreshold) return { label: "Necesita agua", tone: "danger" };
  if (plant.moisture >= plant.maxThreshold) return { label: "Humedad óptima", tone: "good" };
  return { label: "Nivel estable", tone: "blue" };
}

function renderPlantList() {
  stopPolling();
  state.view = "list";
  const cards = state.plants
    .map((plant) => {
      const status = moistureStatus(plant);
      return `
        <button class="plant-card" data-plant="${plant.id}">
          <img src="${plant.image}" alt="${escapeHtml(plant.name)} en maceta" />
          <span class="plant-card-body">
            <span class="plant-name-row"><strong>${escapeHtml(plant.name)}</strong><span class="online-pill"><i></i> Online</span></span>
            <span class="plant-location">${escapeHtml(plant.location)}</span>
            <span class="moisture-row"><span class="moisture-icon">${icon("drop")}</span><span><b>${plant.moisture}%</b><small>${status.label}</small></span></span>
            <span class="meter"><i class="${status.tone}" style="width:${plant.moisture}%"></i></span>
          </span>
          <span class="card-chevron">${icon("chevron")}</span>
        </button>`;
    })
    .join("");

  root.innerHTML = `
    <main class="app-canvas">
      <section class="phone-shell list-screen">
        <header class="list-header">
          <div class="brand-lockup"><div class="brand-mark">${icon("leaf")}</div><span>SmartPot</span></div>
          <button class="icon-button" id="logout-button" aria-label="Cerrar sesión">${icon("logout")}</button>
        </header>
        <div class="list-content">
          <div class="welcome-row">
            <div><span class="section-kicker">MI JARDÍN</span><h1>Buenos días, Carlos.</h1><p>Todo crece bien por aquí.</p></div>
            <div class="avatar">C<span></span></div>
          </div>
          <div class="overview-card">
            <div><span class="overview-icon">${icon("leaf")}</span><span><b>${state.plants.length} macetas</b><small>conectadas y activas</small></span></div>
            <span class="overview-status"><i></i> Sistema estable</span>
          </div>
          <div class="list-title"><h2>Mis macetas</h2><span>${state.plants.length} dispositivos</span></div>
          <div class="plant-list">${cards}</div>
          <button class="add-plant" id="add-plant"><span>+</span><span><b>Añadir nueva maceta</b><small>Vincular dispositivo SmartPot</small></span></button>
        </div>
        <nav class="bottom-nav"><button class="active">${icon("leaf")}<span>Jardín</span></button><button id="settings-shortcut">${icon("settings")}<span>Ajustes</span></button></nav>
      </section>
    </main>`;

  document.querySelectorAll("[data-plant]").forEach((card) => {
    card.addEventListener("click", () => openPlant(card.dataset.plant));
  });
  document.querySelector("#add-plant").addEventListener("click", openAddPlantDialog);
  document.querySelector("#settings-shortcut").addEventListener("click", openSettingsDialog);
  document.querySelector("#logout-button").addEventListener("click", renderLogin);
}

function openAddPlantDialog() {
  const { overlay, close } = showDialog(`
    <header class="modal-header">
      <span class="modal-mark">${icon("leaf")}</span>
      <span><span class="section-kicker">NUEVO DISPOSITIVO</span><h2>Vincular una maceta</h2></span>
      <button class="modal-close" type="button" data-modal-close aria-label="Cerrar">${icon("close")}</button>
    </header>
    <p class="modal-intro">Añade los datos de tu planta. El nuevo SmartPot aparecerá conectado y listo para configurar.</p>
    <form class="add-plant-form" id="add-plant-form">
      <label><span>Nombre de la planta</span><input name="name" maxlength="30" placeholder="Ej. Lavanda" autocomplete="off" required /></label>
      <label><span>Ubicación</span><input name="location" maxlength="30" placeholder="Ej. Dormitorio" autocomplete="off" required /></label>
      <fieldset>
        <legend>Aspecto de la planta</legend>
        <div class="plant-style-options">
          <label><input type="radio" name="imageKey" value="leafy" checked /><img src="https://images.unsplash.com/photo-1615213612138-4d1195b1c0e7?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=180&h=180" alt="Planta frondosa" /><span>Frondosa</span></label>
          <label><input type="radio" name="imageKey" value="clay" /><img src="https://images.unsplash.com/photo-1615213861173-21494d7354de?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=180&h=180" alt="Planta en maceta de barro" /><span>Clásica</span></label>
          <label><input type="radio" name="imageKey" value="cactus" /><img src="https://images.unsplash.com/photo-1757259246003-3cb77775d5c7?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=180&h=180" alt="Cactus en maceta" /><span>Cactus</span></label>
        </div>
      </fieldset>
      <button class="primary-button modal-submit" type="submit">Vincular SmartPot <span>→</span></button>
    </form>
  `);

  overlay.querySelector("#add-plant-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector("[type=submit]");
    const formData = new FormData(event.currentTarget);
    button.disabled = true;
    button.firstChild.textContent = "Vinculando... ";
    try {
      const data = await api("/api/macetas", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(formData)),
      });
      state.plants = [...state.plants, data.plant];
      close();
      renderPlantList();
      showToast(`${data.plant.name} se ha vinculado correctamente`);
    } catch (error) {
      showToast(error.message, "error");
      button.disabled = false;
      button.firstChild.textContent = "Vincular SmartPot ";
    }
  });
}

function openSettingsDialog() {
  const options = state.plants
    .map(
      (plant) => `
        <button class="settings-plant-option" type="button" data-settings-plant="${plant.id}">
          <img src="${plant.image}" alt="" />
          <span><b>${escapeHtml(plant.name)}</b><small>${escapeHtml(plant.location)} · Rango ${plant.minThreshold}%–${plant.maxThreshold}%</small></span>
          ${icon("chevron")}
        </button>`,
    )
    .join("");
  const { overlay, close } = showDialog(`
    <header class="modal-header">
      <span class="modal-mark blue">${icon("settings")}</span>
      <span><span class="section-kicker">CONFIGURACIÓN</span><h2>Ajustes de riego</h2></span>
      <button class="modal-close" type="button" data-modal-close aria-label="Cerrar">${icon("close")}</button>
    </header>
    <p class="modal-intro">Elige la maceta cuyos umbrales y riego automático quieres configurar.</p>
    <div class="settings-plant-list">${options}</div>
  `);

  overlay.querySelectorAll("[data-settings-plant]").forEach((button) => {
    button.addEventListener("click", async () => {
      const plantId = button.dataset.settingsPlant;
      close();
      await openPlant(plantId);
      document
        .querySelector(".threshold-card")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

async function openPlant(id) {
  try {
    const [plantData, historyData] = await Promise.all([
      api(`/api/macetas/${id}`),
      api(`/api/historial?plantId=${encodeURIComponent(id)}`),
    ]);
    state.plant = plantData.plant;
    state.history = historyData.history;
    state.wasWatering = Boolean(plantData.plant.watering);
    state.view = "detail";
    renderDetail();
    stopPolling();
    state.pollTimer = window.setInterval(pollPlant, 350);
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function pollPlant() {
  if (state.view !== "detail" || !state.plant) return;
  try {
    const data = await api(`/api/macetas/${state.plant.id}`);
    const isWatering = Boolean(data.plant.watering);
    const completed = state.wasWatering && !isWatering;
    const hasChanged = JSON.stringify(data.plant) !== JSON.stringify(state.plant);
    state.wasWatering = isWatering;
    state.plant = data.plant;
    if (hasChanged) renderDetail();
    if (completed) showToast("Riego completado con éxito");
  } catch {
    // A transient polling failure should not interrupt the current screen.
  }
}

function formatHistoryTimestamp(timestamp) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(timestamp));
}

async function refreshHistory() {
  if (!state.plant) return;
  const data = await api(`/api/historial?plantId=${encodeURIComponent(state.plant.id)}`);
  state.history = data.history;
}

function renderDetail() {
  const plant = state.plant;
  if (!plant) return;
  const watering = Boolean(plant.watering);
  const circumference = 515;
  const offset = circumference - (plant.moisture / 100) * circumference;
  const alert = plant.alert
    ? `<div class="alert-banner ${plant.alert.level}">${icon("alert")}<span><b>${plant.alert.type === "tank" ? "Depósito casi vacío" : "Alerta de humedad"}</b><small>${plant.alert.message}</small></span></div>`
    : "";
  const historyRows = state.history.length
    ? state.history
        .map(
          (entry) => `
            <li class="history-row">
              <time datetime="${entry.timestamp}">${formatHistoryTimestamp(entry.timestamp)}</time>
              <div class="history-event"><i class="history-dot ${entry.tone}"></i><span>${entry.event}</span></div>
              <span class="history-status ${entry.tone}">${entry.status}</span>
            </li>`,
        )
        .join("")
    : `<li class="history-empty">Aún no hay señales ni registros para esta maceta.</li>`;

  root.innerHTML = `
    <main class="app-canvas">
      <section class="phone-shell detail-screen">
        <header class="detail-header">
          <button class="icon-button" id="back-button" aria-label="Volver">${icon("arrow")}</button>
          <div><span>Panel de control</span><h1>${escapeHtml(plant.name)}</h1></div>
          <span class="connection-dot" title="Dispositivo online"><i></i></span>
        </header>
        <div class="detail-content">
          ${alert}
          <section class="moisture-hero">
            <span class="section-kicker">HUMEDAD DEL SUELO</span>
            <div class="moisture-gauge ${plant.moisture < plant.minThreshold ? "low" : ""}">
              <svg viewBox="0 0 190 190" aria-hidden="true"><circle class="gauge-track" cx="95" cy="95" r="82"></circle><circle class="gauge-progress" cx="95" cy="95" r="82" style="stroke-dashoffset:${offset}"></circle></svg>
              <div class="gauge-value">${icon("drop")}<strong>${plant.moisture}<sup>%</sup></strong><span>${watering ? "SUBIENDO" : plant.moisture < plant.minThreshold ? "NIVEL BAJO" : "NIVEL ACTUAL"}</span></div>
            </div>
            <p>Rango ideal: <b>${plant.minThreshold}% – ${plant.maxThreshold}%</b></p>
            <small>Actualizado en tiempo real</small>
          </section>

          <section class="status-section">
            <div class="section-heading"><h2>Estado del sistema</h2><span>En directo <i></i></span></div>
            <div class="status-grid">
              <article class="status-card"><span class="status-icon green">${icon("wifi")}</span><span><small>CONEXIÓN WI-FI</small><b class="green-text">Online</b><em>Señal excelente</em></span></article>
              <article class="status-card ${watering ? "watering-card" : ""}"><span class="status-icon ${watering ? "blue pulse" : "neutral"}">${icon("drop")}</span><span><small>ESTADO DE BOMBA</small><b class="${watering ? "watering-text" : ""}">${watering ? "REGANDO..." : "Apagada"}</b><em>${watering ? "Riego en curso" : "Lista para regar"}</em></span></article>
              <article class="status-card ${plant.tank <= 10 ? "critical-card" : ""}"><span class="status-icon ${plant.tank <= 10 ? "red" : "blue"}">${icon("tank")}</span><span><small>DEPÓSITO DE AGUA</small><b>${plant.tank}%</b><em>${plant.tank <= 10 ? "Rellenar ahora" : "Nivel suficiente"}</em></span></article>
              <article class="status-card"><span class="status-icon amber">${icon("battery")}</span><span><small>BATERÍA / SOLAR</small><b>${plant.battery}%</b><em>${plant.charging ? "Cargando" : "En batería"}</em></span></article>
            </div>
          </section>

          <button class="water-button ${watering ? "is-watering" : ""}" id="water-button" ${watering || plant.tank <= 10 ? "disabled" : ""}>
            <span class="water-button-icon">${icon("drop")}</span>
            <span><b>${watering ? "REGANDO..." : "REGAR AHORA"}</b><small>${watering ? "Enviando agua a la planta" : plant.tank <= 10 ? "Depósito sin agua suficiente" : "Activar bomba durante 5 segundos"}</small></span>
            ${watering ? '<i class="button-loader"></i>' : '<span class="water-arrow">→</span>'}
          </button>

          <section class="threshold-card">
            <div class="threshold-title"><span class="status-icon soft">${icon("settings")}</span><span><h2>Riego automático</h2><p>Configura cuándo debe actuar la bomba.</p></span><span class="auto-pill">ACTIVO</span></div>
            <form id="threshold-form">
              <div class="range-block"><div><label for="min-range">Humedad mínima</label><output id="min-output">${plant.minThreshold}%</output></div><input id="min-range" name="minimum" type="range" min="20" max="75" value="${plant.minThreshold}" /><p>La bomba se activa por debajo de este nivel.</p></div>
              <div class="range-block"><div><label for="max-range">Humedad máxima</label><output id="max-output">${plant.maxThreshold}%</output></div><input id="max-range" name="maximum" type="range" min="30" max="90" value="${plant.maxThreshold}" /><p>La bomba se detiene al alcanzar este nivel.</p></div>
              <button class="save-button" type="submit">Guardar configuración</button>
            </form>
          </section>

          <section class="simulator-panel">
            <div class="simulator-heading"><span class="simulator-icon">⌁</span><span><h2>Simulador de señales IoT</h2><p>Herramientas de testeo del dispositivo</p></span><span class="test-pill">TEST</span></div>
            <div class="simulator-actions">
              <button data-signal="low-moisture">${icon("drop")}<span><b>Simular caída de humedad</b><small>Enviar lectura crítica · 30%</small></span></button>
              <button data-signal="empty-tank">${icon("alert")}<span><b>Simular tanque vacío</b><small>Enviar nivel crítico · 10%</small></span></button>
              <button class="refill-action" data-signal="fill-tank">${icon("tank")}<span><b>Llenar tanque de agua</b><small>Restablecer depósito · 100%</small></span></button>
            </div>
          </section>
          <section class="history-card" aria-labelledby="history-title">
            <div class="history-heading">
              <span>
                <span class="section-kicker">ACTIVIDAD RECIENTE</span>
                <h2 id="history-title">Historial de señales y registros</h2>
              </span>
              <span class="live-history"><i></i> En directo</span>
            </div>
            <ul class="history-list">${historyRows}</ul>
          </section>
          <p class="device-id"><i></i> SmartPot SP-04A2 · Firmware 2.4.1</p>
        </div>
      </section>
    </main>`;

  bindDetailEvents();
}

function bindDetailEvents() {
  const plant = state.plant;
  document.querySelector("#back-button").addEventListener("click", async () => {
    stopPolling();
    await loadPlants();
  });
  document.querySelector("#water-button").addEventListener("click", waterNow);

  const minRange = document.querySelector("#min-range");
  const maxRange = document.querySelector("#max-range");
  minRange.addEventListener("input", () => {
    document.querySelector("#min-output").value = `${minRange.value}%`;
  });
  maxRange.addEventListener("input", () => {
    document.querySelector("#max-output").value = `${maxRange.value}%`;
  });
  document.querySelector("#threshold-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const data = await api(`/api/macetas/${plant.id}/umbrales`, {
        method: "PUT",
        body: JSON.stringify({ minimum: Number(minRange.value), maximum: Number(maxRange.value) }),
      });
      state.plant = data.plant;
      await refreshHistory();
      renderDetail();
      showToast("Configuración guardada");
    } catch (error) {
      showToast(error.message, "error");
    }
  });
  document.querySelectorAll("[data-signal]").forEach((button) => {
    button.addEventListener("click", () => simulateSignal(button.dataset.signal, button));
  });
}

async function waterNow() {
  if (!state.plant || state.plant.watering) return;
  try {
    const data = await api("/api/regar", {
      method: "POST",
      body: JSON.stringify({ plantId: state.plant.id }),
    });
    state.plant = data.plant;
    state.wasWatering = true;
    await refreshHistory();
    renderDetail();
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function simulateSignal(type, button) {
  if (!state.plant) return;
  button.disabled = true;
  try {
    const data = await api("/api/senales", {
      method: "POST",
      body: JSON.stringify({ plantId: state.plant.id, type }),
    });
    state.plant = data.plant;
    state.wasWatering = Boolean(data.plant.watering);
    await refreshHistory();
    renderDetail();
    const messages = {
      "low-moisture": "Señal recibida: riego automático activado",
      "empty-tank": "Alerta crítica de depósito activada",
      "fill-tank": "Depósito de agua rellenado al 100%",
    };
    showToast(
      messages[type] ?? "Señal procesada correctamente",
      type === "empty-tank" ? "error" : "success",
    );
  } catch (error) {
    showToast(error.message, "error");
    button.disabled = false;
  }
}

renderLogin();
