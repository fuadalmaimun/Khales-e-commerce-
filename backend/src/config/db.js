const mongoose = require("mongoose");
const { seedDatabase, createAdminFromEnv } = require("../seed");
const { migrateLegacyUsers, ensureAuthIndexes } = require("../authSync");

let memoryServer = null;

// Connect to MongoDB.
// - If MONGODB_URI is set, use that database.
// - If not, start an in-memory MongoDB and auto-seed demo data,
//   so the shop can be tested instantly with no install.
//
// Startup work is parallel/bulk and marker-guarded, so a cold start
// against a warm database is just a few indexed lookups. The admin
// from env is created in production too (it previously was not,
// which is why production admin login always failed).
async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (uri) {
    await mongoose.connect(uri, {
      dbName: "khales",
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });
    console.log("MongoDB connected (MONGODB_URI).");
  } else {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri("khales"));
    console.log("MongoDB connected (in-memory, data resets on restart).");
  }

  // Seed (only if empty), mirror legacy users into Better Auth
  // (one-time, marker-guarded) and make sure auth indexes exist —
  // all independent, so run them together.
  await Promise.all([
    seedDatabase(false),
    migrateLegacyUsers().catch((err) =>
      console.error("Better Auth legacy migration failed:", err.message)
    ),
    ensureAuthIndexes().catch((err) =>
      console.error("Better Auth index setup failed:", err.message)
    ),
  ]);

  // Admin from env, every mode. Non-fatal: the shop stays up and the
  // next cold start retries, but log loudly — admin login needs this.
  await createAdminFromEnv().catch((err) =>
    console.error("Admin creation from env failed:", err.message)
  );
}

module.exports = { connectDB };
