// Keeps the legacy Mongoose `users` collection and the Better Auth
// `user` / `account` collections in sync.
//
// Why both? Orders and the admin panel reference legacy user ids, and
// the existing API (req.user, publicUser, customers list) reads the
// legacy collection. Better Auth owns login sessions. So every account
// exists in both places with the SAME _id, and the credential account
// holds the same bcrypt hash as the legacy user.
//
// All writes here go through the native driver on purpose: inserting a
// legacy user through Mongoose would re-hash an already-hashed password
// (pre-save hook), and Better Auth docs must keep their exact shape.
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

function db() {
  return mongoose.connection.db;
}
function usersCol() {
  return db().collection("users"); // legacy (Mongoose)
}
function authUserCol() {
  return db().collection("user"); // Better Auth
}
function authAccountCol() {
  return db().collection("account"); // Better Auth
}

function toObjectId(id) {
  if (!id) return null;
  if (id instanceof mongoose.Types.ObjectId) return id;
  try {
    return new mongoose.Types.ObjectId(String(id));
  } catch {
    return null;
  }
}

// The SOURCE copy is authoritative for role/isBlocked: every write
// (admin panel, seed, hooks) syncs both stores, so a demotion or
// unblock must stick instead of being undone by a stale "admin" /
// blocked copy in the other store. Only when the source value is
// missing/invalid (old docs, partial hook payloads) do we keep the
// existing copy's value, so nobody is demoted/blocked by accident.
// Role/isBlocked are never user-settable (input: false in auth.js),
// so this cannot be abused from sign-up.
function sourceRole(source, existing) {
  if (source === "admin" || source === "customer") return source;
  return existing === "admin" ? "admin" : "customer";
}
function sourceBlocked(source, existing) {
  if (typeof source === "boolean") return source;
  return existing === true;
}

// Better Auth user -> legacy user (create if missing, else update).
// passwordHash: the credential account hash, when known.
async function ensureLegacyUser(authUser, passwordHash) {
  if (!authUser || !authUser.email) return null;
  const email = String(authUser.email).toLowerCase();
  const oid = toObjectId(authUser.id || authUser._id);

  let legacy = oid ? await usersCol().findOne({ _id: oid }) : null;
  if (!legacy) legacy = await usersCol().findOne({ email });

  const now = new Date();
  if (!legacy) {
    const doc = {
      _id: oid || new mongoose.Types.ObjectId(),
      name: authUser.name || "Customer",
      email,
      // Legacy schema requires a phone; placeholder only if sign-up
      // somehow came without one (the shop form always asks for it).
      phone: authUser.phone || "01XXXXXXXXX",
      password: passwordHash || (await bcrypt.hash(Math.random().toString(36) + Date.now(), 10)),
      role: authUser.role === "admin" ? "admin" : "customer",
      isBlocked: authUser.isBlocked === true,
      address: { district: "", thana: "", address: "" },
      createdAt: authUser.createdAt ? new Date(authUser.createdAt) : now,
      updatedAt: now,
      __v: 0,
    };
    try {
      await usersCol().insertOne(doc);
      return doc;
    } catch (err) {
      if (err.code !== 11000) throw err;
      return usersCol().findOne({ email }); // lost a race, use the winner
    }
  }

  const set = {
    name: authUser.name || legacy.name,
    email,
    role: sourceRole(authUser.role, legacy.role),
    isBlocked: sourceBlocked(authUser.isBlocked, legacy.isBlocked),
    updatedAt: now,
  };
  if (authUser.phone) set.phone = authUser.phone;
  if (passwordHash) set.password = passwordHash;
  await usersCol().updateOne({ _id: legacy._id }, { $set: set });
  return { ...legacy, ...set };
}

