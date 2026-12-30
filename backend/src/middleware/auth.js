const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getSessionUser } = require("../auth");
const { ensureLegacyUser } = require("../authSync");
const { BLOCKED_MESSAGE } = require("../utils/helpers");

// Read "Authorization: Bearer <token>" and load the legacy user, if any.
// Accepts a Better Auth session token (primary) and, as a fallback for
// tokens issued before Better Auth, a legacy JWT. Either way req.user
// is the legacy Mongoose user, so existing routes keep working.
async function loadUser(req) {
  const header = req.headers.authorization || "";
  const hasBearer = header.startsWith("Bearer ");
  const hasCookie = Boolean(req.headers.cookie);
  if (!hasBearer && !hasCookie) return null;

  if (hasBearer) {
    // Cheap local check first: a valid legacy JWT needs no DB session.
    try {
      const decoded = jwt.verify(
        header.slice(7).trim(),
        process.env.JWT_SECRET || "dev-secret-change-me"
      );
      const user = await User.findById(decoded.id);
      if (user) return user;
    } catch {
      /* not a legacy JWT — fall through to Better Auth */
    }
  }

  const authUser = await getSessionUser(req);
  if (!authUser) return null;

  let user = await User.findById(authUser.id);
  if (!user) user = await User.findOne({ email: String(authUser.email).toLowerCase() });
  if (!user) {
    // Better Auth account without a legacy mirror (should not happen —
    // hooks create it — but self-heal instead of locking the user out).
    await ensureLegacyUser(authUser);
    user = await User.findById(authUser.id);
  }
  return user;
}

// Login required. Blocked accounts are rejected here too (403), so
// a session/JWT issued before the block stops working immediately —
// role/isBlocked are read fresh from the DB on every request.
async function protect(req, res, next) {
  try {
    const user = await loadUser(req);
    if (!user) return res.status(401).json({ message: "Login required" });
    if (user.isBlocked === true) {
      return res.status(403).json({ message: BLOCKED_MESSAGE, code: "USER_BLOCKED" });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Login optional (guest checkout). Bad token = treated as guest.
// A blocked user is still loaded (not treated as guest) so routes
// like POST /api/orders can reject them with 403 instead of letting
// them check out as a guest with the same token.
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
