const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Read "Authorization: Bearer <token>" and load the user, if any.
async function loadUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.split(" ")[1];
  const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-secret-change-me");
  return User.findById(decoded.id);
}

// Login required.
async function protect(req, res, next) {
  try {
    const user = await loadUser(req);
    if (!user) return res.status(401).json({ message: "Login required" });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Login optional (guest checkout). Bad token = treated as guest.
async function optionalAuth(req, res, next) {
  try {
    req.user = (await loadUser(req)) || null;
  } catch (err) {
    req.user = null;
  }
  next();
}

// Admin only. Use after protect.
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access only" });
  }
  next();
}

module.exports = { protect, optionalAuth, adminOnly };
