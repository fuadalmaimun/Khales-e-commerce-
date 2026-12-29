// Web Push (order updates / offers). Graceful when VAPID keys are not
// set: subscription endpoints answer, sending is a no-op.
// Env needed in Vercel khales-server: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY,
// optional VAPID_SUBJECT (mailto:...). Generate a pair once with:
//   npx web-push generate-vapid-keys
const PushSubscription = require("./models/PushSubscription");

function vapidConfigured() {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

let webpush = null;
function getWebPush() {
  if (!vapidConfigured()) return null;
  if (!webpush) {
    webpush = require("web-push");
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:khalesproduct@gmail.com",
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
  }
  return webpush;
}

// Send to all subscribers (or one user's). Never throws.
async function sendPush({ title, body, url }, userId = null) {
  const wp = getWebPush();
  if (!wp) return { sent: 0, skipped: "vapid-not-configured" };
  try {
    const subs = await PushSubscription.find(userId ? { user: userId } : {});
    let sent = 0;
    for (const sub of subs) {
      try {
        await wp.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify({ title, body, url: url || "/" })
        );
        sent++;
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
        }
      }
    }
    return { sent };
  } catch (err) {
    console.error("sendPush failed:", err.message);
    return { sent: 0, error: err.message };
  }
}

module.exports = { vapidConfigured, sendPush };
