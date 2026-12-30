const express = require("express");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Banner = require("../models/Banner");
const Coupon = require("../models/Coupon");
const Order = require("../models/Order");
const User = require("../models/User");
const Settings = require("../models/Settings");
const { protect, adminOnly } = require("../middleware/auth");
const { sendPush, notify, notifyOrderStatus } = require("../push");
const { makeSlug, publicUser } = require("../utils/helpers");
const seedData = require("../seedData");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const mongoose = require("mongoose");
const {
  updateAuthAccount,
  getCredentialHash,
  ensureAuthUser,
  revokeUserSessions,
} = require("../authSync");

const router = express.Router();

// Every admin route needs a logged-in admin (403 for customers).
router.use(protect, adminOnly);


// ---------- Cloudinary signed upload ----------
// POST /api/admin/upload/sign { folder? } -> signature for direct
// browser -> Cloudinary upload. Admin only (router guard above).
// Needs CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET
// in server env. Without them: 503 with a clear setup message.
router.post("/upload/sign", (req, res) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return res.status(503).json({
      message:
        "Image upload is not set up yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in Vercel (khales-server) Environment Variables, then redeploy.",
      code: "CLOUDINARY_NOT_CONFIGURED",
    });
  }
  const folder = String(req.body?.folder || "khales").replace(/[^a-zA-Z0-9/_-]/g, "") || "khales";
  const timestamp = Math.round(Date.now() / 1000);
  const signature = crypto
    .createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");
  res.json({ cloudName, apiKey, timestamp, signature, folder });
});

// ---------- Stats ----------
// GET /api/admin/stats?range=7|30|90|365   (default 30)
// Backward compatible: totalSales, totalOrders, totalProducts,
// totalCustomers, recentOrders and salesByDay keep their old meaning.
// Extra fields power the redesigned overview dashboard. Sales/revenue
// always exclude cancelled orders. "Today" / "this month" use the
// Asia/Dhaka calendar (UTC+6, no DST).
//
// Range fields (current period = last `range` Dhaka days incl. today;
// previous period = the equal-length period right before it):
//   range       the range actually used (invalid input -> 30)
//   salesSeries [{date,total,orders}] zero-filled; daily for 7/30,
//               7-day buckets (date = bucket start) for 90/365,
//               at most 52 points
//   topSelling  [{productId,name,nameEn,image,qty,revenue}] top 5 by
//               qty in the current period, cancelled excluded
//   trends      {orders,sales,pending,products} each
//               {current,previous,pct}; pct is null when previous
//               is 0. orders/pending/products count rows created in
//               the period; sales is non-cancelled revenue.
//   totalUsers, totalAdmins, blockedUsers, reviewsCount (embedded
//   product reviews), inventoryValue (sum price*stock), totalStock
const LOW_STOCK_AT = 5;

function dhakaParts(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

// UTC instant of 00:00 Asia/Dhaka on the given Dhaka calendar date.
function dhakaMidnightUtc(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day) - 6 * 60 * 60 * 1000);
}

const DAY_MS = 24 * 60 * 60 * 1000;

