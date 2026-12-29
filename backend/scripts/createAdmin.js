// Create (or promote + reset password of) an admin user, in both the
// legacy `users` collection and Better Auth.
// Usage: set MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD in .env, then:
//   npm run create-admin
// Note: the server also creates this admin automatically on start
// (production included) if it does not exist yet. This script is for
// forcing a password reset.
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../src/models/User");
const { ensureAuthUser, updateAuthAccount } = require("../src/authSync");

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error(
      "MONGODB_URI is not set. The in-memory database disappears when the " +
        "server stops, so for local testing set ADMIN_EMAIL and " +
        "ADMIN_PASSWORD in .env and just start the server — it creates " +
        "the admin automatically on start."
    );
    process.exit(1);
  }
  if (!process.env.ADMIN_EMAIL || !(process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS)) {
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
      password: (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS),
      role: "admin",
    });
    await admin.save();
    console.log("Admin created:", email);
  } else {
    admin.role = "admin";
    admin.password = (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASS);
    await admin.save();
    console.log("Admin updated (role + password):", email);
  }

  // Mirror into Better Auth (creates user + credential account if
  // missing), then force the new password hash in either case.
  await ensureAuthUser(admin.toObject());
  await updateAuthAccount(admin._id, { email, passwordHash: admin.password });
  await mongoose.connection.db
    .collection("user")
    .updateOne({ _id: admin._id }, { $set: { role: "admin", updatedAt: new Date() } });
  console.log("Better Auth admin synced:", email);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
