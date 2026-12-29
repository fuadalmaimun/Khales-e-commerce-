const Category = require("./models/Category");
const Product = require("./models/Product");
const Banner = require("./models/Banner");
const Coupon = require("./models/Coupon");
const Settings = require("./models/Settings");
const User = require("./models/User");
const data = require("./seedData");

// Insert starting data, but only when the database is empty.
// With force=true it clears shop data first (users/orders stay).
async function seedDatabase(force = false) {
  if (force) {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      Banner.deleteMany({}),
      Coupon.deleteMany({}),
      Settings.deleteMany({}),
    ]);
  }

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    await Category.insertMany(data.categories);
    await Product.insertMany(data.products);
    await Banner.insertMany(data.banners);
    await Coupon.insertMany(data.coupons);
    console.log("Seeded categories, products, banners and coupons.");
  } else {
    // Backfill for databases seeded before oldPrice/bestSelling existed.
    // Only fills missing values by slug — admin edits are never overwritten.
    for (const seed of data.products) {
      await Product.updateOne(
        { slug: seed.slug, bestSelling: { $exists: false } },
        { $set: { bestSelling: Boolean(seed.bestSelling) } }
      );
      if (seed.oldPrice > seed.price) {
        await Product.updateOne(
          {
            slug: seed.slug,
            $or: [{ oldPrice: { $exists: false } }, { oldPrice: 0 }, { oldPrice: null }],
          },
          { $set: { oldPrice: seed.oldPrice } }
        );
      }
    }
  }

  const settings = await Settings.findOne();
  if (!settings) {
    await Settings.create(data.settings);
    console.log("Seeded shop settings.");
  }
}

// In memory/dev mode, create the admin from .env if provided.
// This lets you test the admin panel instantly without a script.
async function createAdminFromEnv() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;

  let admin = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!admin) {
    admin = new User({
      name: process.env.ADMIN_NAME || "Admin",
      email,
      phone: process.env.ADMIN_PHONE || "01XXXXXXXXX",
      password,
      role: "admin",
    });
    await admin.save();
    console.log("Admin created from env:", email);
  } else if (admin.role !== "admin") {
    admin.role = "admin";
    await admin.save();
    console.log("Existing user promoted to admin:", email);
  }
}

module.exports = { seedDatabase, createAdminFromEnv };
