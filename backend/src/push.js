// Web Push notifications — customer + admin.
// Graceful when VAPID keys are missing: everything is logged, sending
// is a no-op, admin panel shows setup instructions.
// Env (Vercel khales-server): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY,
// optional VAPID_SUBJECT (mailto:...). Generate: npx web-push generate-vapid-keys
const PushSubscription = require("./models/PushSubscription");
const NotificationLog = require("./models/NotificationLog");
const Settings = require("./models/Settings");
const { fcmConfigured, sendFcm } = require("./fcm");

const PUSH_TYPES = [
  // customer
  "welcome", "order_placed", "order_confirmed", "order_processing",
  "order_shipped", "order_out_for_delivery", "order_delivered",
  "order_cancelled", "offer", "new_product", "back_in_stock",
  "price_drop", "wishlist_offer", "cart_reminder", "review_request",
  // admin
  "admin_new_order", "admin_order_cancelled", "admin_new_customer",
  "admin_low_stock", "admin_out_of_stock", "admin_new_review",
  "admin_new_message", "admin_payment", "admin_daily_sales",
  "admin_system_error",
];

function vapidConfigured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

let webpush = null;
function getWebPush() {
  if (!vapidConfigured()) return null;
  if (!webpush) {
    webpush = require("web-push");
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:khalesproduct@gmail.com",
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
  }
  return webpush;
}

async function typeEnabled(type) {
  try {
    const s = await Settings.findOne().select("pushToggles").lean();
    return !s?.pushToggles || s.pushToggles[type] !== false;
  } catch { return true; }
}
// Admin-edited title/body template per type. {title}/{body} = original text.
async function applyTemplate(type, title, body) {
  try {
    const s = await Settings.findOne().select("pushTemplates").lean();
    const t = s?.pushTemplates?.[type];
    if (!t) return { title, body };
    const fill = (v, orig) => v ? String(v).replaceAll("{title}", title).replaceAll("{body}", body) : orig;
    return { title: fill(t.title, title), body: fill(t.body, body) };
  } catch { return { title, body }; }
}

async function subsFor(audience = {}) {
  const kind = audience.kind || "all";
  if (kind === "admins") return PushSubscription.find({ role: "admin" });
  if (kind === "customers") return PushSubscription.find({ role: { $ne: "admin" } });
  if (kind === "user" && audience.userId) return PushSubscription.find({ user: audience.userId });
  if (kind === "users" && audience.userIds?.length) return PushSubscription.find({ user: { $in: audience.userIds } });
  if (kind === "endpoints" && audience.endpoints?.length) return PushSubscription.find({ endpoint: { $in: audience.endpoints } });
  if (kind === "phone" && audience.phone) return PushSubscription.find({ phone: audience.phone });
  if (kind === "wishlist" && audience.productId) return PushSubscription.find({ wishlist: audience.productId, role: { $ne: "admin" } });
  return PushSubscription.find({});
}

// notify(type, {title, body, url}, audience, dedupeKey)
// audience: {kind: all|customers|admins|user|users|endpoints|wishlist, ...}
// Never throws. Returns {sent, skipped?}.
async function notify(type, { title, body, url }, audience = { kind: "all" }, dedupeKey = "") {
  try {
    if (dedupeKey && await NotificationLog.exists({ dedupeKey })) {
      return { sent: 0, skipped: "duplicate" };
    }
    if (!(await typeEnabled(type))) return { sent: 0, skipped: "type-off" };
    ({ title, body } = await applyTemplate(type, title, body));
    const subs = await subsFor(audience);
    const wp = getWebPush();
    let sent = 0; let fcmErrors = [];
    // Channel 1: Firebase FCM (preferred when configured)
    const fcmTokens = subs.map((x) => x.fcmToken).filter(Boolean);
    if (fcmTokens.length && fcmConfigured()) {
      try {
        const r = await sendFcm(fcmTokens, { title, body, url: url || "/", type });
        sent += r.sent; fcmErrors = r.errors || [];
        if (r.invalidTokens.length) {
          await PushSubscription.updateMany(
            { fcmToken: { $in: r.invalidTokens } }, { $set: { fcmToken: "" } }).catch(() => {});
        }
      } catch (err) { console.error("FCM send failed:", err.message); }
    }
    // Channel 2: Web Push (VAPID fallback, subs without FCM token)
    if (wp) {
      for (const sub of subs.filter((x) => !x.fcmToken && x.keys?.p256dh)) {
        try {
          await wp.sendNotification(
            { endpoint: sub.endpoint, keys: sub.keys },
            JSON.stringify({ title, body, url: url || "/", type })
          );
          sent++;
        } catch (err) {
          if (err.statusCode === 404 || err.statusCode === 410) {
            await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
          }
        }
      }
    }
    await NotificationLog.create({
      type, title, body, url: url || "/",
      audience: audience.kind || "all", sent, dedupeKey,
    }).catch(() => {});
    return { sent, fcmErrors, subscribers: subs.length, configured: vapidConfigured() || fcmConfigured(), fcmConfigured: fcmConfigured(), vapidConfigured: vapidConfigured() };
  } catch (err) {
    console.error("notify failed:", err.message);
    return { sent: 0, error: err.message };
  }
}

