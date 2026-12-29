const express = require("express");
const PushSubscription = require("../models/PushSubscription");
const { vapidConfigured, sendPush } = require("../push");
const { protect, adminOnly } = require("../middleware/auth");

const router = express.Router();

// GET /api/push/vapid-public-key — frontend subscribes with this.
router.get("/vapid-public-key", (req, res) => {
  res.json({ publicKey: vapidConfigured() ? process.env.VAPID_PUBLIC_KEY : null });
});

// POST /api/push/subscribe { endpoint, keys: { p256dh, auth } }
router.post("/subscribe", async (req, res, next) => {
  try {
    const { endpoint, keys } = req.body || {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ message: "Invalid subscription" });
    }
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { endpoint, keys },
      { upsert: true, new: true }
    );
    res.status(201).json({ ok: true, pushConfigured: vapidConfigured() });
  } catch (err) {
    next(err);
  }
});

// POST /api/push/broadcast (admin) { title, body, url } — offers.
router.post("/broadcast", protect, adminOnly, async (req, res) => {
  const { title, body, url } = req.body || {};
  if (!title || !body) return res.status(400).json({ message: "title and body required" });
  const result = await sendPush({ title, body, url });
  res.json(result);
});

module.exports = router;
