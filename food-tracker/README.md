# 🍔 Food Tracker

A two-person app to track whose turn it is to order food.

---

## Project Structure

```
food-tracker/
├── client/          ← React + Vite frontend
│   ├── src/
│   │   ├── main.jsx
│   │   └── App.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── server/          ← Node.js + Express backend
    ├── index.js
    ├── state.json   ← auto-created on first run
    └── package.json
```

---

## Step 1 — Set Your Passwords

Open **`server/index.js`** and find this section near the top:

```js
const CREDENTIALS = {
  max:     process.env.PASSWORD_MAX     || "change-me-max",
  partner: process.env.PASSWORD_PARTNER || "change-me-partner",
};
```

Either edit the fallback strings directly, **or** (recommended) set environment
variables so passwords never live in your code:

```
PASSWORD_MAX=yourPasswordHere
PASSWORD_PARTNER=herPasswordHere
```

---

## Step 2 — Install & Run Locally

You need **Node.js 18+** installed.

### Start the backend

```bash
cd server
npm install
npm start
# → running on http://localhost:3001
```

### Start the frontend (in a second terminal)

```bash
cd client
npm install
npm run dev
# → open http://localhost:5173
```

Vite automatically proxies `/api/*` requests to the backend, so everything
works out of the box.

---

## Step 3 — Deploy (choose one option)

### Option A — Railway (easiest, free tier available)

Railway can host both the backend and frontend together.

1. Push the project to a GitHub repository
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Add a **Node.js** service pointing to the `server/` folder
4. Set environment variables in the Railway dashboard:
   - `PASSWORD_MAX` = your password
   - `PASSWORD_PARTNER` = her password
   - `CLIENT_ORIGIN` = your frontend URL (after you deploy it)
5. Add a second **Static Site** service pointing to the `client/` folder
   - Build command: `npm run build`
   - Output directory: `dist`
   - Add env variable: `VITE_API_URL` = your Railway backend URL

### Option B — Fly.io (backend) + Vercel (frontend)

**Backend on Fly.io:**
```bash
cd server
npm install -g flyctl
fly launch          # follow prompts
fly secrets set PASSWORD_MAX=xxx PASSWORD_PARTNER=yyy
fly deploy
```

**Frontend on Vercel:**
1. Go to [vercel.com](https://vercel.com) → New Project → import repo
2. Set root directory to `client/`
3. Add environment variable: `VITE_API_URL` = your Fly.io backend URL (e.g. `https://food-tracker.fly.dev`)
4. Deploy

### Option C — Single VPS (e.g. Hetzner, DigitalOcean)

```bash
# On your server
git clone <your-repo>
cd food-tracker/server
npm install

# Install PM2 to keep the server alive
npm install -g pm2
PASSWORD_MAX=xxx PASSWORD_PARTNER=yyy pm2 start index.js --name food-tracker
pm2 save

# Build and serve the frontend
cd ../client
VITE_API_URL=https://your-domain.com npm run build
# Serve the dist/ folder with Nginx or Caddy
```

---

## Customisation

| What | Where |
|---|---|
| Change "Max" / "Babe" names | `client/src/App.jsx` → `USERS` constant |
| Change emojis or accent colors | Same `USERS` constant |
| Change passwords | `server/index.js` → `CREDENTIALS`, or env vars |
| Persist state to a real DB | Replace `loadState()`/`saveState()` in `server/index.js` with a DB call |

---

## How It Works

- The **backend** holds all shared state in `state.json` (simple, no DB needed).
- The **frontend** polls for updates every 4 seconds so both users stay in sync.
- Passwords are sent with every API request (over HTTPS in production). No sessions or cookies needed — it's just the two of you.
- Deploying behind HTTPS (which Railway/Vercel/Fly all do automatically) keeps passwords secure in transit.
