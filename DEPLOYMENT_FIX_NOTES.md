# Why you were getting `404: NOT_FOUND` — and what was changed

## Root cause

Your repo is a **monorepo**: `frontend/` (Vite) and `backend/` (Express) live
side by side, with no `package.json` at the repo root. When Vercel is given
a repo like this with **Root Directory left at the default (repo root)**,
it finds no root `package.json`, can't detect a framework, has nothing to
build, and serves a bare `404: NOT_FOUND` for every route — exactly the
error in your screenshot.

On top of that, even if Root Directory had been pointed at `backend/`,
the old `backend/server.js` was written as a **traditional long-running
server** (`app.listen(...)`). Vercel doesn't run persistent servers — it
runs your code as short-lived **serverless functions** under `/api`. An
Express app that only ever calls `.listen()` and is never exported in a way
Vercel's Node runtime recognizes as a request handler will also 404.

**Frontend and backend must be deployed as two separate Vercel projects**,
each pointed at the same GitHub repo but with a different **Root
Directory**. That's the standard, supported pattern for a Vite+Express repo
like this one (Vercel has no first-class "monorepo with one static site and
one always-on API server" mode).

---

## Files changed

### `backend/config/db.js`
- **Was:** connected once at startup and called `process.exit(1)` on
  failure — fine for a persistent server, fatal for a serverless function
  (killing the process mid-request just produces an opaque error).
- **Now:** connects lazily, **caches the connection on `global`** so warm
  serverless invocations reuse it instead of opening a new MongoDB
  connection on every request (this is the standard Mongoose-on-Lambda
  pattern), and **throws** instead of exiting so Express's error handler
  can return a real JSON response.

### `backend/server.js`
- Added a lightweight middleware that calls the new lazy `connectDB()`
  before routes run (there's no "run once at boot" moment in serverless).
- Wrapped the `app.listen(...)` startup logic in
  `if (require.main === module)`, so it **only runs when you execute
  `node server.js` directly** (local dev / a traditional host). When
  Vercel's Node runtime `require()`s this file through `api/index.js`,
  that block is skipped and only the exported `app` (an Express request
  handler) is used — which is exactly what Vercel expects.

### `backend/api/index.js` *(new file)*
- Vercel's Node runtime treats every file under `/api` as a serverless
  function. This file just re-exports the Express `app` from `server.js` —
  an Express app is itself a valid `(req, res)` handler, so no rewrite of
  your routes/controllers was needed.

### `backend/vercel.json` *(new file)*
- Rewrites every request to the `api/index.js` function, and sets a
  15s `maxDuration`. Without this, Vercel doesn't know how to route
  `/api/auth/login`, `/api/restaurants`, etc. to your Express app.

### `frontend/vercel.json`
- **Was:** only had a SPA fallback rewrite, with no explicit build config.
- **Now:** explicitly declares `"framework": "vite"`, `buildCommand`, and
  `outputDirectory: "dist"` so the build doesn't silently depend on
  dashboard auto-detection, and points the SPA fallback rewrite at
  `/index.html` (needed because you use `react-router-dom` — without it,
  refreshing on any route other than `/` 404s).

### `backend/.env.example` / `frontend/.env.example`
- Added comments (no functional code change) clarifying which variables
  must be set as **Vercel dashboard Environment Variables** — `.env` files
  are never deployed, so this is a very common source of "works locally,
  broken in prod."

---

## What YOU still need to do in the Vercel dashboard

### 1. Create the backend project
- **New Project** → import this repo → **Root Directory: `backend`**
- Framework Preset: "Other" (Vercel will pick up `backend/vercel.json`)
- Environment Variables (Production **and** Preview):
  - `MONGO_URI` → your **MongoDB Atlas** connection string (not
    `127.0.0.1` — Vercel's functions can't reach your laptop). In Atlas,
    allow network access from `0.0.0.0/0`.
  - `JWT_SECRET` → a long random string
  - `JWT_EXPIRES_IN` → e.g. `7d`
  - `NODE_ENV` → `production`
  - `CLIENT_ORIGIN` → the frontend URL, e.g.
    `https://quickdine-frontend.vercel.app` (set this **after** step 2, then
    redeploy)
- Deploy. Confirm `https://<backend>.vercel.app/api/health` returns JSON.

### 2. Create the frontend project
- **New Project** → import the same repo → **Root Directory: `frontend`**
- Framework Preset: Vite (auto-detected; `frontend/vercel.json` reinforces it)
- Environment Variable:
  - `VITE_API_URL` → `https://<backend>.vercel.app/api` (the URL from step 1)
- Deploy.

### 3. Close the loop
- Go back to the **backend** project's env vars and set `CLIENT_ORIGIN` to
  the real frontend URL from step 2, then **redeploy the backend**
  (env var edits don't retroactively apply to a build).
- Vite env vars are baked in at build time too — if you ever change
  `VITE_API_URL`, redeploy the **frontend**.

### 4. Verify
- Visit the frontend URL, open DevTools → Network, and confirm API calls go
  to `https://<backend>.vercel.app/api/...` and return 200s, not CORS
  errors or 404s.
