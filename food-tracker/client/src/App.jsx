import { useState, useEffect, useCallback, useRef } from "react";

// ─── Config ────────────────────────────────────────────────────────────────────
// The base URL of your backend. In dev, Vite proxies /api → localhost:3001.
// In production, set this to your deployed backend URL, e.g. https://your-api.fly.dev
const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

const USERS = {
  max:     { id: "max",     label: "Max",  emoji: "🧔", color: "#e8c547" },
  partner: { id: "partner", label: "Babe", emoji: "👩", color: "#f4a0b0" },
};

// ─── API helpers ──────────────────────────────────────────────────────────────
async function api(endpoint, userId, password, extra = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId, password, ...extra }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=Instrument+Serif:ital@0;1&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root { color-scheme: dark; }

  body {
    background: #0e0e10;
    font-family: 'Syne', sans-serif;
    min-height: 100vh;
  }

  .app {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 24px 16px;
    position: relative;
    overflow: hidden;
  }

  .orb {
    position: fixed;
    border-radius: 50%;
    filter: blur(80px);
    opacity: 0.18;
    pointer-events: none;
    z-index: 0;
    transition: background 1.2s ease;
  }
  .orb-a { width: 500px; height: 500px; top: -150px; left: -150px; background: var(--col-a, #e8c547); }
  .orb-b { width: 400px; height: 400px; bottom: -100px; right: -100px; background: var(--col-b, #f4a0b0); }

  .card {
    position: relative;
    z-index: 1;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 24px;
    padding: 36px 32px;
    width: 100%;
    max-width: 420px;
    backdrop-filter: blur(24px);
  }

  /* ── LOGIN ── */
  .login-title {
    font-family: 'Instrument Serif', serif;
    font-style: italic;
    font-size: 2.8rem;
    color: #fff;
    text-align: center;
    line-height: 1.1;
    margin-bottom: 6px;
  }
  .login-sub {
    text-align: center;
    color: rgba(255,255,255,0.35);
    font-size: 0.76rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    margin-bottom: 36px;
  }

  /* User selector tabs */
  .user-tabs {
    display: flex;
    gap: 10px;
    margin-bottom: 24px;
  }
  .user-tab {
    flex: 1;
    padding: 14px 10px;
    border-radius: 14px;
    border: 1.5px solid rgba(255,255,255,0.08);
    background: rgba(255,255,255,0.04);
    color: rgba(255,255,255,0.45);
    font-family: 'Syne', sans-serif;
    font-size: 0.85rem;
    font-weight: 700;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    transition: all 0.18s;
  }
  .user-tab .tab-emoji { font-size: 1.6rem; }
  .user-tab:hover { background: rgba(255,255,255,0.08); color: rgba(255,255,255,0.7); }
  .user-tab.active {
    border-color: var(--tab-color, #e8c547);
    background: rgba(255,255,255,0.07);
    color: #fff;
    box-shadow: 0 0 0 1px var(--tab-color, #e8c547) inset;
  }

  /* Password field */
  .field-label {
    font-size: 0.68rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.3);
    margin-bottom: 8px;
    display: block;
  }
  .pw-wrap {
    position: relative;
    margin-bottom: 20px;
  }
  .pw-input {
    width: 100%;
    padding: 14px 44px 14px 16px;
    border-radius: 12px;
    border: 1.5px solid rgba(255,255,255,0.1);
    background: rgba(255,255,255,0.06);
    color: #fff;
    font-family: 'Syne', sans-serif;
    font-size: 1rem;
    outline: none;
    transition: border-color 0.2s;
  }
  .pw-input:focus { border-color: rgba(255,255,255,0.3); }
  .pw-input.error { border-color: #f47a6a; }
  .pw-toggle {
    position: absolute;
    right: 14px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: rgba(255,255,255,0.35);
    cursor: pointer;
    font-size: 1rem;
    padding: 4px;
  }
  .pw-toggle:hover { color: rgba(255,255,255,0.7); }

  .error-msg {
    color: #f47a6a;
    font-size: 0.72rem;
    margin-top: -14px;
    margin-bottom: 16px;
    text-align: center;
  }

  .login-btn {
    width: 100%;
    padding: 16px;
    border-radius: 14px;
    border: none;
    background: var(--accent, #e8c547);
    color: #0e0e10;
    font-family: 'Syne', sans-serif;
    font-size: 0.9rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
    transition: opacity 0.2s, transform 0.15s;
  }
  .login-btn:hover:not(:disabled) { opacity: 0.85; transform: translateY(-2px); }
  .login-btn:disabled { opacity: 0.4; cursor: not-allowed; }

  /* ── MAIN ── */
  .top-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 28px;
  }
  .who-chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.5);
  }
  .who-chip span { font-size: 1.2rem; }
  .logout-btn {
    background: none;
    border: 1px solid rgba(255,255,255,0.12);
    color: rgba(255,255,255,0.4);
    font-family: 'Syne', sans-serif;
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 6px 12px;
    border-radius: 20px;
    cursor: pointer;
    transition: border-color 0.2s, color 0.2s;
  }
  .logout-btn:hover { border-color: rgba(255,255,255,0.3); color: rgba(255,255,255,0.7); }

  .role-badge {
    text-align: center;
    margin-bottom: 32px;
  }
  .role-label {
    font-family: 'Instrument Serif', serif;
    font-style: italic;
    font-size: 3.4rem;
    line-height: 1;
    color: var(--accent, #e8c547);
    display: block;
  }
  .role-sub {
    font-size: 0.72rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.3);
    margin-top: 6px;
    display: block;
  }

  .counterpart {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: rgba(255,255,255,0.04);
    border-radius: 12px;
    padding: 10px 16px;
    margin-bottom: 28px;
    font-size: 0.78rem;
    color: rgba(255,255,255,0.45);
  }
  .counterpart strong { color: rgba(255,255,255,0.75); }

  .confirm-btn {
    width: 100%;
    padding: 17px;
    border-radius: 16px;
    border: none;
    font-family: 'Syne', sans-serif;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    cursor: pointer;
    transition: opacity 0.2s, transform 0.15s;
    margin-bottom: 12px;
    background: var(--accent, #e8c547);
    color: #0e0e10;
  }
  .confirm-btn:hover:not(:disabled) { opacity: 0.85; transform: translateY(-2px); }
  .confirm-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .confirm-btn.confirmed {
    background: rgba(255,255,255,0.08);
    color: rgba(255,255,255,0.45);
  }

  .confirm-status {
    display: flex;
    justify-content: center;
    gap: 18px;
    margin-bottom: 24px;
  }
  .c-pip {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.72rem;
    color: rgba(255,255,255,0.35);
    letter-spacing: 0.06em;
  }
  .c-pip.done { color: rgba(255,255,255,0.8); }
  .c-pip .dot {
    width: 8px; height: 8px; border-radius: 50%;
    background: rgba(255,255,255,0.15);
  }
  .c-pip.done .dot { background: #7aeba0; }

  .divider {
    border: none;
    border-top: 1px solid rgba(255,255,255,0.07);
    margin: 20px 0;
  }
  .section-title {
    font-size: 0.68rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(255,255,255,0.28);
    text-align: center;
    margin-bottom: 14px;
  }
  .token-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;
  }
  .token-count {
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(255,255,255,0.05);
    border-radius: 10px;
    padding: 8px 14px;
    font-size: 0.85rem;
    color: rgba(255,255,255,0.7);
    white-space: nowrap;
  }
  .token-count .tc { font-size: 1.5rem; font-weight: 800; color: #f4c842; }
  .token-action-btn {
    flex: 1;
    padding: 11px 10px;
    border-radius: 12px;
    font-family: 'Syne', sans-serif;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    cursor: pointer;
    border: 1.5px solid;
    transition: all 0.2s;
  }
  .token-action-btn:disabled { opacity: 0.3; cursor: not-allowed; }
  .btn-award {
    background: transparent;
    border-color: rgba(244,200,66,0.5);
    color: #f4c842;
  }
  .btn-award:hover:not(:disabled) { background: rgba(244,200,66,0.1); }
  .btn-redeem {
    background: #f4c842;
    border-color: #f4c842;
    color: #0e0e10;
  }
  .btn-redeem:hover:not(:disabled) { opacity: 0.85; }

  .log-list { list-style: none; margin-top: 4px; }
  .log-item {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 5px 0;
    border-bottom: 1px solid rgba(255,255,255,0.04);
    font-size: 0.72rem;
    gap: 8px;
  }
  .log-item:last-child { border-bottom: none; }
  .log-msg { color: rgba(255,255,255,0.5); line-height: 1.4; }
  .log-ts { color: rgba(255,255,255,0.2); white-space: nowrap; flex-shrink: 0; }

  .toast {
    position: fixed;
    bottom: 32px;
    left: 50%;
    transform: translateX(-50%) translateY(20px);
    background: rgba(255,255,255,0.1);
    border: 1px solid rgba(255,255,255,0.15);
    backdrop-filter: blur(20px);
    color: #fff;
    padding: 12px 24px;
    border-radius: 30px;
    font-size: 0.82rem;
    font-weight: 600;
    z-index: 100;
    opacity: 0;
    transition: opacity 0.3s, transform 0.3s;
    pointer-events: none;
    white-space: nowrap;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

  @keyframes spin { to { transform: rotate(360deg); } }
  .spin { animation: spin 1s linear infinite; display: inline-block; }
`;

// ─── Component ────────────────────────────────────────────────────────────────
export default function App() {
  // Auth
  const [selectedUser, setSelectedUser] = useState("max");
  const [password, setPassword]         = useState("");
  const [showPw, setShowPw]             = useState(false);
  const [loginError, setLoginError]     = useState("");
  const [loggingIn, setLoggingIn]       = useState(false);

  // Session
  const [user, setUser]   = useState(null);    // authenticated user id
  const [creds, setCreds] = useState(null);    // { userId, password } for re-auth on API calls
  const [state, setState] = useState(null);

  // UI
  const [toast, setToast]           = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const pwRef = useRef(null);

  // ── Poll for state updates ───────────────────────────────────────────────
  useEffect(() => {
    if (!creds) return;
    const poll = setInterval(async () => {
      try {
        const s = await api("/state", creds.userId, creds.password);
        setState(s);
      } catch {}
    }, 4000);
    return () => clearInterval(poll);
  }, [creds]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const showToast = useCallback((msg) => {
    setToast(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2600);
  }, []);

  function otherUser(uid) { return uid === "max" ? "partner" : "max"; }

  // ── Login ─────────────────────────────────────────────────────────────────
  const handleLogin = async () => {
    if (!password.trim()) { setLoginError("Enter your password"); return; }
    setLoggingIn(true);
    setLoginError("");
    try {
      const { state: s } = await api("/login", selectedUser, password);
      const c = { userId: selectedUser, password };
      setCreds(c);
      setState(s);
      setUser(selectedUser);
      setPassword("");
    } catch (e) {
      setLoginError(e.message || "Wrong password");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleKeyDown = (e) => { if (e.key === "Enter") handleLogin(); };

  const logout = () => {
    setUser(null);
    setCreds(null);
    setState(null);
    setPassword("");
    setLoginError("");
  };

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleConfirm = async () => {
    try {
      const s = await api("/confirm", creds.userId, creds.password);
      setState(s);
      const swapped = !s.confirmations?.[user];
      showToast(swapped ? "Roles swapped! 🎉" : "Confirmed! Waiting for the other…");
    } catch (e) { showToast("Error: " + e.message); }
  };

  const handleAwardToken = async () => {
    try {
      const s = await api("/award-token", creds.userId, creds.password);
      setState(s);
      showToast(`Token sent to ${USERS[otherUser(user)].label}! 🎁`);
    } catch (e) { showToast("Error: " + e.message); }
  };

  const handleRedeemToken = async () => {
    try {
      const s = await api("/redeem-token", creds.userId, creds.password);
      setState(s);
      showToast(`Token redeemed! ${USERS[otherUser(user)].label} does it all! 🃏`);
    } catch (e) { showToast("Error: " + e.message); }
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const me    = user ? USERS[user] : USERS[selectedUser];
  const other = user ? USERS[otherUser(user)] : null;
  const accent = me?.color || "#e8c547";

  const isOrderer   = state && user === state.orderer;
  const isRetriever = state && user === state.retriever;
  const myRoleShort = isOrderer && isRetriever ? "Both" : isOrderer ? "Orderer" : "Retriever";
  const otherRoleDesc = state
    ? (state.orderer === other?.id && state.retriever === other?.id
        ? "orders & retrieves"
        : state.orderer === other?.id ? "orders 📋" : "retrieves 🏃")
    : "";
  const myTokens     = state ? (state.tokens[user] || 0) : 0;
  const hasConfirmed = state?.confirmations?.[user] || false;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{css}</style>
      <div
        className="app"
        style={{
          "--accent":  accent,
          "--col-a":   USERS.max.color,
          "--col-b":   USERS.partner.color,
        }}
      >
        <div className="orb orb-a" />
        <div className="orb orb-b" />

        {/* ── LOGIN SCREEN ── */}
        {!user && (
          <div className="card">
            <h1 className="login-title">Who's hungry?</h1>
            <p className="login-sub">Sign in to your account</p>

            {/* User selector */}
            <div className="user-tabs">
              {Object.values(USERS).map((u) => (
                <button
                  key={u.id}
                  className={`user-tab${selectedUser === u.id ? " active" : ""}`}
                  style={{ "--tab-color": u.color }}
                  onClick={() => { setSelectedUser(u.id); setLoginError(""); pwRef.current?.focus(); }}
                >
                  <span className="tab-emoji">{u.emoji}</span>
                  {u.label}
                </button>
              ))}
            </div>

            {/* Password */}
            <label className="field-label">Password</label>
            <div className="pw-wrap">
              <input
                ref={pwRef}
                type={showPw ? "text" : "password"}
                className={`pw-input${loginError ? " error" : ""}`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setLoginError(""); }}
                onKeyDown={handleKeyDown}
                autoComplete="current-password"
              />
              <button className="pw-toggle" onClick={() => setShowPw((v) => !v)} tabIndex={-1}>
                {showPw ? "🙈" : "👁️"}
              </button>
            </div>
            {loginError && <p className="error-msg">{loginError}</p>}

            <button
              className="login-btn"
              style={{ "--accent": USERS[selectedUser].color }}
              onClick={handleLogin}
              disabled={loggingIn}
            >
              {loggingIn ? <span className="spin">⏳</span> : `Sign in as ${USERS[selectedUser].label}`}
            </button>
          </div>
        )}

        {/* ── MAIN SCREEN ── */}
        {user && state && (
          <div className="card">
            <div className="top-bar">
              <div className="who-chip">
                <span>{me.emoji}</span> {me.label}
              </div>
              <button className="logout-btn" onClick={logout}>Sign out</button>
            </div>

            <div className="role-badge">
              <span className="role-label">{myRoleShort}</span>
              <span className="role-sub">
                {isOrderer && isRetriever
                  ? "you do everything this round"
                  : isOrderer
                  ? "you place the order"
                  : "you go pick it up"}
              </span>
            </div>

            <div className="counterpart">
              {other.emoji}&nbsp;<strong>{other.label}</strong>&nbsp;{otherRoleDesc}
            </div>

            <button
              className={`confirm-btn${hasConfirmed ? " confirmed" : ""}`}
              onClick={handleConfirm}
              disabled={hasConfirmed}
            >
              {hasConfirmed ? "✓ You confirmed" : "✅ Confirm order done"}
            </button>

            <div className="confirm-status">
              {Object.values(USERS).map((u) => {
                const done = state.confirmations?.[u.id] || false;
                return (
                  <div key={u.id} className={`c-pip${done ? " done" : ""}`}>
                    <span className="dot" />
                    {u.label}
                  </div>
                );
              })}
            </div>

            <hr className="divider" />

            <p className="section-title">Free-order tokens</p>
            <div className="token-row">
              <div className="token-count">
                <span className="tc">{myTokens}</span>
                <span>your tokens</span>
              </div>
              <button className="token-action-btn btn-award" onClick={handleAwardToken}>
                🎁 Give to {other.label}
              </button>
            </div>
            <button
              className="token-action-btn btn-redeem"
              style={{ width: "100%" }}
              onClick={handleRedeemToken}
              disabled={myTokens < 1}
            >
              🃏 Redeem — make {other.label} do everything
            </button>

            <hr className="divider" />

            <p className="section-title">Recent activity</p>
            {state.log.length === 0 && (
              <p style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.2)", textAlign: "center" }}>
                No activity yet
              </p>
            )}
            <ul className="log-list">
              {state.log.map((e, i) => (
                <li key={i} className="log-item">
                  <span className="log-msg">{e.msg}</span>
                  <span className="log-ts">{e.ts}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className={`toast${toastVisible ? " show" : ""}`}>{toast}</div>
    </>
  );
}
