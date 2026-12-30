// Better Auth instance (mounted at /api/auth/* in app.js).
//
// better-auth is ESM-only and this backend is CommonJS, so the package
// is loaded with dynamic import() on first use and cached. The Mongo
// database is the same one Mongoose uses (db "khales"); Better Auth
// keeps its own `user` / `account` / `session` / `verification`
// collections, mirrored with the legacy `users` collection by
// authSync.js (same _id, same bcrypt hash).
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { ensureLegacyUser, getCredentialHash, toObjectId } = require("./authSync");
const { BLOCKED_MESSAGE } = require("./utils/helpers");

const FRONTEND_ORIGIN = "https://khales-product.vercel.app";

function trustedOrigins() {
  const fromEnv = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  const origins = new Set([...fromEnv, FRONTEND_ORIGIN]);
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://localhost:5000");
  }
  return [...origins];
}

function baseURL() {
  if (process.env.BETTER_AUTH_URL) return process.env.BETTER_AUTH_URL.replace(/\/$/, "");
  if (process.env.BACKEND_URL) return process.env.BACKEND_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  }
  if (process.env.VERCEL_URL) return "https://" + process.env.VERCEL_URL;
  return undefined; // Better Auth infers it from the request
}

// Forgot-password email via Resend's HTTP API. Without RESEND_API_KEY
// this only logs — the API still answers normally, nothing crashes.
async function sendResetPasswordEmail({ user, url, token }) {
  // If the frontend passed a callbackURL, Better Auth's url already
  // redirects there with the token. Otherwise link straight to the
  // frontend reset page with ?token=.
  let link = url;
  try {
    if (!new URL(url).searchParams.get("callbackURL")) {
      const frontend = trustedOrigins().find((o) => o.startsWith("https://")) || FRONTEND_ORIGIN;
      link = `${frontend}/reset-password?token=${encodeURIComponent(token)}`;
    }
  } catch {
    /* keep Better Auth's url */
  }

  if (!process.env.RESEND_API_KEY) {
    console.warn(
      "Password reset requested but RESEND_API_KEY is not set — no email sent. " +
        "Set RESEND_API_KEY (and optionally EMAIL_FROM) in the backend env."
    );
    return;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "Khales <onboarding@resend.dev>",
        to: [user.email],
        subject: "Reset your Khales password",
        text:
          `Hello ${user.name || ""},\n\n` +
          `Use this link to set a new password (valid for 1 hour):\n${link}\n\n` +
          `If you did not ask for this, ignore this email.`,
        html:
          `<p>Hello ${user.name || ""},</p>` +
          `<p>Use this link to set a new password (valid for 1 hour):</p>` +
          `<p><a href="${link}">Reset password</a></p>` +
          `<p>If you did not ask for this, ignore this email.</p>`,
      }),
    });
    if (!res.ok) {
      console.error("Resend password-reset email failed:", res.status, await res.text());
    }
  } catch (err) {
    console.error("Resend password-reset email failed:", err.message);
  }
}

let authPromise = null;
let nodeHandler = null;
let fromNodeHeadersFn = null;

