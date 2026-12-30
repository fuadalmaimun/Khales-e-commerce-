// Legacy auth endpoints, kept for backward compatibility. New code
// should use Better Auth: POST /api/auth/sign-up/email and
// /api/auth/sign-in/email (see src/auth.js). Accounts created or used
// here are mirrored into Better Auth so both logins always work.
const express = require("express");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { createToken } = require("../utils/token");
const { publicUser, BLOCKED_MESSAGE } = require("../utils/helpers");
const { ensureAuthUser, updateAuthAccount } = require("../authSync");
const { notify } = require("../push");

const router = express.Router();

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: "Name, email, phone and password are required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: "Email already registered" });

    const user = await User.create({ name, email, phone, password, role: "customer" });
    const withHash = await User.findById(user._id).select("+password");
    await ensureAuthUser(withHash.toObject()).catch((err) =>
      console.error("Better Auth mirror failed:", err.message)
    );
    notify("admin_new_customer",
      { title: "খালেস Admin — নতুন কাস্টমার 👤", body: `${name} (${email}) অ্যাকাউন্ট খুলেছেন।`, url: "/admin/customers" },
      { kind: "admins" }).catch(() => {});
    res.status(201).json({ token: createToken(user._id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    // Checked after the password so blocked status is not leaked to
    // someone guessing passwords.
    if (user.isBlocked === true) {
      return res.status(403).json({ message: BLOCKED_MESSAGE, code: "USER_BLOCKED" });
    }

    // Self-heal the Better Auth mirror for pre-migration accounts.
    await ensureAuthUser(user.toObject()).catch((err) =>
      console.error("Better Auth mirror failed:", err.message)
    );
    res.json({ token: createToken(user._id), user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// PUT /api/auth/profile
router.put("/profile", protect, async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    if (name) req.user.name = name;
    if (phone) req.user.phone = phone;
    if (address) {
      req.user.address = {
        district: address.district || "",
        thana: address.thana || "",
        address: address.address || "",
      };
    }
    await req.user.save();
    await updateAuthAccount(req.user._id, {
      name: req.user.name,
      phone: req.user.phone,
    }).catch((err) => console.error("Better Auth sync failed:", err.message));
    res.json({ user: publicUser(req.user) });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
