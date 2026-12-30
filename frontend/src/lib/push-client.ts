"use client";
// Push subscription: Firebase FCM first (when admin saved Firebase
// config), Web Push VAPID fallback otherwise. Token/subscription is
// saved in MongoDB via the backend; wishlist+cart snapshot syncs too.
import { apiFetch } from "./api";
import { API_URL } from "./data";
import { wishlistItems } from "./idb";

export interface FirebaseConfig {
  apiKey: string; authDomain?: string; projectId: string;
  storageBucket?: string; messagingSenderId: string; appId: string;
  vapidKey?: string;
}
export interface PushConfig {
  firebase: FirebaseConfig | null;
  fcmServerConfigured: boolean;
  vapidPublicKey: string | null;
}

// Public Firebase web config defaults (not secrets). Admin-saved DB
// config from /push/config wins; NEXT_PUBLIC_FIREBASE_* env can override.
const DEFAULT_FIREBASE: FirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyCTmeNJ5MG-hVgO5SUUez63IfU8mZwgNt0",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "khales-product.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "khales-product",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "khales-product.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "336090075582",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:336090075582:web:d4359439ebaca15ccaa9ef",
  vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "BBHcZrL_btAr9z5CyrMTAkQxv9QFTK2flH-42AYmVKR7Hz4YfyVNADZ5raUv2uWxkQ7SJZq-LKh_VcCux_7jRrs",
};

export async function fetchPushConfig(): Promise<PushConfig> {
  const res = await fetch(`${API_URL}/push/config`);
  if (!res.ok) return { firebase: DEFAULT_FIREBASE, fcmServerConfigured: false, vapidPublicKey: null };
  const cfg = await res.json();
  if (!cfg.firebase) cfg.firebase = DEFAULT_FIREBASE;
  return cfg;
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

async function syncSnapshot(endpoint: string) {
  try {
    const wishlist = (await wishlistItems().catch(() => [])).map((w) => w._id);
    let cart: { productId: string; qty: number }[] = [];
    try { cart = JSON.parse(localStorage.getItem("khales_cart") || "[]"); } catch { /* ignore */ }
    await apiFetch("/push/sync", { method: "POST", body: JSON.stringify({ endpoint, wishlist, cart, phone: localStorage.getItem("khales_phone") || undefined }) });
  } catch { /* optional */ }
}

async function subscribeFcm(config: FirebaseConfig): Promise<boolean> {
  const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported, onMessage }] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  if (!(await isSupported())) return false;
  const app = getApps().length ? getApps()[0] : initializeApp(config);
  const messaging = getMessaging(app);
  const qs = new URLSearchParams({
    apiKey: config.apiKey, authDomain: config.authDomain || "",
    projectId: config.projectId, storageBucket: config.storageBucket || "",
    messagingSenderId: config.messagingSenderId, appId: config.appId,
  });
  const registration = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?${qs.toString()}`,
    { scope: "/firebase-cloud-messaging-push-scope" }
  );
  // Foreground: app open thakleo notification dekhabe
  onMessage(messaging, (payload: any) => {
    const title = payload.data?.title || payload.notification?.title || "খালেস প্রোডাক্ট";
    const body = payload.data?.body || payload.notification?.body || "";
    registration.showNotification(title, { body, icon: "/icon-192.png", badge: "/icon-192.png", data: { url: payload.data?.url || "/" } }).catch(() => {});
  });
  await navigator.serviceWorker.ready;
  const token = await getToken(messaging, {
    vapidKey: config.vapidKey || undefined,
    serviceWorkerRegistration: registration,
  });
  if (!token) return false;
  const saved = await apiFetch<{ endpoint: string }>("/push/fcm-token", {
    method: "POST", body: JSON.stringify({ token }),
  });
  if (saved.endpoint) await syncSnapshot(saved.endpoint);
  return true;
}

async function subscribeVapid(publicKey: string): Promise<boolean> {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  });
  await apiFetch("/push/subscribe", { method: "POST", body: JSON.stringify(sub.toJSON()) });
  await syncSnapshot(sub.endpoint);
  return true;
}

// Assumes Notification permission is already granted.
export let lastPushError = "";
export async function subscribePush(config: PushConfig): Promise<"fcm" | "vapid" | null> {
  lastPushError = "";
  if (config.firebase) {
    try { if (await subscribeFcm(config.firebase)) return "fcm"; lastPushError = "FCM token paoa jay ni (browser support/permission check koro)"; } catch (e) { lastPushError = e instanceof Error ? e.message : String(e); }
  }
  if (config.vapidPublicKey) {
    try { if (await subscribeVapid(config.vapidPublicKey)) return "vapid"; } catch { /* unavailable */ }
  }
  return null;
}

// Link this device to a phone number (guest checkout order updates).
export async function linkPushPhone(phone: string) {
  try {
    localStorage.setItem("khales_phone", phone);
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const cfg = await fetchPushConfig();
    await subscribePush(cfg);
  } catch { /* optional */ }
}
