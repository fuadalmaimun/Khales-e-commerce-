// Small shared helpers.

// Make a clean English slug, e.g. "Mustard Oil 1L" -> "mustard-oil-1l"
function makeSlug(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Order id like KH-XXXXXX (6 random letters/numbers)
function makeOrderId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return "KH-" + code;
}

// Shown whenever a blocked account tries to sign in or order.
const BLOCKED_MESSAGE =
  "Your account is blocked. Please contact Khales Product for help.";

// Shape of a user that is safe to send to the frontend.
function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isBlocked: user.isBlocked === true,
    address: user.address || { district: "", thana: "", address: "" },
    createdAt: user.createdAt || null,
  };
}

module.exports = { makeSlug, makeOrderId, publicUser, BLOCKED_MESSAGE };
