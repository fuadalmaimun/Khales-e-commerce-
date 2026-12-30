const express = require("express");
const PushSubscription = require("../models/PushSubscription");
const NotificationLog = require("../models/NotificationLog");
const Message = require("../models/Message");
const Settings = require("../models/Settings");
const { PUSH_TYPES, vapidConfigured, fcmConfigured, notify, runReminders } = require("../push");
const { protect, optionalAuth, adminOnly } = require("../middleware/auth");

const router = express.Router();

router.get("/vapid-public-key", (req, res) => {
  res.json({ publicKey: vapidConfigured() ? process.env.VAPID_PUBLIC_KEY : null, configured: vapidConfigured() });
});

// Public push config for the frontend: Firebase web config (public,
// admin-editable) + VAPID fallback key. No secrets here.
router.get("/config", async (req, res, next) => {
  try {
    const settings = await Settings.findOne().select("firebaseConfig").lean();
    const fc = settings?.firebaseConfig || {};
    res.json({
      firebase: fc.apiKey && fc.projectId && fc.messagingSenderId && fc.appId ? fc : null,
      fcmServerConfigured: fcmConfigured(),
      vapidPublicKey: vapidConfigured() ? process.env.VAPID_PUBLIC_KEY : null,
    });
  } catch (err) { next(err); }
});

router.get("/stats", async (req, res, next) => {
  try {
    const [total, admins, customers, fcm] = await Promise.all([
      PushSubscription.countDocuments(),
      PushSubscription.countDocuments({ role: "admin" }),
      PushSubscription.countDocuments({ role: { $ne: "admin" } }),
      PushSubscription.countDocuments({ fcmToken: { $nin: ["", null] } }),
    ]);
    res.json({ total, admins, customers, fcmTokens: fcm, fcmServerConfigured: fcmConfigured() });
  } catch (err) { next(err); }
});

// Save an FCM registration token (MongoDB). endpoint = fcm:<token hash>
// so the same device row can also carry wishlist/cart sync.
router.post("/fcm-token", optionalAuth, async (req, res, next) => {
  try {
    const { token } = req.body || {};
    if (!token || typeof token !== "string" || token.length < 20) {
      return res.status(400).json({ message: "Invalid FCM token" });
    }
    const endpoint = "fcm:" + require("crypto").createHash("sha256").update(token).digest("hex").slice(0, 32);
    const existing = await PushSubscription.findOne({ endpoint });
    const role = req.user ? (req.user.role === "admin" ? "admin" : "customer") : (existing?.role || "guest");
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { endpoint, fcmToken: token, user: req.user ? req.user._id : existing?.user || null, role },
      { upsert: true, new: true }
    );
    if (!existing && role !== "admin") {
      notify("welcome",
        { title: "খালেস প্রোডাক্টে স্বাগতম 🌿", body: "অর্ডার আপডেট আর অফার এখন সরাসরি ফোনে পাবেন।", url: "/" },
        { kind: "endpoints", endpoints: [endpoint] }).catch(() => {});
    }
    res.status(201).json({ ok: true, endpoint, fcmServerConfigured: fcmConfigured() });
  } catch (err) { next(err); }
});

// Subscribe (guest or logged in). Links user+role so admin/customer
// notifications go to the right devices. Welcome on first subscribe.
router.post("/subscribe", optionalAuth, async (req, res, next) => {
  try {
    const { endpoint, keys } = req.body || {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ message: "Invalid subscription" });
    }
    const existing = await PushSubscription.findOne({ endpoint });
    const role = req.user ? (req.user.role === "admin" ? "admin" : "customer") : (existing?.role || "guest");
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { endpoint, keys, user: req.user ? req.user._id : existing?.user || null, role },
      { upsert: true, new: true }
    );
    if (!existing && role !== "admin") {
      notify("welcome",
        { title: "খালেস প্রোডাক্টে স্বাগতম 🌿", body: "অর্ডার আপডেট আর অফার এখন সরাসরি ফোনে পাবেন।", url: "/" },
        { kind: "endpoints", endpoints: [endpoint] }).catch(() => {});
    }
    res.status(201).json({ ok: true, pushConfigured: vapidConfigured() });
  } catch (err) { next(err); }
});

