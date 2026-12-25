require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const DOMAIN = String(process.env.DOMAIN || "spamuraai.com").toLowerCase();
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");
const DEFAULT_TTL_HOURS = Math.max(1, Number(process.env.DEFAULT_TTL_HOURS || 24));

if (process.env.TRUST_PROXY === "true") app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(cors({ origin: process.env.APP_ORIGIN || `http://localhost:${PORT}` }));
app.use(express.json({ limit: "1mb" }));

fs.mkdirSync(DATA_DIR, { recursive: true });

function loadStore() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return { inboxes: [], messages: [] };
  }
}
let store = loadStore();

function saveStore() {
  const temp = DATA_FILE + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(temp, DATA_FILE);
}

function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}
function normalizeLocalPart(value) {
  return String(value || "").toLowerCase().trim();
}
function validLocalPart(value) {
  return /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/.test(value);
}
function getBearer(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : "";
}
function findInboxByToken(token) {
  if (!token) return null;
  return store.inboxes.find(x => x.accessTokenHash === hash(token)) || null;
}
function hash(value) {
  return crypto.createHash("sha256").update(String(value)).digest("hex");
}
function publicInbox(inbox) {
  return {
    id: inbox.id,
    address: inbox.address,
    createdAt: inbox.createdAt,
    expiresAt: inbox.expiresAt,
    expired: Date.now() >= inbox.expiresAt
  };
}
function authorize(req, res, next) {
  const inbox = findInboxByToken(getBearer(req));
  if (!inbox || Date.now() >= inbox.expiresAt) {
    return res.status(401).json({ error: "Inbox niet gevonden, verlopen of toegangstoken ongeldig." });
  }
  req.inbox = inbox;
  next();
}
const clients = new Map();
function publish(inboxId, event, data) {
  const set = clients.get(inboxId);
  if (!set) return;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const response of set) response.write(payload);
}
function cleanText(value, max = 50000) {
  return String(value || "").replace(/\u0000/g, "").slice(0, max);
}
function parseInbound(payload) {
  // Generic webhook shape. Map your provider's webhook fields to these names if needed.
  const to = payload.to || payload.recipient || payload.email || payload.envelope?.to?.[0];
  const from = payload.from || payload.sender || payload.envelope?.from;
  const subject = payload.subject || "(geen onderwerp)";
  const text = payload.text || payload.textBody || payload.body?.text || "";
  const html = payload.html || payload.htmlBody || payload.body?.html || "";
  return { to: String(to || "").toLowerCase().trim(), from: cleanText(from, 500), subject: cleanText(subject, 500), text: cleanText(text), html: cleanText(html) };
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    domain: DOMAIN,
    inboundWebhookConfigured: Boolean(process.env.WEBHOOK_SECRET),
    initialInboxClaimConfigured: Boolean(process.env.INITIAL_INBOX_KEY),
    message: "Backend actief. E-mailontvangst werkt pas na provider- en DNS-configuratie."
  });
});

app.post("/api/inboxes/claim-initial", (req, res) => {
  const configuredKey = process.env.INITIAL_INBOX_KEY;
  if (!configuredKey || !crypto.timingSafeEqual(
    Buffer.from(String(req.body.key || "")),
    Buffer.from(String(configuredKey))
  )) {
    return res.status(403).json({ error: "Ongeldige initialisatiecode." });
  }
  let inbox = store.inboxes.find(x => x.address === `cbq93@${DOMAIN}`);
  if (!inbox) {
    const accessToken = randomToken();
    inbox = {
      id: crypto.randomUUID(),
      address: `cbq93@${DOMAIN}`,
      accessTokenHash: hash(accessToken),
      createdAt: Date.now(),
      expiresAt: Date.now() + 3650 * 24 * 60 * 60 * 1000,
      permanent: true
    };
    store.inboxes.push(inbox);
    saveStore();
    return res.json({ inbox: publicInbox(inbox), accessToken });
  }
  return res.status(409).json({ error: "De initiële inbox is al geclaimd. Gebruik het eerder opgeslagen toegangstoken." });
});

