const mongoose = require("mongoose");
const { seedDatabase, createAdminFromEnv } = require("../seed");

let memoryServer = null;

// Connect to MongoDB.
// - If MONGODB_URI is set, use that database.
// - If not, start an in-memory MongoDB and auto-seed demo data,
//   so the shop can be tested instantly with no install.
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const devMode = !uri || process.env.NODE_ENV === "development";

  if (uri) {
    await mongoose.connect(uri, { dbName: "khales" });
    console.log("MongoDB connected (MONGODB_URI).");
  } else {
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri("khales"));
    console.log("MongoDB connected (in-memory, data resets on restart).");
  }

  // Seed only if the database is empty.
  await seedDatabase(false);

  // Dev/memory mode: admin from .env, if provided.
  if (devMode) await createAdminFromEnv();
}

module.exports = { connectDB };
