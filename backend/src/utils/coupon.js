const Coupon = require("../models/Coupon");
const Order = require("../models/Order");

// Check a coupon code against a subtotal.
// userId is optional; first-order coupons are checked against
// the logged-in user's past orders (guests are allowed once).
async function checkCoupon(code, subtotal, userId) {
  if (!code) return { valid: false, discount: 0, message: "No coupon code" };

  const coupon = await Coupon.findOne({ code: String(code).toUpperCase().trim() });
  if (!coupon || !coupon.isActive) {
    return { valid: false, discount: 0, message: "Invalid coupon code" };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discount: 0,
      message: `Minimum order ৳${coupon.minOrder} for this coupon`,
    };
  }
  if (coupon.firstOrderOnly && userId) {
    const pastOrders = await Order.countDocuments({ user: userId });
    if (pastOrders > 0) {
      return { valid: false, discount: 0, message: "This coupon is for first orders only" };
    }
  }

  let discount =
    coupon.type === "percent"
      ? Math.round((subtotal * coupon.value) / 100)
      : coupon.value;
  discount = Math.min(discount, subtotal);

  return { valid: true, discount, message: "Coupon applied", coupon };
}

module.exports = { checkCoupon };
