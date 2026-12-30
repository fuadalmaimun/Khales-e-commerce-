const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const publicRoutes = require("./routes/publicRoutes");
const orderRoutes = require("./routes/orderRoutes");
const adminRoutes = require("./routes/adminRoutes");
const pushRoutes = require("./routes/pushRoutes");
const { authHandler, trustedOrigins } = require("./auth");

const app = express();

app.use(
  cors({
    origin: trustedOrigins(),
    credentials: true,
    // The frontend reads the Better Auth bearer token from this header.
    exposedHeaders: ["set-auth-token"],
  })
);

// Better Auth owns /api/auth/* (sign-up/email, sign-in/email, sign-out,
// get-session, request-password-reset, reset-password, ...). It must
// run BEFORE express.json() because it reads the request body itself.
// The four legacy endpoints below stay on the old router for backward
// compatibility and fall through to it.
const LEGACY_AUTH_PATHS = new Set(["/register", "/login", "/me", "/profile"]);
app.use("/api/auth", (req, res, next) => {
  if (LEGACY_AUTH_PATHS.has(req.path)) return next();
  return authHandler(req, res, next);
});

app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => res.json({ message: "Khales Product API is running" }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes); // legacy register/login/me/profile
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/push", pushRoutes);
app.use("/api", publicRoutes); // categories, banners, settings, coupons

// 404 for unknown API routes
app.use((req, res) => res.status(404).json({ message: "Route not found" }));

// Central error handler
let lastErrorNotify = 0;
app.use((err, req, res, next) => {
  console.error(err);
  // Admin system-error push, throttled to once per 30 minutes.
  if (!err.status && Date.now() - lastErrorNotify > 30 * 60e3) {
    lastErrorNotify = Date.now();
    try {
      require("./push").notify("admin_system_error",
        { title: "খালেস Admin — সিস্টেম এরর ⚠️", body: `${req.method} ${req.path}: ${String(err.message || err).slice(0, 120)}`, url: "/admin/notifications" },
        { kind: "admins" }).catch(() => {});
    } catch { /* ignore */ }
  }
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.code === 11000) {
    return res.status(400).json({ message: "Duplicate value: " + Object.keys(err.keyValue || {}).join(", ") });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid id" });
  }
  res.status(500).json({ message: "Server error" });
});

module.exports = app;