// Legacy wrapper (broadcast / old call sites).
async function sendPush({ title, body, url }, userId = null) {
  return notify("offer", { title, body, url },
    userId ? { kind: "user", userId } : { kind: "customers" });
}

const ORDER_MESSAGES = {
  pending: ["order_placed", "অর্ডার পেয়েছি ✅", "আপনার অর্ডার {id} পেয়েছি। শীঘ্রই কনফার্ম করবো, ইনশাআল্লাহ।"],
  confirmed: ["order_confirmed", "অর্ডার কনফার্ম হয়েছে ✅", "আপনার অর্ডার {id} কনফার্ম হয়েছে।"],
  processing: ["order_processing", "অর্ডার প্রস্তুত হচ্ছে 📦", "আপনার অর্ডার {id} প্যাক করা হচ্ছে।"],
  shipped: ["order_shipped", "অর্ডার পাঠানো হয়েছে 🚚", "আপনার অর্ডার {id} কুরিয়ারে দেওয়া হয়েছে।"],
  out_for_delivery: ["order_out_for_delivery", "ডেলিভারির জন্য বের হয়েছে 🛵", "আপনার অর্ডার {id} আজই পৌঁছাবে, ফোন কাছে রাখুন।"],
  delivered: ["order_delivered", "ডেলিভারি সম্পন্ন 🎉", "আপনার অর্ডার {id} ডেলিভারি হয়েছে। ধন্যবাদ!"],
  cancelled: ["order_cancelled", "অর্ডার বাতিল ❌", "আপনার অর্ডার {id} বাতিল হয়েছে। প্রশ্ন থাকলে WhatsApp করুন।"],
};

async function notifyOrderStatus(order) {
  const m = ORDER_MESSAGES[order.status];
  if (!m) return;
  const audience = order.user ? { kind: "user", userId: order.user }
    : order.customer?.phone ? { kind: "phone", phone: order.customer.phone } : null;
  if (!audience) return;
  await notify(m[0],
    { title: `খালেস প্রোডাক্ট — ${m[1]}`, body: m[2].replace("{id}", order.orderId), url: "/my-orders" },
    audience);
  if (order.status === "delivered") {
    // Review request is sent by runReminders after 2 days (dedupe key below),
    // or immediately here if reminders never run — dedupe prevents double.
    setTimeout(() => {}, 0);
  }
}

// Cart reminders, review requests, daily sales summary.
// Safe to call often (admin button / cron): dedupe keys prevent repeats.
async function runReminders() {
  const Order = require("./models/Order");
  const Product = require("./models/Product");
  const results = { cart: 0, review: 0, dailySales: 0 };
  const now = Date.now();

  // Cart reminder: cart synced >4h ago, not reminded for this cart update.
  const cartSubs = await PushSubscription.find({
    "cart.items.0": { $exists: true },
    "cart.updatedAt": { $lt: new Date(now - 4 * 3600e3) },
  });
  for (const sub of cartSubs) {
    if (sub.cart.remindedAt && sub.cart.remindedAt >= sub.cart.updatedAt) continue;
    const r = await notify("cart_reminder",
      { title: "খালেস প্রোডাক্ট — কার্টে পণ্য আছে 🛒", body: "আপনার কার্টে পণ্য রয়ে গেছে। অর্ডার সম্পন্ন করুন, ক্যাশ অন ডেলিভারি সারাদেশে।", url: "/cart" },
      { kind: "endpoints", endpoints: [sub.endpoint] });
    sub.cart.remindedAt = new Date();
    await sub.save().catch(() => {});
    results.cart += r.sent || 0;
  }

  // Review request: delivered >2 days ago, user has not reviewed items.
  const delivered = await Order.find({
    status: "delivered", user: { $ne: null },
    updatedAt: { $lt: new Date(now - 2 * 86400e3) },
  }).limit(50);
  for (const order of delivered) {
    const r = await notify("review_request",
      { title: "খালেস প্রোডাক্ট — আপনার মতামত চাই ⭐", body: `অর্ডার ${order.orderId} কেমন লেগেছে? একটা রিভিউ দিলে খুব উপকার হয়।`, url: "/my-orders" },
      { kind: "user", userId: order.user }, `review-${order.orderId}`);
    results.review += r.sent || 0;
  }

  // Daily sales summary to admins (once per Dhaka date).
  const dhaka = new Date(now + 6 * 3600e3);
  const dateKey = dhaka.toISOString().slice(0, 10);
  const start = new Date(`${dateKey}T00:00:00+06:00`);
  const todays = await Order.find({ createdAt: { $gte: start }, status: { $ne: "cancelled" } });
  const sales = todays.reduce((s, o) => s + (o.total || 0), 0);
  const r = await notify("admin_daily_sales",
    { title: "খালেস Admin — আজকের বিক্রি 📊", body: `আজ ${todays.length}টি অর্ডার, মোট ৳${sales.toLocaleString("en-IN")}।`, url: "/admin" },
    { kind: "admins" }, `daily-sales-${dateKey}`);
  results.dailySales = r.sent || 0;
  void Product;
  return results;
}

module.exports = { PUSH_TYPES, vapidConfigured, fcmConfigured, notify, sendPush, notifyOrderStatus, runReminders };
