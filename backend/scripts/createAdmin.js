// Create (or promote) an admin user.
// Usage: set MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD in .env, then:
//   npm run create-admin
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../src/models/User");

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error(
      "MONGODB_URI is not set. The in-memory database disappears when the " +
        "server stops, so for local testing set ADMIN_EMAIL and " +
        "ADMIN_PASSWORD in .env and just start the server — it creates " +
        "the admin automatically in memory/dev mode."
    );
    process.exit(1);
  }
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI, { dbName: "khales" });

  const email = process.env.ADMIN_EMAIL.toLowerCase();
  let admin = await User.findOne({ email }).select("+password");
  if (!admin) {
    admin = new User({
      name: process.env.ADMIN_NAME || "Admin",
      email,
      phone: process.env.ADMIN_PHONE || "01XXXXXXXXX",
      password: process.env.ADMIN_PASSWORD,
      role: "admin",
    });
    await admin.save();
    console.log("Admin created:", email);
  } else {
    admin.role = "admin";
    admin.password = process.env.ADMIN_PASSWORD;
    await admin.save();
    console.log("Admin updated (role + password):", email);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