// Legacy user -> Better Auth user + credential account.
// legacy must include the bcrypt password hash.
async function ensureAuthUser(legacy) {
  if (!legacy || !legacy.email) return null;
  const email = String(legacy.email).toLowerCase();
  const oid = toObjectId(legacy._id);
  const now = new Date();

  let authUser = oid ? await authUserCol().findOne({ _id: oid }) : null;
  if (!authUser) authUser = await authUserCol().findOne({ email });

  if (!authUser) {
    authUser = {
      _id: oid || new mongoose.Types.ObjectId(),
      name: legacy.name || "Customer",
      email,
      emailVerified: false,
      image: null,
      role: legacy.role === "admin" ? "admin" : "customer",
      isBlocked: legacy.isBlocked === true,
      phone: legacy.phone || "",
      createdAt: legacy.createdAt ? new Date(legacy.createdAt) : now,
      updatedAt: now,
    };
    try {
      await authUserCol().insertOne(authUser);
    } catch (err) {
      if (err.code !== 11000) throw err;
      authUser = await authUserCol().findOne({ email });
      if (!authUser) throw err;
    }
  } else {
    const set = { updatedAt: now };
    const role = sourceRole(legacy.role, authUser.role);
    if (role !== authUser.role) set.role = role;
    const isBlocked = sourceBlocked(legacy.isBlocked, authUser.isBlocked);
    if (isBlocked !== (authUser.isBlocked === true)) set.isBlocked = isBlocked;
    if (!authUser.phone && legacy.phone) set.phone = legacy.phone;
    if (Object.keys(set).length > 1) {
      await authUserCol().updateOne({ _id: authUser._id }, { $set: set });
      Object.assign(authUser, set);
    }
  }

  // Credential account carrying the existing bcrypt hash, so the old
  // password keeps working through Better Auth sign-in.
  const account = await authAccountCol().findOne({
    userId: authUser._id,
    providerId: "credential",
  });
  if (!account) {
    await authAccountCol().insertOne({
      _id: new mongoose.Types.ObjectId(),
      accountId: authUser._id.toString(),
      providerId: "credential",
      userId: authUser._id,
      password: legacy.password || null,
      createdAt: legacy.createdAt ? new Date(legacy.createdAt) : now,
      updatedAt: now,
    });
  } else if (!account.password && legacy.password) {
    await authAccountCol().updateOne(
      { _id: account._id },
      { $set: { password: legacy.password, updatedAt: now } }
    );
  }
  return authUser;
}

// One-time (marker-guarded) mirror of every legacy user into Better
// Auth. Bulk inserts only — no per-user round trips. After the marker
// exists, a cheap count check decides whether anything new appeared
// (new sign-ups mirror themselves via hooks, so normally it skips).
async function migrateLegacyUsers() {
  const meta = db().collection("app_meta");
  const marker = await meta.findOne({ _id: "betterAuthMigrationV1" });
  if (marker) {
    const [legacyCount, authCount] = await Promise.all([
      usersCol().countDocuments(),
      authUserCol().countDocuments(),
    ]);
    if (legacyCount <= authCount) return { skipped: true };
  }

  const [legacyUsers, authUsers, credentialAccounts] = await Promise.all([
    usersCol().find({}).toArray(),
    authUserCol()
      .find({}, { projection: { _id: 1, email: 1, role: 1, isBlocked: 1 } })
      .toArray(),
    authAccountCol()
      .find({ providerId: "credential" }, { projection: { userId: 1 } })
      .toArray(),
  ]);

  const authById = new Map(authUsers.map((u) => [u._id.toString(), u]));
  const authByEmail = new Map(authUsers.map((u) => [String(u.email).toLowerCase(), u]));
  const accountUserIds = new Set(credentialAccounts.map((a) => a.userId.toString()));

  const now = new Date();
  const userInserts = [];
  const accountInserts = [];
  const roleFixes = [];

  for (const legacy of legacyUsers) {
    const email = String(legacy.email || "").toLowerCase();
    if (!email) continue;
    let authUser = authById.get(legacy._id.toString()) || authByEmail.get(email);
    if (!authUser) {
      authUser = {
        _id: legacy._id, // same id: orders keep pointing at the right person
        name: legacy.name || "Customer",
        email,
        emailVerified: false,
        image: null,
        role: legacy.role === "admin" ? "admin" : "customer",
        isBlocked: legacy.isBlocked === true,
        phone: legacy.phone || "",
        createdAt: legacy.createdAt ? new Date(legacy.createdAt) : now,
        updatedAt: now,
      };
      userInserts.push(authUser);
    } else {
      // Legacy is the source here: exact role/block, so a demotion or
      // unblock recorded in legacy is never undone by a stale copy.
      const role = legacy.role === "admin" ? "admin" : "customer";
      const isBlocked = legacy.isBlocked === true;
      if (authUser.role !== role || (authUser.isBlocked === true) !== isBlocked) {
        roleFixes.push({
          updateOne: {
            filter: { _id: authUser._id },
            update: { $set: { role, isBlocked, updatedAt: now } },
          },
        });
      }
    }
    if (!accountUserIds.has(authUser._id.toString())) {
      accountInserts.push({
        _id: new mongoose.Types.ObjectId(),
        accountId: authUser._id.toString(),
        providerId: "credential",
        userId: authUser._id,
        password: legacy.password || null,
        createdAt: legacy.createdAt ? new Date(legacy.createdAt) : now,
        updatedAt: now,
      });
    }
  }

  await Promise.all([
    userInserts.length
      ? authUserCol().insertMany(userInserts, { ordered: false }).catch(ignoreDupes)
      : null,
    accountInserts.length
      ? authAccountCol().insertMany(accountInserts, { ordered: false }).catch(ignoreDupes)
      : null,
    roleFixes.length ? authUserCol().bulkWrite(roleFixes, { ordered: false }) : null,
  ]);

  await meta.updateOne(
    { _id: "betterAuthMigrationV1" },
    { $set: { doneAt: now, legacyUsers: legacyUsers.length } },
    { upsert: true }
  );
  if (userInserts.length || accountInserts.length) {
    console.log(
      `Better Auth migration: ${userInserts.length} users, ${accountInserts.length} credential accounts mirrored.`
    );
  }
  return { users: userInserts.length, accounts: accountInserts.length };
}

