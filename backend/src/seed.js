const mongoose = require("mongoose");
const Category = require("./models/Category");
const Product = require("./models/Product");
const Banner = require("./models/Banner");
const Coupon = require("./models/Coupon");
const Settings = require("./models/Settings");
const User = require("./models/User");
const data = require("./seedData");
const bcrypt = require("bcryptjs");
const { ensureAuthUser, ensureLegacyUser, getCredentialHash, updateAuthAccount } = require("./authSync");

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
  } else if (!settings.firebaseConfig?.apiKey && data.settings.firebaseConfig?.apiKey) {
    // One-time: save Firebase PUBLIC web config into admin settings/DB
    // (admin can edit later in Push Notifications; never overwrite admin edits).
    jobs.push(
      Settings.updateOne({ _id: settings._id }, { $set: { firebaseConfig: data.settings.firebaseConfig } })
        .then(() => console.log("Saved Firebase public config to settings."))
    );
  }

  await Promise.all(jobs);
}

// Create/repair the admin from env — in EVERY mode, production
// included. Env is the source of truth for the admin password UNTIL
// it is changed in the dashboard:
// - If the stored hash does not verify against ADMIN_PASSWORD and
//   the env password itself has changed since our last sync (or we
//   never synced), both stores (legacy users + Better Auth account)
//   are updated to the env password. This fixes an admin created
//   earlier with a different/empty password (login 401 forever).
// - If the env password is unchanged since last sync but the stored
//   hash differs, the dashboard changed it — dashboard wins, env
//   does not overwrite on restart.
// Marker in app_meta stores only a bcrypt hash of the last synced
// env password, never the password itself.
async function syncAdminPassword(legacyId, email, password) {
  const meta = mongoose.connection.db.collection("app_meta");
  const marker = await meta.findOne({ _id: "adminEnvPasswordSync" });
  const currentHash = await getCredentialHash(legacyId);
  const currentOk = currentHash ? await bcrypt.compare(password, currentHash).catch(() => false) : false;
  if (currentOk) {
    if (!marker || !(await bcrypt.compare(password, marker.envHash || "").catch(() => false))) {
      await meta.updateOne({ _id: "adminEnvPasswordSync" },
        { $set: { envHash: currentHash, email, syncedAt: new Date() } }, { upsert: true });
    }
    return false;
  }
  const envUnchanged = marker && marker.envHash
    ? await bcrypt.compare(password, marker.envHash).catch(() => false) : false;
  if (envUnchanged && currentHash) {
    console.log("Admin password was changed in dashboard — keeping it (env unchanged).");
    return false;
  }
  const hash = await bcrypt.hash(password, 10);
  await mongoose.connection.db.collection("users").updateOne(
    { _id: legacyId }, { $set: { password: hash, role: "admin", updatedAt: new Date() } });
  await updateAuthAccount(legacyId, { email, passwordHash: hash });
  // Revoke old sessions so a stale login cannot survive the reset.
  await mongoose.connection.db.collection("session").deleteMany({ userId: legacyId }).catch(() => {});
  await meta.updateOne({ _id: "adminEnvPasswordSync" },
    { $set: { envHash: hash, email, syncedAt: new Date() } }, { upsert: true });
  console.log("Admin password synced from env:", email);
  return true;
}

async function createAdminFromEnv() {
  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  const password = (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS);
  if (!email || !password) {
    if (process.env.NODE_ENV === "production") {
      console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin account will be created.");
    }
    return;
  }

  const authUserCol = mongoose.connection.db.collection("user");
  let [legacy, authUser] = await Promise.all([
    User.findOne({ email }).select("+password"),
    authUserCol.findOne({ email }),
  ]);

  if (!legacy && !authUser) {
    const admin = new User({
      name: process.env.ADMIN_NAME || "Admin",
      email,
      phone: process.env.ADMIN_PHONE || "01XXXXXXXXX",
      password,
      role: "admin",
    });
    await admin.save();
    await ensureAuthUser(admin.toObject());
    await syncAdminPassword(admin._id, email, password);
    console.log("Admin created from env:", email);
    return;
  }

  if (legacy && !authUser) {
    if (legacy.role !== "admin") { legacy.role = "admin"; await legacy.save(); }
    await ensureAuthUser(legacy.toObject());
    await syncAdminPassword(legacy._id, email, password);
    return;
  }

  if (!legacy && authUser) {
    const hash = await getCredentialHash(authUser._id);
    const created = await ensureLegacyUser(
      { ...authUser, id: authUser._id.toString(), role: "admin" }, hash || undefined);
    if (authUser.role !== "admin") {
      await authUserCol.updateOne({ _id: authUser._id },
        { $set: { role: "admin", updatedAt: new Date() } });
    }
    await syncAdminPassword(created._id, email, password);
    return;
  }

  if (legacy.role !== "admin") { legacy.role = "admin"; await legacy.save(); }
  if (authUser.role !== "admin") {
    await authUserCol.updateOne({ _id: authUser._id },
      { $set: { role: "admin", updatedAt: new Date() } });
  }
  // The key repair: even when both copies exist as admin, verify the
  // password hash against env and sync if it does not match.
  await syncAdminPassword(legacy._id, email, password);
}

module.exports = { seedDatabase, createAdminFromEnv };