// Dhaka calendar date key (YYYY-MM-DD) for the day starting at the
// given Dhaka-midnight instant.
function dhakaDateKey(dayStartUtc) {
  const d = dhakaParts(new Date(dayStartUtc.getTime() + 12 * 60 * 60 * 1000));
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

function trend(current, previous) {
  return {
    current,
    previous,
    pct:
      previous === 0
        ? null
        : Math.round(((current - previous) / previous) * 1000) / 10,
  };
}

router.get("/stats", async (req, res, next) => {
  try {
    const now = new Date();
    const { year, month, day } = dhakaParts(now);
    const startOfToday = dhakaMidnightUtc(year, month, day);
    const startOfMonth = dhakaMidnightUtc(year, month, 1);
    const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * DAY_MS);
    const notCancelled = { status: { $ne: "cancelled" } };

    const range = [7, 30, 90, 365].includes(Number(req.query.range))
      ? Number(req.query.range)
      : 30;
    const periodStart = new Date(startOfToday.getTime() - (range - 1) * DAY_MS);
    const periodEnd = new Date(startOfToday.getTime() + DAY_MS); // exclusive
    const prevStart = new Date(periodStart.getTime() - range * DAY_MS);
    const inPeriod = { createdAt: { $gte: periodStart, $lt: periodEnd } };
    const inPrev = { createdAt: { $gte: prevStart, $lt: periodStart } };

    const salesSince = (from) =>
      Order.aggregate([
        { $match: { ...notCancelled, createdAt: { $gte: from } } },
        { $group: { _id: null, total: { $sum: "$total" }, orders: { $sum: 1 } } },
      ]).then((r) => (r.length ? r[0] : { total: 0, orders: 0 }));

    const salesIn = (window) =>
      Order.aggregate([
        { $match: { ...notCancelled, ...window } },
        { $group: { _id: null, total: { $sum: "$total" } } },
      ]).then((r) => (r.length ? r[0].total : 0));

    const [
      totalOrders,
      totalProducts,
      totalCustomers,
      totalCategories,
      totalBanners,
      totalCoupons,
      activeCoupons,
      recentOrders,
      recentCustomerDocs,
      lowStock,
      lowStockCount,
      outOfStockCount,
      categories,
      productCounts,
      statusCounts,
      allSales,
      todaySales,
      monthSales,
      ordersToday,
      ordersThisMonth,
      byDay,
      totalUsers,
      totalAdmins,
      blockedUsers,
      inventory,
      periodByDay,
      topSellingAgg,
      ordersCurrent,
      ordersPrevious,
      salesCurrent,
      salesPrevious,
      pendingCurrent,
      pendingPrevious,
      productsCurrent,
      productsPrevious,
    ] = await Promise.all([
      Order.countDocuments(),
      Product.countDocuments(),
      User.countDocuments({ role: "customer" }),
      Category.countDocuments(),
      Banner.countDocuments(),
      Coupon.countDocuments(),
      Coupon.countDocuments({ isActive: true }),
      Order.find().sort({ createdAt: -1 }).limit(5),
      User.find({ role: "customer" }).sort({ createdAt: -1 }).limit(5),
      Product.find({ stock: { $lte: LOW_STOCK_AT } })
        .sort({ stock: 1, name: 1 })
        .limit(10)
        .select("name nameEn slug category stock price image"),
      Product.countDocuments({ stock: { $lte: LOW_STOCK_AT } }),
      Product.countDocuments({ stock: { $lte: 0 } }),
      Category.find().sort({ sortOrder: 1, createdAt: 1 }).select("name nameEn slug"),
      Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      salesSince(new Date(0)),
      salesSince(startOfToday),
      salesSince(startOfMonth),
      Order.countDocuments({ createdAt: { $gte: startOfToday } }),
      Order.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Order.aggregate([
        { $match: { ...notCancelled, createdAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Dhaka",
              },
            },
            total: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      User.countDocuments(),
      User.countDocuments({ role: "admin" }),
      User.countDocuments({ isBlocked: true }),
      // Reviews are embedded in Product (no Review model).
      Product.aggregate([
        {
          $group: {
            _id: null,
            inventoryValue: { $sum: { $multiply: ["$price", "$stock"] } },
            totalStock: { $sum: "$stock" },
            reviewsCount: { $sum: { $size: { $ifNull: ["$reviews", []] } } },
          },
        },
      ]).then((r) =>
        r.length ? r[0] : { inventoryValue: 0, totalStock: 0, reviewsCount: 0 }
      ),
      Order.aggregate([
        { $match: { ...notCancelled, ...inPeriod } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Dhaka",
              },
            },
            total: { $sum: "$total" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: { ...notCancelled, ...inPeriod } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            name: { $first: "$items.name" },
            image: { $first: "$items.image" },
            qty: { $sum: "$items.qty" },
            revenue: { $sum: { $multiply: ["$items.price", "$items.qty"] } },
          },
        },
        { $sort: { qty: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Order.countDocuments(inPeriod),
      Order.countDocuments(inPrev),
      salesIn(inPeriod),
      salesIn(inPrev),
      Order.countDocuments({ status: "pending", ...inPeriod }),
      Order.countDocuments({ status: "pending", ...inPrev }),
      Product.countDocuments(inPeriod),
      Product.countDocuments(inPrev),
    ]);

    const totalSales = allSales.total;

    // Fill in zero-sales days so the chart always shows 7 bars.
    const byDayMap = new Map(byDay.map((d) => [d._id, d]));
    const salesByDay = [];
    for (let i = 6; i >= 0; i--) {
      const d = dhakaParts(new Date(startOfToday.getTime() - i * 24 * 60 * 60 * 1000 + 12 * 60 * 60 * 1000));
      const key = `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
      const hit = byDayMap.get(key);
      salesByDay.push({ date: key, total: hit ? hit.total : 0, orders: hit ? hit.orders : 0 });
    }

    // Range series: zero-filled daily points for 7/30; 7-day buckets
    // for 90/365 (last bucket absorbs the remainder so 365 days stay
    // within 52 points). Bucket date = first Dhaka day in the bucket.
    const periodByDayMap = new Map(periodByDay.map((d) => [d._id, d]));
    const bucketDays = range > 30 ? 7 : 1;
    const bucketCount = Math.min(52, Math.ceil(range / bucketDays));
    const salesSeries = [];
    for (let b = 0; b < bucketCount; b++) {
      const bucketStart = new Date(periodStart.getTime() + b * bucketDays * DAY_MS);
      const daysInBucket =
        b === bucketCount - 1 ? range - b * bucketDays : bucketDays;
      let total = 0;
      let orders = 0;
      for (let i = 0; i < daysInBucket; i++) {
        const hit = periodByDayMap.get(
          dhakaDateKey(new Date(bucketStart.getTime() + i * DAY_MS))
        );
        if (hit) {
          total += hit.total;
          orders += hit.orders;
        }
      }
      salesSeries.push({ date: dhakaDateKey(bucketStart), total, orders });
    }

    // Top sellers: prefer the product's current name/nameEn/image,
    // fall back to the snapshot stored on the order item.
    const topProducts = topSellingAgg.length
      ? await Product.find({ _id: { $in: topSellingAgg.map((t) => t._id) } })
          .select("name nameEn image")
          .lean()
      : [];
    const topProductById = new Map(topProducts.map((p) => [p._id.toString(), p]));
    const topSelling = topSellingAgg.map((t) => {
      const product = topProductById.get(String(t._id));
      return {
        productId: String(t._id),
        name: (product && product.name) || t.name || "",
        nameEn: (product && product.nameEn) || "",
        image: (product && product.image) || t.image || "",
        qty: t.qty,
        revenue: t.revenue,
      };
    });

    const trends = {
      orders: trend(ordersCurrent, ordersPrevious),
      sales: trend(salesCurrent, salesPrevious),
      pending: trend(pendingCurrent, pendingPrevious),
      products: trend(productsCurrent, productsPrevious),
    };

    const ordersByStatus = {
      pending: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const s of statusCounts) {
      if (s._id in ordersByStatus) ordersByStatus[s._id] = s.count;
    }

    // Per-category product counts: every category (even with 0
    // products), plus any product category slug with no category row.
    const countBySlug = new Map(productCounts.map((c) => [c._id, c.count]));
    const productsByCategory = categories.map((c) => ({
      slug: c.slug,
      name: c.name,
      nameEn: c.nameEn || "",
      count: countBySlug.get(c.slug) || 0,
    }));
    const knownSlugs = new Set(categories.map((c) => c.slug));
    for (const c of productCounts) {
      if (c._id && !knownSlugs.has(c._id)) {
        productsByCategory.push({ slug: c._id, name: c._id, nameEn: "", count: c.count });
      }
    }

    const recentCustomers = recentCustomerDocs.map((u) => ({
      ...publicUser(u),
      createdAt: u.createdAt,
    }));

    res.json({
      // Original fields (unchanged meaning).
      totalSales,
      totalOrders,
      totalProducts,
      totalCustomers,
      recentOrders,
      salesByDay,
      // Added for the overview dashboard.
      totalRevenue: totalSales,
      salesToday: todaySales.total,
      salesThisMonth: monthSales.total,
      ordersToday,
      ordersThisMonth,
      avgOrderValue: allSales.orders ? Math.round(totalSales / allSales.orders) : 0,
      pendingOrders: ordersByStatus.pending,
      ordersByStatus,
      totalCategories,
      totalBanners,
      totalCoupons,
      activeCoupons,
      productsByCategory,
      lowStock,
      lowStockCount,
      outOfStockCount,
      lowStockThreshold: LOW_STOCK_AT,
      recentCustomers,
      // Range dashboard fields (see comment above the route).
      range,
      salesSeries,
      topSelling,
      trends,
      totalUsers,
      totalAdmins,
      blockedUsers,
      reviewsCount: inventory.reviewsCount,
      inventoryValue: inventory.inventoryValue,
      totalStock: inventory.totalStock,
    });
  } catch (err) {
    next(err);
  }
});

// ---------- Generic CRUD helper ----------
// Builds GET list / POST / PUT /:id / DELETE /:id for a model.
function crud(path, Model, key, prepare, plural, hooks = {}) {
  // GET /api/admin/<path>
  router.get("/" + path, async (req, res, next) => {
    try {
      const sort = Model.schema.path("sortOrder") ? { sortOrder: 1 } : { createdAt: -1 };
      const items = await Model.find().sort(sort);
      res.json({ [plural || key + "s"]: items });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/admin/<path>
  router.post("/" + path, async (req, res, next) => {
    try {
      const data = prepare ? await prepare({ ...req.body }) : req.body;
      const item = await Model.create(data);
      if (hooks.onCreate) hooks.onCreate(item).catch(() => {});
      res.status(201).json({ [key]: item });
    } catch (err) {
      next(err);
    }
  });

  // PUT /api/admin/<path>/:id
  router.put("/" + path + "/:id", async (req, res, next) => {
    try {
      const data = prepare ? await prepare({ ...req.body }, req.params.id) : req.body;
      delete data._id;
      const before = hooks.onUpdate ? await Model.findById(req.params.id).lean() : null;
      const item = await Model.findByIdAndUpdate(req.params.id, data, {
        new: true,
        runValidators: true,
      });
      if (!item) return res.status(404).json({ message: key + " not found" });
      if (hooks.onUpdate && before) hooks.onUpdate(before, item).catch(() => {});
      res.json({ [key]: item });
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/admin/<path>/:id
  router.delete("/" + path + "/:id", async (req, res, next) => {
    try {
      const item = await Model.findByIdAndDelete(req.params.id);
      if (!item) return res.status(404).json({ message: key + " not found" });
      res.json({ message: key + " deleted" });
    } catch (err) {
      next(err);
    }
  });
}

// Make sure a slug is present and unique.
async function uniqueSlug(Model, base, selfId) {
  let slug = makeSlug(base) || "item";
  let candidate = slug;
  let n = 2;
  while (true) {
    const found = await Model.findOne({ slug: candidate });
    if (!found || (selfId && found._id.toString() === selfId)) return candidate;
    candidate = slug + "-" + n++;
  }
}

crud("products", Product, "product", async (data, selfId) => {
  data.slug = await uniqueSlug(Product, data.slug || data.nameEn || data.name, selfId);
  data.price = Number(data.price) || 0;
  data.oldPrice = Number(data.oldPrice) || 0;
  data.bestSelling = data.bestSelling === true || data.bestSelling === "true";
  data.isFeatured = data.isFeatured === true || data.isFeatured === "true";
  if (data.image && (!data.images || data.images.length === 0)) {
    data.images = [data.image];
  }
  return data;
}, "products", {
  onCreate: async (item) => {
    await notify("new_product",
      { title: "খালেস প্রোডাক্ট — নতুন পণ্য 🌿", body: `${item.name} — মাত্র ৳${item.price}। এখনই অর্ডার করুন!`, url: `/product/${item.slug}` },
      { kind: "customers" });
  },
  onUpdate: async (before, item) => {
    const url = `/product/${item.slug}`;
    if ((before.stock || 0) <= 0 && item.stock > 0) {
      await notify("back_in_stock",
        { title: "খালেস প্রোডাক্ট — আবার স্টকে এসেছে ✅", body: `${item.name} আবার পাওয়া যাচ্ছে।`, url },
        { kind: "customers" });
      await notify("wishlist_offer",
        { title: "খালেস প্রোডাক্ট — উইশলিস্টের পণ্য স্টকে 💚", body: `${item.name} আবার স্টকে এসেছে, অর্ডার করুন!`, url },
        { kind: "wishlist", productId: item._id });
    }
    if (item.price < before.price) {
      await notify("price_drop",
        { title: "খালেস প্রোডাক্ট — দাম কমেছে 🔻", body: `${item.name}: ৳${before.price} থেকে এখন ৳${item.price}!`, url },
        { kind: "customers" });
      await notify("wishlist_offer",
        { title: "খালেস প্রোডাক্ট — উইশলিস্টে অফার 💚", body: `${item.name} এর দাম কমে ৳${item.price} হয়েছে!`, url },
        { kind: "wishlist", productId: item._id });
    }
    if (item.stock <= 0 && before.stock > 0) {
      await notify("admin_out_of_stock",
        { title: "খালেস Admin — স্টক শেষ ⚠️", body: `${item.nameEn || item.name} এর স্টক শেষ।`, url: "/admin/products" },
        { kind: "admins" });
    } else if (item.stock > 0 && item.stock <= 5 && before.stock > 5) {
      await notify("admin_low_stock",
        { title: "খালেস Admin — স্টক কম ⚠️", body: `${item.nameEn || item.name}: মাত্র ${item.stock}টি বাকি।`, url: "/admin/products" },
        { kind: "admins" });
    }
  },
});

crud(
  "categories",
  Category,
  "category",
  async (data, selfId) => {
    data.slug = await uniqueSlug(Category, data.slug || data.nameEn || data.name, selfId);
    return data;
  },
  "categories"
);

crud("banners", Banner, "banner", async (data) => {
  const allowed = ["hero", "hero-right", "popup", "wide"];
  let list = Array.isArray(data.placements) ? data.placements : data.placement ? [data.placement] : [];
  list = [...new Set(list.filter((x) => allowed.includes(x)))];
  if (data.showInPopup === true && !list.includes("popup")) list.push("popup");
  if (!list.length) { const e = new Error("Select at least one place where this banner will show."); e.status = 400; throw e; }
  data.placements = list;
  data.placement = list[0]; // legacy sync
  data.showInPopup = list.includes("popup");
  // Banner size: only known presets/aspects, width 50-100% (0 = auto).
  if (!["small", "medium", "large"].includes(data.size)) data.size = "";
  if (!["21:9", "2:1", "16:9", "16:10", "3:2", "4:3", "1:1"].includes(data.aspect)) data.aspect = "";
  const wp = Number(data.widthPercent) || 0;
  data.widthPercent = wp ? Math.min(100, Math.max(50, Math.round(wp))) : 0;
  return data;
});
crud("coupons", Coupon, "coupon", async (data) => {
  if (data.code) data.code = String(data.code).toUpperCase().trim();
  return data;
}, "coupons", {
  onCreate: async (item) => {
    if (item.isActive === false) return;
    const off = item.type === "percent" ? `${item.value}% ছাড়` : `৳${item.value} ছাড়`;
    await notify("offer",
      { title: "খালেস প্রোডাক্ট — নতুন অফার 🎁", body: `কুপন ${item.code} ব্যবহারে ${off}!`, url: "/" },
      { kind: "customers" });
  },
});

// ---------- Orders ----------
// GET /api/admin/orders?status=
router.get("/orders", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// PUT /api/admin/orders/:id  { status, paymentStatus }
router.put("/orders/:id", async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const { status, paymentStatus } = req.body;
    const statuses = ["pending", "confirmed", "processing", "shipped", "out_for_delivery", "delivered", "cancelled"];
    const paymentStatuses = ["pending", "paid", "refunded"];

    if (status && !statuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    if (paymentStatus && !paymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({ message: "Invalid paymentStatus" });
    }

    // Cancelling gives the stock back (only once).
    if (status === "cancelled" && order.status !== "cancelled") {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty } });
      }
    }

    const statusChanged = status && status !== order.status;
    const paymentChanged = paymentStatus && paymentStatus !== order.paymentStatus;
    if (status) order.status = status;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    await order.save();
    if (statusChanged) {
      notifyOrderStatus(order).catch(() => {});
      if (status === "cancelled") {
        notify("admin_order_cancelled",
          { title: "খালেস Admin — অর্ডার বাতিল ❌", body: `${order.orderId} বাতিল হয়েছে (৳${order.total})।`, url: "/admin/orders" },
          { kind: "admins" }).catch(() => {});
      }
    }
    if (paymentChanged) {
      notify("admin_payment",
        { title: "খালেস Admin — পেমেন্ট আপডেট 💰", body: `${order.orderId}: পেমেন্ট এখন ${paymentStatus} (৳${order.total})।`, url: "/admin/orders" },
        { kind: "admins" }).catch(() => {});
      if (order.user && paymentStatus === "paid") {
        notify("offer",
          { title: "খালেস প্রোডাক্ট — পেমেন্ট পেয়েছি ✅", body: `অর্ডার ${order.orderId} এর পেমেন্ট সম্পন্ন। ধন্যবাদ!`, url: "/my-orders" },
          { kind: "user", userId: order.user }).catch(() => {});
      }
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// ---------- Users / customers ----------
// publicUser + createdAt + orderCount, for the admin user list.
async function usersWithOrderCount(filter) {
  const [users, orderCounts] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }),
    Order.aggregate([
      { $match: { user: { $ne: null } } },
      { $group: { _id: "$user", count: { $sum: 1 } } },
    ]),
  ]);
  const countByUser = new Map(orderCounts.map((c) => [String(c._id), c.count]));
  return users.map((u) => ({
    ...publicUser(u), // includes role + isBlocked + createdAt
    orderCount: countByUser.get(u._id.toString()) || 0,
  }));
}

// GET /api/admin/users — ALL users, admins included.
router.get("/users", async (req, res, next) => {
  try {
    res.json({ users: await usersWithOrderCount({}) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id  { role?: "customer"|"admin", isBlocked?: boolean }
// Guards (all 400 with a clear message): invalid role/isBlocked,
// blocking or demoting yourself, demoting/blocking the last admin.
// Writes both stores exactly (legacy + Better Auth) and revokes the
// target's sessions on block and on demote.
router.patch("/users/:id", async (req, res, next) => {
  try {
    const { role, isBlocked } = req.body || {};
    if (role === undefined && isBlocked === undefined) {
      return res.status(400).json({ message: "Provide role and/or isBlocked" });
    }
    if (role !== undefined && !["customer", "admin"].includes(role)) {
      return res.status(400).json({ message: "Role must be customer or admin" });
    }
    if (isBlocked !== undefined && typeof isBlocked !== "boolean") {
      return res.status(400).json({ message: "isBlocked must be true or false" });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const target = await User.findById(req.params.id).select("+password");
    if (!target) return res.status(404).json({ message: "User not found" });

    const isSelf = target._id.toString() === req.user._id.toString();
    const demoting = target.role === "admin" && role === "customer";
    const blocking = isBlocked === true && target.isBlocked !== true;
    const blockingAdmin = target.role === "admin" && isBlocked === true;

    if (isSelf && isBlocked === true) {
      return res.status(400).json({ message: "You cannot block yourself" });
    }
    if (isSelf && demoting) {
      return res.status(400).json({ message: "You cannot demote yourself" });
    }
    if (demoting || blockingAdmin) {
      const otherAdmins = await User.countDocuments({
        role: "admin",
        _id: { $ne: target._id },
      });
      if (otherAdmins === 0) {
        return res
          .status(400)
          .json({ message: "Cannot demote or block the last remaining admin" });
      }
    }

    if (role !== undefined) target.role = role;
    if (isBlocked !== undefined) target.isBlocked = isBlocked;
    await target.save();

    // Mirror exactly into Better Auth (creates the mirror first if a
    // legacy-only account somehow has none, using its stored hash).
    await ensureAuthUser(target.toObject());
    await updateAuthAccount(target._id, {
      role: target.role,
      isBlocked: target.isBlocked === true,
    });

    if (blocking || demoting) {
      await revokeUserSessions(target._id);
    }

    const orderCount = await Order.countDocuments({ user: target._id });
    res.json({
      user: { ...publicUser(target), orderCount },
      message: "User updated",
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/customers (kept; now also isBlocked/createdAt/orderCount)
router.get("/customers", async (req, res, next) => {
  try {
    res.json({ customers: await usersWithOrderCount({ role: "customer" }) });
  } catch (err) {
    next(err);
  }
});

// ---------- Settings ----------
// PUT /api/admin/settings
router.put("/settings", async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = new Settings(seedData.settings);

    const fields = [
      "shopName", "shopNameEn", "tagline", "manufacturer",
      "phone", "whatsapp", "email", "address",
      "facebook", "instagram", "youtube",
      "deliveryDhaka", "deliveryOutside", "freeDeliveryAbove",
      "popupEnabled", "appOfferTitle", "appOfferText", "appOfferCoupon",
      "heroEnabled", "wideBannerEnabled", "appOfferEnabled",
      "topOfferEnabled", "topOfferText", "topOfferLink",
      "defaultLanguage", "featuredCategoriesEnabled", "topSellingEnabled",
      "topSellingCount", "allProductsEnabled", "recentlyViewedEnabled",
      "trustEnabled", "reviewsEnabled", "whatsappEnabled",
    ];
    for (const field of fields) {
      if (req.body[field] !== undefined) settings[field] = req.body[field];
    }
    settings.deliveryDhaka = Number(settings.deliveryDhaka) || 0;
    settings.deliveryOutside = Number(settings.deliveryOutside) || 0;
    settings.freeDeliveryAbove = Number(settings.freeDeliveryAbove) || 0;
    settings.popupEnabled = settings.popupEnabled !== false;
    settings.heroEnabled = settings.heroEnabled !== false;
    settings.wideBannerEnabled = settings.wideBannerEnabled !== false;
    settings.appOfferEnabled = settings.appOfferEnabled !== false;
    settings.topOfferEnabled = settings.topOfferEnabled !== false;
    if (!["bn", "en", "ar"].includes(settings.defaultLanguage)) settings.defaultLanguage = "en";
    settings.topSellingCount = Math.min(12, Math.max(1, Number(settings.topSellingCount) || 4));
    for (const k of ["featuredCategoriesEnabled","topSellingEnabled","allProductsEnabled","recentlyViewedEnabled","trustEnabled","reviewsEnabled","whatsappEnabled"]) settings[k] = settings[k] !== false;
    await settings.save();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

// ---------- Admin account (change own email / password) ----------
// PUT /api/admin/account { currentPassword, newEmail?, newPassword?, name?, phone? }
router.put("/account", async (req, res, next) => {
  try {
    const { currentPassword, newEmail, newPassword, name, phone } = req.body;
    if (!currentPassword) {
      return res.status(400).json({ message: "Current password is required" });
    }
    const admin = await User.findById(req.user._id).select("+password");
    if (!admin) return res.status(401).json({ message: "Current password is wrong" });
    // Accept the password if it matches either copy (legacy hash or
    // Better Auth credential hash — normally they are identical).
    const legacyMatched = await admin.matchPassword(currentPassword);
    let passwordOk = legacyMatched;
    if (!passwordOk) {
      const credentialHash = await getCredentialHash(admin._id);
      if (credentialHash) passwordOk = await bcrypt.compare(currentPassword, credentialHash);
    }
    if (!passwordOk) {
      return res.status(401).json({ message: "Current password is wrong" });
    }
    if (newEmail && newEmail.toLowerCase() !== admin.email) {
      const email = newEmail.toLowerCase().trim();
      const [takenLegacy, takenAuth] = await Promise.all([
        User.findOne({ email }),
        mongoose.connection.db.collection("user").findOne({ email }),
      ]);
      if (takenLegacy || takenAuth) {
        return res.status(400).json({ message: "Email already in use" });
      }
      admin.email = email;
    }
    if (newPassword) {
      if (newPassword.length < 8) {
        return res.status(400).json({ message: "Password must be at least 8 characters" });
      }
      admin.password = newPassword; // hashed by pre-save hook
    }
    if (name) admin.name = name;
    if (phone) admin.phone = phone;
    await admin.save(); // admin.password is now the (new) bcrypt hash

    // Mirror into Better Auth so sign-in uses the new email/password.
    // Only push the legacy hash when it is known-good (new password
    // just hashed, or it matched the current password) — never
    // overwrite a good credential hash with a stale legacy one.
    await updateAuthAccount(admin._id, {
      email: admin.email,
      name: admin.name,
      phone: admin.phone,
      passwordHash: newPassword || legacyMatched ? admin.password : undefined,
    });

    res.json({ user: publicUser(admin), message: "Admin account updated" });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
