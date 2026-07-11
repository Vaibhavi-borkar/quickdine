# QuickDine Backend

A real Express.js + MongoDB (Mongoose) + JWT backend for the QuickDine restaurant discovery & booking platform. This replaces the frontend's mock data (`dummyRestaurant`, `dummyUser`, etc.) with an actual API and database.

## Stack

- **Express.js** – REST API server
- **MongoDB + Mongoose** – database and ODM
- **JWT (jsonwebtoken)** – authentication
- **bcryptjs** – password hashing
- **helmet, cors, morgan** – security headers, CORS, request logging

## Project structure

```
quickdine-backend/
├── config/db.js              MongoDB connection
├── models/                   User, Restaurant, Booking, Review schemas
├── middleware/
│   ├── auth.js                protect (JWT check) + authorize (role check)
│   └── errorHandler.js        centralized error handling
├── controllers/               request handlers, one file per resource
├── routes/                    Express routers, one file per resource
├── seed/seed.js               populates the DB with demo data
├── server.js                  app entry point
└── .env.example                environment variable template
```

## 1. Local setup

```bash
cd quickdine-backend
npm install
cp .env.example .env
```

Edit `.env`:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/quickdine
JWT_SECRET=some_long_random_string
CLIENT_ORIGIN=http://localhost:5173
```

You need a MongoDB instance. Either:
- Install MongoDB locally, or
- Create a free cluster at https://www.mongodb.com/cloud/atlas and paste its connection string into `MONGO_URI`.

Seed demo data (restaurants + a demo owner/admin/user account):

```bash
npm run seed
```

This prints demo login credentials, e.g.:

```
owner  -> owner@example.com / password123
admin  -> admin@example.com / password123
user   -> emily@example.com / password123
```

Start the server:

```bash
npm run dev     # with nodemon (auto-restart)
# or
npm start
```

API is now live at `http://localhost:5000/api`. Check it with:

```bash
curl http://localhost:5000/api/health
```

## 2. Connecting the QuickDine frontend

In the frontend project, add an env file (e.g. `.env`) with:

```
VITE_API_URL=http://localhost:5000/api
```

Then replace the `dummyX` imports in `AppContext.tsx` / pages with real `fetch`/`axios` calls to `${import.meta.env.VITE_API_URL}/...`, and store the JWT returned from `/api/auth/login` in `localStorage` (the frontend's `AppContext` already reads a `token` key from `localStorage`, so wiring this in is mostly a drop-in). Ask me if you want this wiring done for you — it's a separate, frontend-side change.

## 3. API reference

All request/response bodies are JSON. Protected routes require:
`Authorization: Bearer <token>`

### Auth
| Method | Route | Access | Body |
|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password, phone?, role? }` (`role` can only be `"owner"` or omitted; `"admin"` must be set directly in the DB) |
| POST | `/api/auth/login` | Public | `{ email, password }` |
| GET | `/api/auth/me` | Private | – |

### Restaurants
| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/api/restaurants` | Public | Query: `search`, `cuisine`, `featured=true`, `exclusive=true`, `page`, `limit` |
| GET | `/api/restaurants/:slug` | Public | |
| GET | `/api/restaurants/:slug/availability?date=YYYY-MM-DD` | Public | Computes real remaining seats per slot from existing bookings |
| GET | `/api/restaurants/owner/mine` | Private (owner/admin) | Restaurants owned by the logged-in user |
| POST | `/api/restaurants` | Private (owner/admin) | Creates a listing (`status: "pending"` unless created by an admin) |
| PUT | `/api/restaurants/:id` | Private (owner of listing/admin) | |
| DELETE | `/api/restaurants/:id` | Private (owner of listing/admin) | |

### Bookings
| Method | Route | Access | Notes |
|---|---|---|---|
| POST | `/api/bookings` | Private | `{ restaurantId, date, time, guests, occasion?, specialRequests? }`. Validates the slot exists and seats are available. |
| GET | `/api/bookings/mine` | Private | Logged-in user's bookings |
| GET | `/api/bookings/owner/mine` | Private (owner/admin) | All bookings across restaurants the user owns |
| GET | `/api/bookings/:id` | Private | Booking owner, restaurant owner, or admin |
| PATCH | `/api/bookings/:id/cancel` | Private | Booking owner, restaurant owner, or admin |

### Reviews
| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/api/reviews/:restaurantId` | Public | |
| POST | `/api/reviews/:restaurantId` | Private | `{ rating, comment, visitedDate? }`. Requires an existing confirmed/completed booking at that restaurant. Recalculates the restaurant's average rating. |

### Admin
| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/api/admin/stats` | Private (admin) | User/restaurant/booking counts + latest bookings |
| GET | `/api/admin/restaurants/pending` | Private (admin) | |
| PATCH | `/api/admin/restaurants/:id/status` | Private (admin) | `{ status: "approved" \| "rejected" \| "pending" }` |
| GET | `/api/admin/users` | Private (admin) | |

## 4. Deployment

### Option A: Render (recommended, free tier available)
1. Push this folder to a GitHub repo.
2. On https://render.com → New → Web Service → connect the repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Add environment variables from `.env.example` in Render's dashboard (use a MongoDB Atlas URI for `MONGO_URI`).
5. Deploy. Render gives you a public URL like `https://quickdine-backend.onrender.com`.

### Option B: Railway
1. https://railway.app → New Project → Deploy from GitHub repo.
2. Add the same environment variables.
3. Railway auto-detects Node and runs `npm start`.

### Option C: Vercel (serverless)
Vercel doesn't run a long-lived Express server natively — it needs a serverless wrapper. If you specifically want Vercel, tell me and I'll adapt `server.js` into a `/api/index.js` serverless handler; as written, this project is a standard long-running Node server best suited to Render, Railway, Fly.io, or a VPS.

### MongoDB hosting
Use MongoDB Atlas (free M0 tier): https://www.mongodb.com/cloud/atlas → create a cluster → Database Access (create a user) → Network Access (allow `0.0.0.0/0` or your host's IP) → copy the connection string into `MONGO_URI`.

## 5. Security notes
- Passwords are hashed with bcrypt, never stored in plaintext.
- JWT secret must be a long random string in production — never commit `.env`.
- `helmet()` sets standard security headers; `cors` is restricted to `CLIENT_ORIGIN`.
- Role escalation is blocked: `/api/auth/register` cannot be used to create an `admin` account.
