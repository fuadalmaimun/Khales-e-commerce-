// Seed the database with starting data.
//   npm run seed            -> seed only if empty
//   npm run seed -- --force -> clear shop data and re-seed
//                              (users and orders are kept)
require("dotenv").config();
const mongoose = require("mongoose");
const { seedDatabase } = require("../src/seed");

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error(
      "MONGODB_URI is not set. Without it the server uses an in-memory " +
        "database and auto-seeds on start, so no seed script is needed " +
        "for local testing."
    );
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, { dbName: "khales" });
  await seedDatabase(process.argv.includes("--force"));
  console.log("Seed done.");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
