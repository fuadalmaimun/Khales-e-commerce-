/* Firebase Cloud Messaging background service worker.
   Public Firebase config arrives as query params when registering:
   /firebase-messaging-sw.js?apiKey=...&projectId=...&messagingSenderId=...&appId=...
   (these are public web config values, not secrets). */
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

const params = new URL(self.location.href).searchParams;
const config = {
  apiKey: params.get("apiKey") || "",
  authDomain: params.get("authDomain") || "",
  projectId: params.get("projectId") || "",
  storageBucket: params.get("storageBucket") || "",
  messagingSenderId: params.get("messagingSenderId") || "",
  appId: params.get("appId") || "",
};

if (config.apiKey && config.projectId) {
  firebase.initializeApp(config);
  const messaging = firebase.messaging();
  messaging.onBackgroundMessage((payload) => {
    const title = (payload.data && payload.data.title) || (payload.notification && payload.notification.title) || "খালেস প্রোডাক্ট";
    const body = (payload.data && payload.data.body) || (payload.notification && payload.notification.body) || "নতুন অফার দেখুন!";
    const url = (payload.data && payload.data.url) || "/";
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url },
      vibrate: [100, 50, 100],
    });
  });
}

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if ("focus" in c) { c.navigate(url); return c.focus(); }
      return clients.openWindow(url);
    })
  );
});
