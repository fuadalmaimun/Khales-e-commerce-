// Local integration test for Better Auth. In-memory Mongo only —
// never touches a real database. Run: npm run test:auth
//
// Simulates production (NODE_ENV=production, MONGODB_URI set) with a
// pre-existing legacy user + order, then checks sign-up, sign-in,
// sessions, admin creation from env, legacy migration, forgot/reset
// password, admin account change and sign-out.
process.env.NODE_ENV = "production";
process.env.ADMIN_EMAIL = "khales12@gmail.com";
process.env.ADMIN_PASSWORD = "test-admin-password";
process.env.ADMIN_NAME = "Admin";
process.env.BETTER_AUTH_SECRET = "test-only-secret-do-not-use-in-production";
delete process.env.RESEND_API_KEY; // forgot-password must degrade gracefully
delete process.env.CLIENT_URL;

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

let passed = 0;
let failed = 0;
function check(name, cond, extra) {
  if (cond) {
    passed++;
    console.log("  PASS", name);
  } else {
    failed++;
    console.log("  FAIL", name, extra !== undefined ? JSON.stringify(extra) : "");
  }
}

async function main() {
  const { MongoMemoryServer } = require("mongodb-memory-server");
  const memory = await MongoMemoryServer.create();
  process.env.MONGODB_URI = memory.getUri();

  // Pre-existing legacy data, as in the production database today:
  // a customer in `users` (bcrypt hash) and an order referencing them.
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "khales" });
  const legacyId = new mongoose.Types.ObjectId();
  const legacyHash = await bcrypt.hash("OldPass123", 10);
  await mongoose.connection.db.collection("users").insertOne({
    _id: legacyId,
    name: "Old Customer",
    email: "old@test.local",
    phone: "01711111111",
    password: legacyHash,
    role: "customer",
    address: { district: "", thana: "", address: "" },
    createdAt: new Date(),
    updatedAt: new Date(),
    __v: 0,
  });
  await mongoose.connection.db.collection("orders").insertOne({
    _id: new mongoose.Types.ObjectId(),
    orderId: "KH-TEST01",
    user: legacyId,
    items: [],
    customer: { name: "Old Customer", phone: "01711111111", district: "Dhaka", thana: "Mirpur", address: "x" },
    subtotal: 100, deliveryCharge: 60, discount: 0, total: 160,
    paymentMethod: "cod", paymentStatus: "pending", status: "pending",
    createdAt: new Date(), updatedAt: new Date(),
  });
  await mongoose.disconnect();

  // Boot exactly like production: connectDB seeds, migrates, creates admin.
  const { connectDB } = require("../src/config/db");
  const t0 = Date.now();
  await connectDB();
  console.log(`connectDB (seed+migrate+admin): ${Date.now() - t0}ms`);

  const db = mongoose.connection.db;
  console.log("\nMigration + admin creation");
  const migrated = await db.collection("user").findOne({ email: "old@test.local" });
  check("legacy user mirrored into Better Auth user", Boolean(migrated));
  check("same _id as legacy", migrated && migrated._id.equals(legacyId));
  check("role/phone carried over", migrated && migrated.role === "customer" && migrated.phone === "01711111111");
  const cred = await db.collection("account").findOne({ userId: legacyId, providerId: "credential" });
  check("credential account with original bcrypt hash", cred && cred.password === legacyHash);
  const order = await db.collection("orders").findOne({ orderId: "KH-TEST01" });
  check("order still references legacy user id", order.user.equals(legacyId));

  const adminLegacy = await db.collection("users").findOne({ email: "khales12@gmail.com" });
  const adminAuth = await db.collection("user").findOne({ email: "khales12@gmail.com" });
  check("admin created in production mode (legacy)", adminLegacy && adminLegacy.role === "admin");
  check("admin created in production mode (Better Auth)", adminAuth && adminAuth.role === "admin");
  check("admin same _id in both", adminLegacy && adminAuth && adminLegacy._id.equals(adminAuth._id));

  // Warm restart cost of the startup work.
  const { seedDatabase, createAdminFromEnv } = require("../src/seed");
  const { migrateLegacyUsers } = require("../src/authSync");
  const t1 = Date.now();
  await Promise.all([seedDatabase(false), migrateLegacyUsers()]);
  await createAdminFromEnv();
  const warmMs = Date.now() - t1;
  console.log(`warm startup work: ${warmMs}ms`);
  check("warm startup work is fast (<3000ms local)", warmMs < 3000, warmMs);

  const app = require("../src/app");
  const server = app.listen(0);
  const port = server.address().port;
  process.env.BETTER_AUTH_URL = `http://127.0.0.1:${port}`;
  const base = `http://127.0.0.1:${port}`;
  const ORIGIN = "https://khales-product.vercel.app";

  async function req(method, path, { body, token } = {}) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Origin: ORIGIN,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* empty */ }
    return { status: res.status, json, headers: res.headers };
  }

  console.log("\nSign-up / sign-in / session");
  const signup = await req("POST", "/api/auth/sign-up/email", {
    body: { name: "New Customer", email: "new@test.local", password: "NewPass123", phone: "01822222222", role: "admin" },
  });
  check("sign-up 200", signup.status === 200, signup);
  check("role cannot be set on sign-up (stays customer)", signup.json?.user?.role === "customer", signup.json);
  check("phone saved on sign-up", signup.json?.user?.phone === "01822222222", signup.json);
  const signupToken = signup.headers.get("set-auth-token");
  check("set-auth-token header on sign-up", Boolean(signupToken));
  check(
    "CORS exposes set-auth-token",
    (signup.headers.get("access-control-expose-headers") || "").includes("set-auth-token"),
    signup.headers.get("access-control-expose-headers")
  );
  const newLegacy = await db.collection("users").findOne({ email: "new@test.local" });
  const newCred = newLegacy && (await db.collection("account").findOne({ userId: newLegacy._id, providerId: "credential" }));
  check("legacy mirror created for sign-up", Boolean(newLegacy) && newLegacy.phone === "01822222222");
  check("legacy hash == credential hash", newLegacy && newCred && newLegacy.password === newCred.password);

  const short = await req("POST", "/api/auth/sign-up/email", {
    body: { name: "Short", email: "short@test.local", password: "1234567", phone: "01822222222" },
  });
  check("7-char password rejected (min 8)", short.status >= 400, short.status);
  const dup = await req("POST", "/api/auth/sign-up/email", {
    body: { name: "Dup", email: "new@test.local", password: "NewPass123", phone: "01822222222" },
  });
  check("duplicate sign-up rejected", dup.status >= 400, dup.status);

  const wrong = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "new@test.local", password: "WrongPass123" },
  });
  check("wrong password 401", wrong.status === 401, wrong.status);

  const signin = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "new@test.local", password: "NewPass123" },
  });
  check("sign-in 200", signin.status === 200, signin);
  const customerToken = signin.headers.get("set-auth-token");
  check("set-auth-token header on sign-in", Boolean(customerToken));

  const session = await req("GET", "/api/auth/get-session", { token: customerToken });
  check("get-session with bearer", session.status === 200 && session.json?.user?.email === "new@test.local", session.json);
  check("session user has role+phone", session.json?.user?.role === "customer" && session.json?.user?.phone === "01822222222");

  console.log("\nAuthorization");
  const custAdmin = await req("GET", "/api/admin/stats", { token: customerToken });
  check("customer on admin route = 403", custAdmin.status === 403, custAdmin.status);
  const me = await req("GET", "/api/auth/me", { token: customerToken });
  check("legacy /me with Better Auth token", me.status === 200 && me.json?.user?.email === "new@test.local", me.json);
  check("/me returns address object", typeof me.json?.user?.address === "object", me.json);
  const profile = await req("PUT", "/api/auth/profile", {
    token: customerToken,
    body: { name: "New Customer", phone: "01822222222", address: { district: "Dhaka", thana: "Uttara", address: "Road 1" } },
  });
  check("PUT /profile with Better Auth token returns {user:{address}}",
    profile.status === 200 && profile.json?.user?.address?.district === "Dhaka", profile.json);
  const myOrders = await req("GET", "/api/orders/my", { token: customerToken });
  check("orders/my with Better Auth token", myOrders.status === 200, myOrders.status);
  const noAuth = await req("GET", "/api/admin/stats");
  check("no token on admin route = 401", noAuth.status === 401, noAuth.status);

  const legacyLogin = await req("POST", "/api/auth/login", {
    body: { email: "new@test.local", password: "NewPass123" },
  });
  check("legacy login still works", legacyLogin.status === 200 && Boolean(legacyLogin.json?.token), legacyLogin.status);
  const meJwt = await req("GET", "/api/auth/me", { token: legacyLogin.json.token });
  check("legacy JWT still accepted", meJwt.status === 200, meJwt.status);

  console.log("\nLegacy user + admin sign-in");
  const oldSignin = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "old@test.local", password: "OldPass123" },
  });
  check("migrated legacy user signs in with old password", oldSignin.status === 200, oldSignin.status);
  const oldOrders = await req("GET", "/api/orders/my", { token: oldSignin.headers.get("set-auth-token") });
  check("migrated user sees their old order", oldOrders.json?.orders?.length === 1, oldOrders.json);

  const adminSignin = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "khales12@gmail.com", password: "AdminTest123" },
  });
  check("admin sign-in 200", adminSignin.status === 200, adminSignin.status);
  const adminToken = adminSignin.headers.get("set-auth-token");
  const adminSession = await req("GET", "/api/auth/get-session", { token: adminToken });
  check("admin session role=admin", adminSession.json?.user?.role === "admin", adminSession.json);
  const stats = await req("GET", "/api/admin/stats", { token: adminToken });
  check("admin on admin route = 200", stats.status === 200, stats.status);

  console.log("\nForgot / reset password (no RESEND_API_KEY)");
  const forgot = await req("POST", "/api/auth/request-password-reset", {
    body: { email: "new@test.local", redirectTo: "https://khales-product.vercel.app/reset-password" },
  });
  check("request-password-reset 200 without email key", forgot.status === 200, forgot);
  const verification = await db.collection("verification").findOne({ identifier: /^reset-password:/ });
  check("reset token stored", Boolean(verification));
  const resetToken = verification.identifier.replace("reset-password:", "");
  const reset = await req("POST", "/api/auth/reset-password", {
    body: { newPassword: "ResetPass123", token: resetToken },
  });
  check("reset-password 200", reset.status === 200, reset);
  const oldPw = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "new@test.local", password: "NewPass123" },
  });
  check("old password rejected after reset", oldPw.status === 401, oldPw.status);
  const newPw = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "new@test.local", password: "ResetPass123" },
  });
  check("new password works after reset", newPw.status === 200, newPw.status);
  const legacyAfterReset = await req("POST", "/api/auth/login", {
    body: { email: "new@test.local", password: "ResetPass123" },
  });
  check("legacy hash synced after reset", legacyAfterReset.status === 200, legacyAfterReset.status);

  console.log("\nAdmin account change");
  const change = await req("PUT", "/api/admin/account", {
    token: adminToken,
    body: { currentPassword: "AdminTest123", newEmail: "admin2@test.local", newPassword: "AdminNew123" },
  });
  check("PUT /api/admin/account 200", change.status === 200, change);
  const adminNewSignin = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "admin2@test.local", password: "AdminNew123" },
  });
  check("admin signs in with new email+password", adminNewSignin.status === 200, adminNewSignin.status);
  const adminNewSession = await req("GET", "/api/auth/get-session", {
    token: adminNewSignin.headers.get("set-auth-token"),
  });
  check("still admin after change", adminNewSession.json?.user?.role === "admin", adminNewSession.json);
  const adminOldSignin = await req("POST", "/api/auth/sign-in/email", {
    body: { email: "khales12@gmail.com", password: "AdminTest123" },
  });
  check("old admin email/password rejected", adminOldSignin.status === 401, adminOldSignin.status);

  console.log("\nSign-out");
  const custToken2 = newPw.headers.get("set-auth-token");
  const signout = await req("POST", "/api/auth/sign-out", { token: custToken2, body: {} });
  check("sign-out 200", signout.status === 200, signout.status);
  const afterOut = await req("GET", "/api/auth/get-session", { token: custToken2 });
  check("session gone after sign-out", !afterOut.json?.user, afterOut.json);

  server.close();
  await mongoose.disconnect();
  await memory.stop();
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
