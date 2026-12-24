
"use strict";

/* =========================================
   FREDDO HOSTING - APP.JS
   Frontend controller
========================================= */

const API = {
  me: "/api/me",
  status: "/api/status",
  bots: "/api/bots",
  upload: "/api/bots/upload",
  logout: "/auth/logout"
};

const state = {
  user: null,
  bots: [],
  selectedBot: null,
  consoleTimer: null
};

const $ = (selector) => document.querySelector(selector);

async function request(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...options.headers
    }
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    throw new Error(
      typeof data === "object"
        ? data.error || data.message || "Er is iets misgegaan."
        : data
    );
  }

  return data;
}

function notify(message, type = "info") {
  let element = $("#freddo-notification");

  if (!element) {
    element = document.createElement("div");
    element.id = "freddo-notification";

    Object.assign(element.style, {
      position: "fixed",
      right: "20px",
      bottom: "20px",
      zIndex: "99999",
      padding: "15px 20px",
      borderRadius: "10px",
      color: "white",
      background: "#25254b",
      border: "1px solid #8271ff",
      boxShadow: "0 5px 25px #0008",
      maxWidth: "90vw"
    });

    document.body.appendChild(element);
  }

  element.textContent = message;
  element.dataset.type = type;

  clearTimeout(element.timeout);
  element.timeout = setTimeout(() => element.remove(), 4000);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

/* =========================================
   AUTHENTICATION
========================================= */

async function loadUser() {
  try {
    const data = await request(API.me);
    state.user = data.user || null;

    renderUser();
    return state.user;
  } catch (error) {
    console.error("Loginstatus:", error);
    notify("Kan de loginstatus niet ophalen.", "error");
    return null;
  }
}

function renderUser() {
  const loginButton = $("#loginBtn");
  const dashboard = $("#dashboard");
  const userInfo = $("#userInfo");

  if (loginButton) {
    loginButton.style.display = state.user ? "none" : "";
  }

  if (dashboard) {
    dashboard.style.display = state.user ? "block" : "none";
  }

  if (userInfo && state.user) {
    userInfo.textContent = `Ingelogd als: ${state.user.username}`;
  }

  document.querySelectorAll("[data-user-name]").forEach((element) => {
    element.textContent = state.user?.username || "Gast";
  });
}

function discordLogin() {
  window.location.assign("/auth/discord");
}

async function logout() {
  try {
    await request(API.logout, { method: "POST" });
    state.user = null;
    window.location.reload();
  } catch (error) {
    notify(error.message, "error");
  }
}

/* =========================================
   SERVER STATUS
========================================= */

async function loadServerStatus() {
  try {
    const data = await request(API.status);

    document.querySelectorAll("[data-server-status]").forEach((element) => {
      element.textContent = data.status || "Onbekend";
      element.dataset.status = data.status || "unknown";
    });

    document.querySelectorAll("[data-server-uptime]").forEach((element) => {
      element.textContent = formatDuration(data.uptime || 0);
    });
  } catch {
    document.querySelectorAll("[data-server-status]").forEach((element) => {
      element.textContent = "Offline";
    });
  }
}

function formatDuration(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  return `${days}d ${hours}u ${minutes}m`;
}

/* =========================================
   BOT MANAGEMENT
========================================= */

async function loadBots() {
  if (!state.user) return;

  try {
    const data = await request(API.bots);
    state.bots = Array.isArray(data.bots) ? data.bots : [];
    renderBots();
  } catch (error) {
    notify("Bots laden mislukt: " + error.message, "error");
  }
}

function renderBots() {
  const container = $("#botList");
  if (!container) return;

  if (!state.bots.length) {
    container.textContent = "Je hebt nog geen bots toegevoegd.";
    return;
  }

  container.replaceChildren();

  state.bots.forEach((bot) => {
    const card = document.createElement("article");
    card.className = "bot-card";

    const title = document.createElement("h3");
    title.textContent = bot.name || "Mijn bot";

    const status = document.createElement("p");
    status.textContent = "Status: " + (bot.status || "Onbekend");

    const controls = document.createElement("div");

    const actions = [
      ["Start", "start"],
      ["Stop", "stop"],
      ["Herstart", "restart"],
      ["Console", "console"]
    ];

    actions.forEach(([label, action]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        if (action === "console") {
          selectBot(bot.id);
        } else {
          controlBot(bot.id, action);
        }
      });
      controls.appendChild(button);
    });

    card.append(title, status, controls);
    container.appendChild(card);
  });
}

