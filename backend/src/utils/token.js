const jwt = require("jsonwebtoken");

// Create a login token for a user.
function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || "dev-secret-change-me", {
    expiresIn: process.env.JWT_EXPIRE || "30d",
  });
}

module.exports = { createToken };