function ignoreDupes(err) {
  // insertMany ordered:false still throws on duplicate keys; the
  // non-duplicate docs were inserted, which is all we need.
  if (err && (err.code === 11000 || err.name === "MongoBulkWriteError")) return;
  throw err;
}

// Push an admin-panel account change into Better Auth (email, name,
// phone, role, isBlocked, password hash). legacyId is the legacy
// user _id. Role/isBlocked are written exactly as given (demotion
// and unblock stick); callers validate them first.
async function updateAuthAccount(
  legacyId,
  { email, name, phone, role, isBlocked, passwordHash }
) {
  const oid = toObjectId(legacyId);
  if (!oid) return;
  const now = new Date();
  const set = { updatedAt: now };
  if (email) set.email = String(email).toLowerCase();
  if (name) set.name = name;
  if (phone) set.phone = phone;
  if (role === "admin" || role === "customer") set.role = role;
  if (typeof isBlocked === "boolean") set.isBlocked = isBlocked;
  await authUserCol().updateOne({ _id: oid }, { $set: set });
  if (passwordHash) {
    await authAccountCol().updateOne(
      { userId: oid, providerId: "credential" },
      { $set: { password: passwordHash, updatedAt: now },
        $setOnInsert: { _id: new mongoose.Types.ObjectId(), accountId: oid.toString(),
          providerId: "credential", userId: oid, createdAt: now } },
      { upsert: true }
    );
  }
}

// Delete every Better Auth session for a user (block / demote), so
// an already-issued bearer token or cookie stops working at once.
// Legacy JWTs cannot be revoked, but protect/order checks read
// isBlocked/role from the DB on every request, so they are covered.
async function revokeUserSessions(userId) {
  const oid = toObjectId(userId);
  if (!oid) return 0;
  const result = await db()
    .collection("session")
    .deleteMany({ $or: [{ userId: oid }, { userId: oid.toString() }] });
  return result.deletedCount || 0;
}

// Current credential hash for a user id (either collection's id — same).
async function getCredentialHash(userId) {
  const oid = toObjectId(userId);
  if (!oid) return null;
  const account = await authAccountCol().findOne(
    { userId: oid, providerId: "credential" },
    { projection: { password: 1 } }
  );
  return account ? account.password : null;
}

// Better Auth creates its own indexes (user.email unique,
// session.token unique, userId lookups, verification.identifier) when
// the auth instance initializes. The only extra one worth having is
// the credential-account lookup. Failures only logged.
async function ensureAuthIndexes() {
  try {
    await authAccountCol().createIndex({ providerId: 1, accountId: 1 });
  } catch (err) {
    console.error("Auth index warning:", err.message);
  }
}

module.exports = {
  ensureLegacyUser,
  ensureAuthUser,
  migrateLegacyUsers,
  updateAuthAccount,
  revokeUserSessions,
  getCredentialHash,
  ensureAuthIndexes,
  toObjectId,
};