app.post("/api/inboxes", (req, res) => {
  const requested = normalizeLocalPart(req.body.localPart);
  const localPart = requested || `sp${crypto.randomBytes(5).toString("hex")}`;
  if (!validLocalPart(localPart)) {
    return res.status(400).json({ error: "Gebruik 3-32 tekens: letters, cijfers, punt, streepje of underscore." });
  }
  const address = `${localPart}@${DOMAIN}`;
  if (store.inboxes.some(x => x.address === address)) {
    return res.status(409).json({ error: "Dit e-mailadres bestaat al. Kies een ander adres." });
  }
  const accessToken = randomToken();
  const now = Date.now();
  const ttl = Math.min(168, Math.max(1, Number(req.body.ttlHours || DEFAULT_TTL_HOURS)));
  const inbox = {
    id: crypto.randomUUID(),
    address,
    accessTokenHash: hash(accessToken),
    createdAt: now,
    expiresAt: now + ttl * 60 * 60 * 1000,
    permanent: false
  };
  store.inboxes.push(inbox);
  saveStore();
  res.status(201).json({ inbox: publicInbox(inbox), accessToken });
});

app.get("/api/inbox", authorize, (req, res) => {
  const messages = store.messages
    .filter(x => x.inboxId === req.inbox.id)
    .sort((a, b) => b.receivedAt - a.receivedAt)
    .map(({ id, from, subject, text, receivedAt, read }) => ({
      id, from, subject, preview: text.replace(/\s+/g, " ").slice(0, 150), receivedAt, read
    }));
  res.json({ inbox: publicInbox(req.inbox), messages });
});

app.get("/api/messages/:id", authorize, (req, res) => {
  const message = store.messages.find(x => x.id === req.params.id && x.inboxId === req.inbox.id);
  if (!message) return res.status(404).json({ error: "Bericht niet gevonden." });
  message.read = true;
  saveStore();
  res.json({
    message: {
      id: message.id, from: message.from, subject: message.subject,
      text: message.text, receivedAt: message.receivedAt
    }
  });
});

app.delete("/api/messages/:id", authorize, (req, res) => {
  const before = store.messages.length;
  store.messages = store.messages.filter(x => !(x.id === req.params.id && x.inboxId === req.inbox.id));
  if (store.messages.length === before) return res.status(404).json({ error: "Bericht niet gevonden." });
  saveStore();
  publish(req.inbox.id, "inbox", { type: "deleted", id: req.params.id });
  res.json({ ok: true });
});

app.get("/api/events", (req, res) => {
  const inbox = findInboxByToken(req.query.token);
  if (!inbox || Date.now() >= inbox.expiresAt) return res.status(401).end();
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  if (!clients.has(inbox.id)) clients.set(inbox.id, new Set());
  clients.get(inbox.id).add(res);
  res.write(`event: connected\ndata: {}\n\n`);
  const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 25000);
  req.on("close", () => {
    clearInterval(heartbeat);
    clients.get(inbox.id)?.delete(res);
  });
});

// Inbound email endpoint. Configure your receiving provider to POST its parsed message here.
app.post("/webhooks/inbound-email", (req, res) => {
  const expected = process.env.WEBHOOK_SECRET || "";
  const supplied = req.headers["x-spamuraai-webhook-secret"] || req.headers["x-webhook-secret"] || "";
  if (!expected || supplied !== expected) return res.status(401).json({ error: "Webhook niet geautoriseerd." });

  const inbound = parseInbound(req.body || {});
  if (!inbound.to || !inbound.from) return res.status(400).json({ error: "Ontvanger of afzender ontbreekt." });
  const inbox = store.inboxes.find(x => x.address === inbound.to && Date.now() < x.expiresAt);
  if (!inbox) return res.status(404).json({ error: "Ontvanger bestaat niet of is verlopen." });

  const message = {
    id: crypto.randomUUID(),
    inboxId: inbox.id,
    from: inbound.from,
    subject: inbound.subject || "(geen onderwerp)",
    text: inbound.text || (inbound.html ? inbound.html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : ""),
    receivedAt: Date.now(),
    read: false
  };
  store.messages.push(message);
  saveStore();
  publish(inbox.id, "inbox", { type: "new", message: {
    id: message.id, from: message.from, subject: message.subject,
    preview: message.text.slice(0, 150), receivedAt: message.receivedAt, read: false
  }});
  res.json({ ok: true, messageId: message.id });
});

app.use(express.static(path.join(__dirname, "public")));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Interne serverfout." });
});

app.listen(PORT, () => {
  console.log(`SpamuraAI draait op http://localhost:${PORT}`);
  console.log(`Domein ingesteld: ${DOMAIN}`);
  console.log("Let op: echte inkomende mail vereist MX-records en een inbound e-mailprovider.");
});
