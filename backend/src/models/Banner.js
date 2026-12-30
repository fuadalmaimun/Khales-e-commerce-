const mongoose = require("mongoose");

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, default: "", trim: true },
    image: { type: String, required: true },
    imageTablet: { type: String, default: "" }, // optional, fallback image
    imageMobile: { type: String, default: "" }, // optional, fallback image
    link: { type: String, default: "" },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    showInPopup: { type: Boolean, default: true },
    // Where this ad shows — MULTIPLE places at once (admin checkboxes).
    placements: { type: [{ type: String, enum: ["hero", "hero-right", "popup", "wide"] }], default: ["hero"] },
    // Legacy single placement, kept in sync (= placements[0]) for old code/DB.
    placement: { type: String, enum: ["hero", "hero-right", "popup", "wide"], default: "hero" },
    text: { type: String, default: "", trim: true },
    // Admin banner size (Fuad 30 Dec): preset + aspect + width %.
    // Empty size = Auto (hero/hero-right Large, wide Medium, popup Medium).
    size: { type: String, enum: ["", "small", "medium", "large"], default: "" },
    aspect: { type: String, enum: ["", "21:9", "2:1", "16:9", "16:10", "3:2", "4:3", "1:1"], default: "" },
    widthPercent: { type: Number, default: 0, min: 0, max: 100 }, // 0 = auto by size
  },
  { timestamps: true }
);

// Migrate old single-placement docs on save; keep legacy fields in sync.
bannerSchema.pre("save", function (next) {
  if (!this.placements?.length) this.placements = [this.placement || "hero"];
  if (this.showInPopup && !this.placements.includes("popup")) this.placements.push("popup");
  this.placement = this.placements[0];
  this.showInPopup = this.placements.includes("popup");
  next();
});

module.exports = mongoose.model("Banner", bannerSchema);
