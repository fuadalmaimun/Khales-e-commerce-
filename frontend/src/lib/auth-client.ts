import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { API_URL } from "./data";

// Better Auth client (browser).
//
// The auth server is mounted on the backend at `${API_URL}/auth`
// (API_URL already ends with `/api`, e.g. https://…/api/auth).
// NOTE: Better Auth does NOT append `/api/auth` when baseURL already
// contains a path, so baseURL must include the `/auth` segment itself —
// passing API_URL alone would send requests to `/api/sign-in/email`.
//
// Auth is bearer-token based (cross-origin frontend/backend):
// - every request sends `Authorization: Bearer <khales_token>` when present
// - the `set-auth-token` response header (sign-in / sign-up) is captured
//   and stored in localStorage as `khales_token`, which apiFetch also uses.
//   The backend must expose that header via CORS
//   (Access-Control-Expose-Headers: set-auth-token) for this to work.

export const TOKEN_KEY = "khales_token";
export const USER_KEY = "khales_user";

export function getStoredToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY);
}

export function clearAuthStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export const authClient = createAuthClient({
  baseURL: `${API_URL.replace(/\/+$/, "")}/auth`,
  plugins: [
    inferAdditionalFields({
      user: {
        // `role` is set by the server only — never accepted from the client.
        role: { type: "string", required: false, input: false },
        phone: { type: "string", required: false },
      },
    }),
  ],
  fetchOptions: {
    auth: {
      type: "Bearer",
      token: () => getStoredToken() ?? undefined,
    },
    onSuccess: (ctx) => {
      const token = ctx.response.headers.get("set-auth-token");
      if (token && typeof window !== "undefined") {
        localStorage.setItem(TOKEN_KEY, token);
      }
    },
  },
});

// ---------- Bengali error messages ----------

export interface AuthErrorLike {
  code?: string;
  message?: string;
  status?: number;
}

/** Map a Better Auth error to a clear Bengali message for the user. */
export function authErrorMessage(
  error: AuthErrorLike | null | undefined,
  fallback: string,
): string {
  const code = error?.code || "";
  const message = (error?.message || "").toLowerCase();

  if (code === "INVALID_EMAIL_OR_PASSWORD" || message.includes("invalid email or password")) {
    return "ইমেইল বা পাসওয়ার্ড ভুল। ঠিক করে আবার চেষ্টা করুন।";
  }
  if (code === "USER_NOT_FOUND") {
    return "এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।";
  }
  if (code === "INVALID_EMAIL") {
    return "সঠিক ইমেইল ঠিকানা দিন।";
  }
  if (
    code === "USER_ALREADY_EXISTS" ||
    code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
    message.includes("already exists")
  ) {
    return "এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করুন বা অন্য ইমেইল ব্যবহার করুন।";
  }
  if (code === "PASSWORD_TOO_SHORT" || message.includes("password is too short")) {
    return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।";
  }
  if (code === "PASSWORD_TOO_LONG" || message.includes("password is too long")) {
    return "পাসওয়ার্ড অনেক বড় হয়ে গেছে। একটু ছোট পাসওয়ার্ড দিন।";
  }
  if (code === "INVALID_TOKEN" || message.includes("invalid token")) {
    return "লিংকটির মেয়াদ শেষ হয়ে গেছে বা লিংকটি ভুল। আবার পাসওয়ার্ড রিসেটের অনুরোধ করুন।";
  }
  if (code === "EMAIL_NOT_VERIFIED") {
    return "ইমেইল যাচাই করা হয়নি। ইমেইলে পাঠানো লিংক থেকে আগে যাচাই করুন।";
  }
  if (code === "RESET_PASSWORD_DISABLED") {
    return "পাসওয়ার্ড রিসেট এখন চালু নেই। দোকানের নম্বরে যোগাযোগ করুন।";
  }
  if (code === "TOO_MANY_REQUESTS" || error?.status === 429) {
    return "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  }
  if (error?.status === 0) {
    return "ইন্টারনেট সংযোগে সমস্যা হচ্ছে। সংযোগ ঠিক করে আবার চেষ্টা করুন।";
  }
  return fallback;
}
