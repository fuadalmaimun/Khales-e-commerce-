// Firebase Cloud Messaging (FCM HTTP v1) sender.
// Server credentials come ONLY from Vercel env (never chat / never DB):
//   FIREBASE_SERVICE_ACCOUNT_JSON  (whole service-account JSON, one line)
//   -- or --
//   FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
// Public web config (apiKey etc.) lives in Settings.firebaseConfig,
// editable from Admin -> Push Notifications. Graceful when unset.
const crypto = require("crypto");

function serviceAccount() {
  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
      const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
      if (sa.project_id && sa.client_email && sa.private_key) return sa;
    }
  } catch { /* fall through */ }
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    return {
      project_id: FIREBASE_PROJECT_ID,
      client_email: FIREBASE_CLIENT_EMAIL,
      private_key: FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }
  return null;
}

function fcmConfigured() { return Boolean(serviceAccount()); }

let cachedToken = null; // { token, expiresAt }
async function accessToken(sa) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60e3) return cachedToken.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now, exp: now + 3600,
  })}`;
  const signature = crypto.createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${signature}`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(data.error_description || "FCM auth failed");
  cachedToken = { token: data.access_token, expiresAt: Date.now() + (data.expires_in || 3600) * 1000 };
  return cachedToken.token;
}

// Send to FCM registration tokens. Returns {sent, invalidTokens}.
async function sendFcm(tokens, { title, body, url, type }) {
  const sa = serviceAccount();
  if (!sa || !tokens.length) return { sent: 0, invalidTokens: [] };
  const token = await accessToken(sa);
  let sent = 0; const errors = [];
  const invalidTokens = [];
  for (const t of tokens) {
    try {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token: t,
            data: { title, body, url: url || "/", type: type || "offer" },
            webpush: {
              headers: { Urgency: "high" },
              fcm_options: { link: url || "/" },
            },
          },
        }),
      });
      if (res.ok) sent++;
      else {
        const data = await res.json().catch(() => ({}));
        const status = data?.error?.status || "";
        errors.push(status || String(res.status));
        if (res.status === 404 || status === "UNREGISTERED" || status === "INVALID_ARGUMENT") {
          invalidTokens.push(t);
        }
      }
    } catch { /* per-token failure, keep going */ }
  }
  return { sent, invalidTokens, errors };
}

module.exports = { fcmConfigured, sendFcm };
