const express = require("express");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Settings = require("../models/Settings");
const { protect, optionalAuth } = require("../middleware/auth");
const { makeOrderId, BLOCKED_MESSAGE } = require("../utils/helpers");
const { checkCoupon } = require("../utils/coupon");
const seedData = require("../seedData");
const { notify, notifyOrderStatus } = require("../push");

const router = express.Router();

// POST /api/orders  (guest or logged-in customer)
// Prices, delivery and total are always calculated on the server.
router.post("/", optionalAuth, async (req, res, next) => {
  const decremented = []; // for rollback if something fails
  try {
    // A signed-in blocked account cannot order (guest checkout with
    // no token is unaffected — there is no account to block).
    if (req.user && req.user.isBlocked === true) {
      return res.status(403).json({ message: BLOCKED_MESSAGE, code: "USER_BLOCKED" });
    }
    const { items, customer, paymentMethod, couponCode } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Order items are required" });
    }
    if (
      !customer ||
      !customer.name ||
      !customer.phone ||
      !customer.district ||
      !customer.thana ||
      !customer.address
    ) {
      return res
        .status(400)
        .json({ message: "Customer name, phone, district, thana and address are required" });
    }
    const method = paymentMethod || "cod";
    if (!["cod", "bkash", "nagad"].includes(method)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }

    // Load products and check stock.
    const orderItems = [];
    let subtotal = 0;
    for (const item of items) {
      const qty = parseInt(item.qty) || 0;
      if (qty < 1) return res.status(400).json({ message: "Quantity must be at least 1" });

      const product = await Product.findById(item.productId || item.product);
      if (!product) return res.status(404).json({ message: "Product not found" });
      if (product.stock < qty) {
        return res
          .status(400)
          .json({ message: `Not enough stock for ${product.nameEn || product.name}` });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        qty,
      });
      subtotal += product.price * qty;
    }

    // Coupon (optional).
    let discount = 0;
    let usedCoupon = "";
    if (couponCode) {
      const result = await checkCoupon(
        couponCode,
        subtotal,
        req.user ? req.user._id : null
      );
      if (!result.valid) return res.status(400).json({ message: result.message });
      discount = result.discount;
      usedCoupon = String(couponCode).toUpperCase().trim();
    }

    // Delivery charge from settings.
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create(seedData.settings);

    const district = String(customer.district).toLowerCase();
    const isDhaka = district.includes("dhaka") || district.includes("ঢাকা");
    let deliveryCharge = isDhaka ? settings.deliveryDhaka : settings.deliveryOutside;
    if (subtotal >= settings.freeDeliveryAbove) deliveryCharge = 0;

    const total = subtotal - discount + deliveryCharge;

    // Decrement stock (only if enough stock is still there).
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.qty } },
        { $inc: { stock: -item.qty } },
        { new: true }
      );
      if (!updated) {
        throw Object.assign(new Error("Stock changed, please try again"), {
          status: 400,
        });
      }
      decremented.push(item);
    }

    // Unique order id like KH-XXXXXX.
    let orderId = makeOrderId();
    while (await Order.exists({ orderId })) orderId = makeOrderId();

    const order = await Order.create({
      orderId,
      user: req.user ? req.user._id : null,
      items: orderItems,
      customer: {
        name: customer.name,
        phone: customer.phone,
        district: customer.district,
        thana: customer.thana,
        address: customer.address,
        note: customer.note || "",
      },
      subtotal,
      deliveryCharge,
      discount,
      total,
      paymentMethod: method,
      paymentStatus: "pending",
      status: "pending",
      couponCode: usedCoupon,
    });

    // Push: customer order-placed + admin new order + stock alerts.
    notifyOrderStatus(order).catch(() => {});
    notify("admin_new_order",
      { title: "খালেস Admin — নতুন অর্ডার 🛒", body: `${order.orderId} — ${customer.name}, ৳${total} (${method.toUpperCase()})`, url: "/admin/orders" },
      { kind: "admins" }).catch(() => {});
    for (const item of orderItems) {
      const prod = await Product.findById(item.product).select("name nameEn stock").lean().catch(() => null);
      if (!prod) continue;
      if (prod.stock <= 0) notify("admin_out_of_stock",
        { title: "খালেস Admin — স্টক শেষ ⚠️", body: `${prod.nameEn || prod.name} এর স্টক শেষ হয়ে গেছে।`, url: "/admin/products" },
        { kind: "admins" }).catch(() => {});
      else if (prod.stock <= 5) notify("admin_low_stock",
        { title: "খালেস Admin — স্টক কম ⚠️", body: `${prod.nameEn || prod.name}: মাত্র ${prod.stock}টি বাকি।`, url: "/admin/products" },
        { kind: "admins" }).catch(() => {});
    }
    res.status(201).json({ order });
  } catch (err) {
    // Give stock back if the order could not be created.
    for (const item of decremented) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty } });
    }
    if (err.status) return res.status(err.status).json({ message: err.message });
    next(err);
  }
});

// GET /api/orders/my  (login required)
router.get("/my", protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/track?orderId=KH-XXXXXX&phone=01...
router.get("/track", async (req, res, next) => {
  try {
    const { orderId, phone } = req.query;
    if (!orderId || !phone) {
      return res.status(400).json({ message: "orderId and phone are required" });
    }
    const order = await Order.findOne({
      orderId: String(orderId).toUpperCase().trim(),
      "customer.phone": String(phone).trim(),
    });
    if (!order) return res.status(404).json({ message: "Order not found" });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
