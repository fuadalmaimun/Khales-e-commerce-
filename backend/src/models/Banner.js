const mongoose = require("mongoose");

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, default: "", trim: true },
    image: { type: String, required: true },
    link: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    showInPopup: { type: Boolean, default: true },
    // Where this ad shows: hero slider / promo popup / wide offer banner.
    placement: { type: String, enum: ["hero", "hero-right", "popup", "wide"], default: "hero" },
    text: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Banner", bannerSchema);
