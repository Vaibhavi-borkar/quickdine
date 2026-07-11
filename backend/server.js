require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const restaurantRoutes = require("./routes/restaurantRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

// --- Core middleware ---
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== "production") {
    app.use(morgan("dev"));
}

const allowedOrigins = (process.env.CLIENT_ORIGIN || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (curl, mobile apps, server-to-server)
            if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }
            return callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        credentials: true,
    }),
);

// --- Health check ---
app.get("/api/health", (req, res) => {
    res.json({ success: true, message: "QuickDine API is running", timestamp: new Date().toISOString() });
});

// On Vercel, every request is a fresh (or warm-reused) serverless function
// invocation, so there's no single startup hook that runs "before the
// server starts listening" the way there is on a persistent server. We
// lazily connect (with caching, see config/db.js) on the first request that
// actually needs the DB, and every request in practice does.
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (error) {
        next(error);
    }
});

// --- Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/restaurants", restaurantRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/admin", adminRoutes);

// --- Error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

// Vercel's Node runtime imports this file for its `module.exports` and
// invokes the exported Express app directly as a request handler — it never
// calls `.listen()`. Calling `.listen()` there would be harmless but
// pointless (no port is ever reachable that way). Locally / on a
// traditional host (Render, Railway, a VPS, etc.) we still want the classic
// "connect to Mongo, then listen on PORT" behavior, so that path is guarded
// to only run when this file is executed directly (`node server.js`), not
// when it's `require()`-d by api/index.js.
if (require.main === module) {
    const PORT = process.env.PORT || 5000;

    const startServer = async () => {
        await connectDB();
        app.listen(PORT, () => {
            console.log(`QuickDine API listening on port ${PORT} [${process.env.NODE_ENV || "development"}]`);
        });
    };

    startServer();
}

module.exports = app;
