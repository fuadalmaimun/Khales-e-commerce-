const mongoose = require("mongoose");

const pushSubscriptionSchema = new mongoose.Schema(
  {
    endpoint: { type: String, required: true, unique: true },
    keys: {
      p256dh: { type: String, default: "" },
      auth: { type: String, default: "" },
    },
    fcmToken: { type: String, default: "", index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    phone: { type: String, default: "", index: true },
    role: { type: String, enum: ["customer", "admin", "guest"], default: "guest" },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    cart: {
      items: [{ product: { type: mongoose.Schema.Types.ObjectId, ref: "Product" }, qty: Number }],
      updatedAt: Date,
      remindedAt: Date,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PushSubscription", pushSubscriptionSchema);