async function initAuth() {
  const [{ betterAuth, APIError }, { mongodbAdapter }, { bearer }, node] = await Promise.all([
    import("better-auth"),
    import("better-auth/adapters/mongodb"),
    import("better-auth/plugins"),
    import("better-auth/node"),
  ]);
  fromNodeHeadersFn = node.fromNodeHeaders;

  const secret = process.env.BETTER_AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    console.error(
      "BETTER_AUTH_SECRET (or JWT_SECRET) is not set — sessions will not survive restarts. Set it in the backend env."
    );
  }
  const url = baseURL();
  const crossSite = process.env.NODE_ENV === "production" || (url || "").startsWith("https://");

  const auth = betterAuth({
    appName: "Khales",
    secret: secret || "dev-secret-change-me",
    baseURL: url,
    basePath: "/api/auth",
    trustedOrigins: trustedOrigins(),
    database: mongodbAdapter(mongoose.connection.db, {
      client: mongoose.connection.getClient(),
      // Atlas supports transactions but a standalone/local Mongo does
      // not; sequential writes are fine at this scale and never fail
      // on topology.
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8, // matches the frontend rule (existing shorter passwords still sign in)
      // bcryptjs so migrated legacy hashes stay valid.
      password: {
        hash: (password) => bcrypt.hash(password, 10),
        verify: ({ hash, password }) => bcrypt.compare(password, hash),
      },
      sendResetPassword: sendResetPasswordEmail,
      resetPasswordTokenExpiresIn: 60 * 60, // 1 hour
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: async ({ user }) => {
        // Keep the legacy copy's hash in step with the new password.
        const hash = await getCredentialHash(user.id);
        await ensureLegacyUser(user, hash || undefined);
      },
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          input: false, // never settable from sign-up / update-user
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        isBlocked: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false, // only the admin panel (PATCH /api/admin/users/:id)
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30 days, like the old JWT
      updateAge: 60 * 60 * 24,
    },
    // Better Auth's default special rule is 3 sign-ins per 10s per IP,
    // which is too strict behind shared mobile NAT (common in BD).
    // 20/min per IP still blocks brute force, with bcrypt on top.
    rateLimit: {
      customRules: {
        "/sign-in/email": { window: 60, max: 20 },
        "/sign-up/email": { window: 60, max: 20 },
        "/request-password-reset": { window: 60, max: 10 },
      },
    },
    // Bearer token is the primary credential (set-auth-token header);
    // cookies are configured cross-site so they also work between the
    // Vercel frontend and this backend.
    plugins: [bearer()],
    advanced: {
      defaultCookieAttributes: crossSite
        ? { sameSite: "none", secure: true, httpOnly: true }
        : { sameSite: "lax", httpOnly: true },
    },
    databaseHooks: {
      session: {
        create: {
          // Blocked accounts cannot sign in. This runs after the
          // password check, before the session row exists, and the
          // APIError surfaces as a clean 403 (verified locally).
          // Both stores are checked so a block recorded in either
          // one is honoured even if a sync was missed.
          before: async (session) => {
            const oid = toObjectId(session.userId);
            if (!oid) return;
            const [authUser, legacy] = await Promise.all([
              mongoose.connection.db
                .collection("user")
                .findOne({ _id: oid }, { projection: { isBlocked: 1 } }),
              mongoose.connection.db
                .collection("users")
                .findOne({ _id: oid }, { projection: { isBlocked: 1 } }),
            ]);
            if (authUser?.isBlocked === true || legacy?.isBlocked === true) {
              throw new APIError("FORBIDDEN", {
                message: BLOCKED_MESSAGE,
                code: "USER_BLOCKED",
              });
            }
          },
        },
      },
      user: {
        create: {
          after: async (user) => {
            await ensureLegacyUser(user);
            try {
              require("./push").notify("admin_new_customer",
                { title: "খালেস Admin — নতুন কাস্টমার 👤", body: `${user.name || ""} (${user.email || ""}) অ্যাকাউন্ট খুলেছেন।`, url: "/admin/customers" },
                { kind: "admins" }).catch(() => {});
            } catch { /* push optional */ }
          },
        },
        update: {
          after: async (user) => {
            await ensureLegacyUser(user);
          },
        },
      },
      account: {
        create: {
          after: async (account) => {
            if (account.providerId === "credential" && account.password) {
              const authUser = await mongoose.connection.db
                .collection("user")
                .findOne({ _id: toObjectId(account.userId) });
              if (authUser) {
                await ensureLegacyUser(
                  { ...authUser, id: authUser._id.toString() },
                  account.password
                );
              }
            }
          },
        },
        update: {
          after: async (account) => {
            if (account.providerId === "credential" && account.password) {
              await mongoose.connection.db
                .collection("users")
                .updateOne(
                  { _id: toObjectId(account.userId) },
                  { $set: { password: account.password, updatedAt: new Date() } }
                );
            }
          },
        },
      },
    },
  });

  nodeHandler = node.toNodeHandler(auth);
  return auth;
}

// Cached singleton. Requires Mongoose to be connected first
// (connectDB runs before any request is served — see api/index.js).
function getAuth() {
  if (!authPromise) {
    authPromise = initAuth().catch((err) => {
      authPromise = null; // allow retry on the next request
      throw err;
    });
  }
  return authPromise;
}

// Express handler for /api/auth/* (Better Auth routes only; legacy
// /register, /login, /me, /profile are filtered out in app.js).
async function authHandler(req, res, next) {
  try {
    await getAuth();
    return nodeHandler(req, res);
  } catch (err) {
    next(err);
  }
}

// Resolve a Better Auth session from Express request headers
// (Authorization: Bearer <token> via the bearer plugin, or cookie).
// Returns the Better Auth user object or null.
async function getSessionUser(req) {
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers: fromNodeHeadersFn(req.headers) });
  if (session && session.user) return session.user;

  // Fallback: direct session lookup by bearer token, in case the
  // plugin hook did not run for this call path.
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    const token = header.slice(7).trim();
    const doc = await mongoose.connection.db.collection("session").findOne({ token });
    if (doc && new Date(doc.expiresAt) > new Date()) {
      const user = await mongoose.connection.db
        .collection("user")
        .findOne({ _id: doc.userId });
      if (user) return { ...user, id: user._id.toString() };
    }
  }
  return null;
}

module.exports = { getAuth, authHandler, getSessionUser, trustedOrigins };
