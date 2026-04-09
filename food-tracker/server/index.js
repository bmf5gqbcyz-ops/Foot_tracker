// ─────────────────────────────────────────────
//  Food Tracker — Backend (Node.js / Express)
// ─────────────────────────────────────────────
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// ── Config ────────────────────────────────────
// 🔑 SET YOUR PASSWORDS HERE
const CREDENTIALS = {
  max:     process.env.PASSWORD_MAX     || "change-me-max",
  partner: process.env.PASSWORD_PARTNER || "change-me-partner",
};

const DATA_FILE = path.join(__dirname, "state.json");

// ── Middleware ────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json());

// ── State persistence ─────────────────────────
function defaultState() {
  return {
    orderer: "max",
    retriever: "partner",
    confirmations: {},
    tokens: { max: 0, partner: 0 },
    log: [],
    version: 0,
  };
}

function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch {}
  return defaultState();
}

function saveState(state) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2));
}

// ── Helpers ───────────────────────────────────
function otherUser(uid) {
  return uid === "max" ? "partner" : "max";
}

function addLog(log, msg) {
  const ts = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return [{ msg, ts }, ...log].slice(0, 6);
}

const LABELS = { max: "Max", partner: "Babe" };

// ── Auth middleware ───────────────────────────
function requireAuth(req, res, next) {
  const { userId, password } = req.body ?? {};
  const uid = userId || req.query.userId;
  const pw  = password || req.query.password;

  if (!uid || !CREDENTIALS[uid] || CREDENTIALS[uid] !== pw) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  req.userId = uid;
  next();
}

// ── Routes ────────────────────────────────────

// POST /login — verify credentials, return state
app.post("/login", (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !CREDENTIALS[userId] || CREDENTIALS[userId] !== password) {
    return res.status(401).json({ error: "Wrong username or password" });
  }
  const state = loadState();
  res.json({ ok: true, state });
});

// GET /state — poll for latest state
app.post("/state", requireAuth, (req, res) => {
  res.json(loadState());
});

// POST /confirm — user confirms order is done
app.post("/confirm", requireAuth, (req, res) => {
  const uid = req.userId;
  const other = otherUser(uid);
  let state = loadState();

  const confs = { ...state.confirmations, [uid]: true };

  if (confs[other]) {
    // Both confirmed → swap roles
    const newOrderer   = state.retriever;
    const newRetriever = state.orderer;
    state = {
      ...state,
      orderer: newOrderer,
      retriever: newRetriever,
      confirmations: {},
      log: addLog(state.log, `✅ Order confirmed! Roles swapped — ${LABELS[newOrderer]} orders next.`),
      version: state.version + 1,
    };
  } else {
    state = {
      ...state,
      confirmations: confs,
      log: addLog(state.log, `${LABELS[uid]} confirmed the order. Waiting for ${LABELS[other]}…`),
      version: state.version + 1,
    };
  }

  saveState(state);
  res.json(state);
});

// POST /award-token — give a token to the other person
app.post("/award-token", requireAuth, (req, res) => {
  const uid = req.userId;
  const other = otherUser(uid);
  let state = loadState();

  state = {
    ...state,
    tokens: { ...state.tokens, [other]: (state.tokens[other] || 0) + 1 },
    log: addLog(state.log, `🎁 ${LABELS[uid]} gifted a free-order token to ${LABELS[other]}!`),
    version: state.version + 1,
  };

  saveState(state);
  res.json(state);
});

// POST /redeem-token — spend your token to make the other do everything
app.post("/redeem-token", requireAuth, (req, res) => {
  const uid = req.userId;
  const other = otherUser(uid);
  let state = loadState();

  if ((state.tokens[uid] || 0) < 1) {
    return res.status(400).json({ error: "No tokens to redeem" });
  }

  state = {
    ...state,
    tokens: { ...state.tokens, [uid]: state.tokens[uid] - 1 },
    orderer: other,
    retriever: other,
    confirmations: {},
    log: addLog(state.log, `🃏 ${LABELS[uid]} redeemed a token — ${LABELS[other]} orders AND retrieves!`),
    version: state.version + 1,
  };

  saveState(state);
  res.json(state);
});

// ── Start ─────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ Food Tracker server running on http://localhost:${PORT}`);
  console.log(`   Passwords: max="${CREDENTIALS.max}", partner="${CREDENTIALS.partner}"`);
});