router.post("/unsubscribe", async (req, res, next) => {
  try {
    if (req.body?.endpoint) await PushSubscription.deleteOne({ endpoint: req.body.endpoint });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Sync wishlist + cart snapshot for wishlist-offer / cart-reminder pushes.
router.post("/sync", optionalAuth, async (req, res, next) => {
  try {
    const { endpoint, wishlist, cart, phone } = req.body || {};
    if (!endpoint) return res.status(400).json({ message: "endpoint required" });
    const update = {};
    if (Array.isArray(wishlist)) update.wishlist = wishlist.filter(Boolean).slice(0, 100);
    if (Array.isArray(cart)) {
      update.cart = {
        items: cart.filter((i) => i?.productId).map((i) => ({ product: i.productId, qty: i.qty || 1 })).slice(0, 50),
        updatedAt: new Date(),
      };
    }
    if (phone) update.phone = String(phone).trim();
    if (req.user) { update.user = req.user._id; update.role = req.user.role === "admin" ? "admin" : "customer"; }
    await PushSubscription.findOneAndUpdate({ endpoint }, update);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Contact message -> admin push.
router.post("/message", async (req, res, next) => {
  try {
    const { name, phone, message } = req.body || {};
    if (!name || !message) return res.status(400).json({ message: "Name and message are required" });
    const msg = await Message.create({ name, phone: phone || "", message });
    const push = await notify("admin_new_message",
      { title: "খালেস Admin — নতুন মেসেজ 💬", body: `${name}: ${String(message).slice(0, 120)}`, url: "/admin/notifications" },
      { kind: "admins" }).catch((e) => ({ sent: 0, error: e.message }));
    res.status(201).json({ ok: true, id: msg._id, push });
  } catch (err) { next(err); }
});

// Cron (Vercel Cron / external): reminders + daily sales. If
// CRON_SECRET is set, require it; otherwise still safe (dedupe keys).
router.get("/cron", async (req, res, next) => {
  try {
    if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    res.json({ ok: true, results: await runReminders() });
  } catch (err) { next(err); }
});

// ---------- Admin ----------
router.get("/admin/status", protect, adminOnly, async (req, res, next) => {
  try {
    const [total, admins, customers, settings, logs, messages] = await Promise.all([
      PushSubscription.countDocuments(),
      PushSubscription.countDocuments({ role: "admin" }),
      PushSubscription.countDocuments({ role: { $ne: "admin" } }),
      Settings.findOne().select("pushToggles pushTemplates firebaseConfig").lean(),
      NotificationLog.find().sort({ createdAt: -1 }).limit(30),
      Message.find().sort({ createdAt: -1 }).limit(20),
    ]);
    res.json({
      configured: vapidConfigured() || fcmConfigured(),
      vapidConfigured: vapidConfigured(),
      fcmConfigured: fcmConfigured(),
      firebaseConfig: settings?.firebaseConfig || {},
      publicKey: vapidConfigured() ? process.env.VAPID_PUBLIC_KEY : null,
      subscribers: { total, admins, customers },
      types: PUSH_TYPES,
      toggles: settings?.pushToggles || {},
      templates: settings?.pushTemplates || {},
      logs, messages,
    });
  } catch (err) { next(err); }
});

// Save Firebase PUBLIC web config (apiKey etc. are not secrets).
// The server key / service account goes in Vercel env only.
router.put("/admin/firebase-config", protect, adminOnly, async (req, res, next) => {
  try {
    const fields = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "vapidKey"];
    const config = {};
    for (const f of fields) config[f] = String(req.body?.[f] || "").trim();
    let settings = await Settings.findOne();
    if (!settings) settings = new Settings({});
    settings.firebaseConfig = config;
    settings.markModified("firebaseConfig");
    await settings.save();
    res.json({ firebaseConfig: config, fcmServerConfigured: fcmConfigured() });
  } catch (err) { next(err); }
});

router.put("/admin/toggles", protect, adminOnly, async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = new Settings({});
    const toggles = { ...(settings.pushToggles || {}) };
    for (const t of PUSH_TYPES) {
      if (typeof req.body?.[t] === "boolean") toggles[t] = req.body[t];
    }
    settings.pushToggles = toggles;
    settings.markModified("pushToggles");
    await settings.save();
    res.json({ toggles });
  } catch (err) { next(err); }
});

router.put("/admin/templates", protect, adminOnly, async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = new Settings({});
    const templates = { ...(settings.pushTemplates || {}) };
    for (const t of PUSH_TYPES) {
      const v = req.body?.[t];
      if (v && (v.title || v.body)) templates[t] = { title: String(v.title || "").slice(0, 120), body: String(v.body || "").slice(0, 300) };
      else if (v) delete templates[t];
    }
    settings.pushTemplates = templates;
    settings.markModified("pushTemplates");
    await settings.save();
    res.json({ templates });
  } catch (err) { next(err); }
});

// Broadcast offer/announcement. audience: customers | admins | all
router.post("/broadcast", protect, adminOnly, async (req, res) => {
  const { title, body, url, audience } = req.body || {};
  if (!title || !body) return res.status(400).json({ message: "title and body required" });
  const kind = ["customers", "admins", "all"].includes(audience) ? audience : "customers";
  const result = await notify("offer", { title, body, url: url || "/" }, { kind });
  res.json(result);
});

router.post("/admin/test", protect, adminOnly, async (req, res) => {
  const result = await notify("offer",
    { title: "খালেস প্রোডাক্ট — টেস্ট নোটিফিকেশন 🔔", body: "Push notification ঠিকমতো কাজ করছে!", url: "/admin/notifications" },
    { kind: "admins" });
  res.json(result);
});

router.post("/admin/run-reminders", protect, adminOnly, async (req, res, next) => {
  try { res.json({ ok: true, results: await runReminders() }); }
  catch (err) { next(err); }
});

router.patch("/admin/messages/:id/read", protect, adminOnly, async (req, res, next) => {
  try {
    await Message.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