async function controlBot(botId, action) {
  if (!["start", "stop", "restart"].includes(action)) return;

  try {
    await request(`${API.bots}/${encodeURIComponent(botId)}/${action}`, {
      method: "POST"
    });

    notify(`Bot ${action} opdracht verzonden.`);
    await loadBots();
  } catch (error) {
    notify(error.message, "error");
  }
}

/* =========================================
   UPLOAD
========================================= */

async function uploadBot(fileInput, runtimeInput, nameInput) {
  if (!state.user) {
    notify("Log eerst in met Discord.", "error");
    return;
  }

  const file = fileInput?.files?.[0];
  const runtime = runtimeInput?.value;
  const name = nameInput?.value?.trim();

  if (!file) {
    notify("Selecteer eerst een ZIP-bestand.", "error");
    return;
  }

  if (!["node", "python"].includes(runtime)) {
    notify("Selecteer Node.js of Python.", "error");
    return;
  }

  if (!name) {
    notify("Geef je bot een naam.", "error");
    return;
  }

  if (!file.name.toLowerCase().endsWith(".zip")) {
    notify("Upload uitsluitend een ZIP-projectbestand.", "error");
    return;
  }

  if (file.size > 25 * 1024 * 1024) {
    notify("Het ZIP-bestand mag maximaal 25 MB zijn.", "error");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("runtime", runtime);
  formData.append("name", name);

  try {
    const result = await request(API.upload, {
      method: "POST",
      body: formData
    });

    notify(result.message || "Upload ontvangen.");
    fileInput.value = "";
    if (nameInput) nameInput.value = "";

    await loadBots();
  } catch (error) {
    notify("Upload mislukt: " + error.message, "error");
  }
}

/* =========================================
   CONSOLE
========================================= */

async function selectBot(botId) {
  state.selectedBot = botId;

  const panel = $("#consolePanel");
  if (panel) panel.style.display = "block";

  await loadConsole();
  startConsolePolling();
}

async function loadConsole() {
  if (!state.selectedBot) return;

  try {
    const data = await request(
      `${API.bots}/${encodeURIComponent(state.selectedBot)}/logs`
    );

    const output = $("#consoleOutput");
    if (output) {
      output.textContent = Array.isArray(data.logs)
        ? data.logs.join("\n")
        : data.logs || "Nog geen console-uitvoer.";

      output.scrollTop = output.scrollHeight;
    }
  } catch (error) {
    console.error("Console:", error);
  }
}

function startConsolePolling() {
  stopConsolePolling();

  state.consoleTimer = setInterval(loadConsole, 3000);
}

function stopConsolePolling() {
  if (state.consoleTimer) {
    clearInterval(state.consoleTimer);
    state.consoleTimer = null;
  }
}

/* =========================================
   EVENT LISTENERS
========================================= */

function bindEvents() {
  $("#loginBtn")?.addEventListener("click", discordLogin);
  $("#logoutBtn")?.addEventListener("click", logout);

  $("#uploadForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();

    await uploadBot(
      $("#botFile"),
      $("#botRuntime"),
      $("#botName")
    );
  });

  $("#consoleClose")?.addEventListener("click", () => {
    stopConsolePolling();

    const panel = $("#consolePanel");
    if (panel) panel.style.display = "none";

    state.selectedBot = null;
  });

  $("#refreshBots")?.addEventListener("click", loadBots);
}

/* =========================================
   INITIALIZATION
========================================= */

async function initializeFreddo() {
  bindEvents();

  await loadUser();
  await loadServerStatus();

  if (state.user) {
    await loadBots();
  }

  setInterval(loadServerStatus, 15000);
}

document.addEventListener("DOMContentLoaded", initializeFreddo);
