const express = require("express");
const Category = require("../models/Category");
const Banner = require("../models/Banner");
const Settings = require("../models/Settings");
const { optionalAuth } = require("../middleware/auth");
const { checkCoupon } = require("../utils/coupon");
const seedData = require("../seedData");

const router = express.Router();

// GET /api/categories
router.get("/categories", async (req, res, next) => {
  try {
    await Promise.all(Object.entries(seedData.categoryNameAr).map(([slug, nameAr]) =>
      Category.updateOne({ slug, $or: [{ nameAr: { $exists: false } }, { nameAr: "" }] }, { $set: { nameAr } })
    )).catch(() => {});
    const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1 });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

// GET /api/banners
router.get("/banners", async (req, res, next) => {
  try {
    // Migrate old single-placement banners to placements[] in DB.
    const old = await Banner.find({ $or: [{ placements: { $exists: false } }, { placements: [] }, { placements: ["hero"], placement: { $ne: "hero" } }] });
    await Promise.all(old.map((b) => {
      const list = [b.placement || "hero"];
      if (b.showInPopup && !list.includes("popup")) list.push("popup");
      return Banner.updateOne({ _id: b._id }, { $set: { placements: list } });
    })).catch(() => {});
    const banners = await Banner.find({ isActive: true }).sort({ sortOrder: 1 });
    res.json({ banners });
  } catch (err) {
    next(err);
  }
});

// GET /api/settings
router.get("/settings", async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) settings = await Settings.create(seedData.settings);
    // One-time cleanup: old tagline mentioned own machines — remove phrase.
    if (settings.tagline && settings.tagline.includes("নিজস্ব মেশিনে তৈরি ")) {
      settings.tagline = settings.tagline.replace("নিজস্ব মেশিনে তৈরি ", "");
      await settings.save();
    }
    if (!settings.langDefaultEnMigrated) {
      settings.defaultLanguage = "en"; // English default for new visitors
      settings.langDefaultEnMigrated = true;
      await settings.save();
    }
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

// POST /api/coupons/validate  { code, subtotal }
router.post("/coupons/validate", optionalAuth, async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    const result = await checkCoupon(
      code,
      Number(subtotal) || 0,
      req.user ? req.user._id : null
    );
    res.json({
      valid: result.valid,
      discount: result.discount,
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
