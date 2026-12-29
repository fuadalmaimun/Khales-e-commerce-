const mongoose = require("mongoose");
const Category = require("./models/Category");
const Product = require("./models/Product");
const Banner = require("./models/Banner");
const Coupon = require("./models/Coupon");
const Settings = require("./models/Settings");
const User = require("./models/User");
const data = require("./seedData");
const { ensureAuthUser, ensureLegacyUser, getCredentialHash } = require("./authSync");

// Insert starting data, but only when the database is empty.
// With force=true it clears shop data first (users/orders stay).
//
// Cold-start speed: everything here is parallel or bulk, and the
// one-time product backfill is marker-guarded. A warm database costs
// two parallel count/find queries and nothing else. (This used to run
// ~2 sequential updateOne calls per product on EVERY cold start,
// which made the first login take tens of seconds.)
async function seedDatabase(force = false) {
  if (force) {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      Banner.deleteMany({}),
      Coupon.deleteMany({}),
      Settings.deleteMany({}),
      mongoose.connection.db.collection("app_meta").deleteOne({ _id: "productBackfillV1" }),
    ]);
  }

  const meta = mongoose.connection.db.collection("app_meta");
  const [categoryCount, settings, backfillMarker] = await Promise.all([
    Category.countDocuments(),
    Settings.findOne(),
    meta.findOne({ _id: "productBackfillV1" }),
  ]);

  const jobs = [];

  if (categoryCount === 0) {
    jobs.push(
      Promise.all([
        Category.insertMany(data.categories),
        Product.insertMany(data.products),
        Banner.insertMany(data.banners),
        Coupon.insertMany(data.coupons),
      ]).then(() => console.log("Seeded categories, products, banners and coupons."))
    );
  } else if (!backfillMarker) {
    // Backfill for databases seeded before oldPrice/bestSelling existed.
    // Only fills missing values by slug — admin edits are never
    // overwritten. One bulkWrite for all products, once, then marked.
    const ops = [];
    for (const seed of data.products) {
      ops.push({
        updateOne: {
          filter: { slug: seed.slug, bestSelling: { $exists: false } },
          update: { $set: { bestSelling: Boolean(seed.bestSelling) } },
        },
      });
      if (seed.oldPrice > seed.price) {
        ops.push({
          updateOne: {
            filter: {
              slug: seed.slug,
              $or: [{ oldPrice: { $exists: false } }, { oldPrice: 0 }, { oldPrice: null }],
            },
            update: { $set: { oldPrice: seed.oldPrice } },
          },
        });
      }
    }
    jobs.push(
      Product.bulkWrite(ops, { ordered: false }).then(() =>
        meta.updateOne(
          { _id: "productBackfillV1" },
          { $set: { doneAt: new Date() } },
          { upsert: true }
        )
      )
    );
  }

  if (!settings) {
    jobs.push(
      Settings.create(data.settings).then(() => console.log("Seeded shop settings."))
    );
  }

  await Promise.all(jobs);
}

// Create the admin from env — in EVERY mode, production included.
// (This used to run only in dev/memory mode, so the production admin
// account never existed and admin login always failed.)
//
// Fast path when the admin already exists: two parallel indexed
// lookups, no writes. The password is only set at creation time, so a
// password changed later in the admin panel is never reset by a
// restart. Both copies are kept: legacy `users` + Better Auth
// `user`/`account`, role "admin" in each.
async function createAdminFromEnv() {
  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    if (process.env.NODE_ENV === "production") {
      console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin account will be created.");
    }
    return;
  }

  const authUserCol = mongoose.connection.db.collection("user");
  const [legacy, authUser] = await Promise.all([
    User.findOne({ email }).select("+password"),
    authUserCol.findOne({ email }),
  ]);

  if (legacy && authUser && legacy.role === "admin" && authUser.role === "admin") {
    return; // already set up — the common cold-start path
  }

  if (!legacy && !authUser) {
    const admin = new User({
      name: process.env.ADMIN_NAME || "Admin",
      email,
      phone: process.env.ADMIN_PHONE || "01XXXXXXXXX",
      password, // hashed by the pre-save hook
      role: "admin",
    });
    await admin.save();
    await ensureAuthUser(admin.toObject());
    console.log("Admin created from env:", email);
    return;
  }

  if (legacy && !authUser) {
    if (legacy.role !== "admin") {
      legacy.role = "admin";
      await legacy.save();
      console.log("Existing user promoted to admin:", email);
    }
    await ensureAuthUser(legacy.toObject());
    return;
  }

  if (!legacy && authUser) {
    const hash = await getCredentialHash(authUser._id);
    await ensureLegacyUser(
      { ...authUser, id: authUser._id.toString(), role: "admin" },
      hash || undefined
    );
    if (authUser.role !== "admin") {
      await authUserCol.updateOne(
        { _id: authUser._id },
        { $set: { role: "admin", updatedAt: new Date() } }
      );
    }
    return;
  }

  // Both exist but a role is wrong.
  if (legacy.role !== "admin") {
    legacy.role = "admin";
    await legacy.save();
  }
  if (authUser.role !== "admin") {
    await authUserCol.updateOne(
      { _id: authUser._id },
      { $set: { role: "admin", updatedAt: new Date() } }
    );
  }
  console.log("Admin role repaired:", email);
}

module.exports = { seedDatabase, createAdminFromEnv };
