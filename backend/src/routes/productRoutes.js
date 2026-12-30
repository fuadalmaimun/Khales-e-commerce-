const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const { protect } = require("../middleware/auth");
const seedData = require("../seedData");
const { searchProducts } = require("../utils/search");
const { notify } = require("../push");

const router = express.Router();

// GET /api/products?category=&search=&sort=&page=&limit=
router.get("/", async (req, res, next) => {
  try {
    const { category, search, sort, bestSelling } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 24, 1), 100);

    const filter = {};
    if (category) filter.category = category;
    if (bestSelling === "true") filter.bestSelling = true;

    let sortBy = { bestSelling: -1, isFeatured: -1, createdAt: -1 };
    if (sort === "price-asc") sortBy = { price: 1 };
    if (sort === "price-desc") sortBy = { price: -1 };
    if (sort === "new") sortBy = { createdAt: -1 };

    // One-time cleanup of old own-machine wording in descriptions.
    await Product.updateMany(
      { description: /নিজস্ব মেশিনে তৈরি / },
      [{ $set: { description: { $replaceAll: { input: "$description", find: "নিজস্ব মেশিনে তৈরি ", replacement: "" } } } }]
    ).catch(() => {});
    // Fill Arabic/English names+descriptions for seeded products (real DB update).
    await Promise.all(Object.entries(seedData.productNameAr).map(([slug, nameAr]) =>
      Product.updateOne({ slug, $or: [{ nameAr: { $exists: false } }, { nameAr: "" }] },
        { $set: { nameAr, descriptionEn: seedData.descriptionEn, descriptionAr: seedData.descriptionAr } })
    )).catch(() => {});
    let all = await Product.find(filter).sort(sortBy).limit(500);
    // Robust search (Bangla/Banglish/English/Arabic, synonyms, fuzzy) in memory:
    // catalog is small, and Mongo regex cannot do transliteration matching.
    if (search && String(search).trim()) {
      all = searchProducts(all.map((d) => d.toObject()), String(search));
      if (sort === "price-asc") all.sort((a, b) => a.price - b.price);
      if (sort === "price-desc") all.sort((a, b) => b.price - a.price);
    }
    const total = all.length;
    const products = all.slice((page - 1) * limit, page * limit);

    res.json({ products, total });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug
router.get("/:slug", async (req, res, next) => {
  try {
    let product = await Product.findOne({ slug: req.params.slug });
    if (!product && mongoose.isValidObjectId(req.params.slug)) {
      product = await Product.findById(req.params.slug);
    }
    if (!product) return res.status(404).json({ message: "Product not found" });

    const related = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
    }).limit(4);

    res.json({ product, related });
  } catch (err) {
    next(err);
  }
});

// POST /api/products/:id/reviews  (login required, id or slug works)
router.post("/:id/reviews", protect, async (req, res, next) => {
  try {
    const rating = Number(req.body.rating);
    const comment = req.body.comment || "";
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    let product = null;
    if (mongoose.isValidObjectId(req.params.id)) {
      product = await Product.findById(req.params.id);
    }
    if (!product) product = await Product.findOne({ slug: req.params.id });
    if (!product) return res.status(404).json({ message: "Product not found" });

    // One review per user: update it if they review again.
    const existing = product.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );
    if (existing) {
      existing.rating = rating;
      existing.comment = comment;
      existing.name = req.user.name;
    } else {
      product.reviews.push({
        user: req.user._id,
        name: req.user.name,
        rating,
        comment,
      });
    }

    product.numReviews = product.reviews.length;
    product.rating =
      product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.numReviews;

    await product.save();
    notify("admin_new_review",
      { title: "খালেস Admin — নতুন রিভিউ ⭐", body: `${product.nameEn || product.name}: ${rating}★ — ${String(comment).slice(0, 100)}`, url: "/admin/reviews" },
      { kind: "admins" }).catch(() => {});
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
