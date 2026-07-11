# QuickDine — Full-Stack Restaurant Discovery & Booking Platform

A restaurant discovery and table-booking platform with real authentication, live availability, and role-based dashboards for diners, restaurant owners, and admins.

```
quickdine-fullstack/
├── frontend/   React + TypeScript + Vite + TailwindCSS
└── backend/    Express + MongoDB (Mongoose) + JWT
```

## What's wired up

- **Auth**: real registration/login with bcrypt-hashed passwords and JWT, not mock data.
- **Restaurants**: search, cuisine/price filtering, sort, and detail pages all pull from MongoDB.
- **Availability & bookings**: seat availability per time slot is computed live from existing bookings; creating a booking checks for seat conflicts server-side.
- **Reviews**: tied to real bookings — a user can only review a restaurant they've actually booked.
- **Owner dashboard**: create/edit a restaurant listing, view and manage real bookings (complete/cancel).
- **Admin dashboard**: approve/reject restaurant listings, view live platform stats.

## Quick start

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI (MongoDB Atlas or local) and JWT_SECRET
npm run seed      # loads demo restaurants + prints login credentials
npm run dev       # runs on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
# .env should contain: VITE_API_URL=http://localhost:5000/api
npm run dev       # runs on http://localhost:5173
```

Open `http://localhost:5173`, and sign in with one of the demo accounts printed by `npm run seed` (e.g. `owner@example.com` / `password123`).

## How this was verified

Both halves were tested for real, not just reviewed:
- The backend was booted with its actual route/middleware stack and exercised with `supertest` (auth, route ordering, error handling) since no live MongoDB was reachable in the sandbox this was built in.
- The frontend was built for production and driven with real headless Chromium against a mock server matching the real API's exact response shapes — covering login (user/owner/admin), search, restaurant detail with live availability and reviews, the full reservation flow, dashboard booking cancellation, owner booking management, and admin approvals — all with zero console errors.

**What wasn't tested:** actual read/write against a real MongoDB instance. Run `npm run seed` and click through the app yourself before relying on this in production — that's the one gap in verification here.

## Deployment

- **Backend**: Render or Railway (see `backend/README.md` for step-by-step instructions). MongoDB Atlas free tier works for the database.
- **Frontend**: Vercel (already configured via `frontend/vercel.json` for SPA routing). Set `VITE_API_URL` in Vercel's environment variables to your deployed backend URL.

Full API reference is in `backend/README.md`.
