"use client";
// PWA manager: service-worker registration (workbox-window), Install App
// button (beforeinstallprompt / Add to Home Screen), online/offline
// indicator, app-update notification, catalog sync to IndexedDB when
// online, and push-notification subscription UI.
import { Bell, Download, RefreshCw, Sparkles, WifiOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { API_URL } from "@/lib/data";
import { cacheCatalog } from "@/lib/idb";
import type { Category, Product } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export default function PwaManager() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [online, setOnline] = useState(true);
  const [updateReady, setUpdateReady] = useState(false);
  const [pushState, setPushState] = useState<"idle" | "on" | "unavailable" | "busy">("idle");
  const [pushConfigured, setPushConfigured] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const wbRef = useRef<{ messageSkipWaiting: () => void } | null>(null);

  async function syncCatalog() {
    try {
      const [p, c] = await Promise.all([
        apiFetch<{ products: Product[] }>("/products"),
        apiFetch<{ categories: Category[] }>("/categories"),
      ]);
      if (p.products?.length) await cacheCatalog(p.products, c.categories || []);
    } catch { /* offline — keep cached catalog */ }
  }

  useEffect(() => {
    setOnline(navigator.onLine);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    let remembered = false;
    try { remembered = localStorage.getItem("khales_app_installed") === "1"; } catch { /* ignore */ }
    if (standalone) { try { localStorage.setItem("khales_app_installed", "1"); } catch { /* ignore */ } }
    setInstalled(standalone || remembered);
    const onOnline = () => { setOnline(true); syncCatalog(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvent(e as BeforeInstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onInstalled = () => {
      setInstalled(true); setInstallEvent(null);
      try { localStorage.setItem("khales_app_installed", "1"); } catch { /* ignore */ }
    };
    window.addEventListener("appinstalled", onInstalled);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      import("workbox-window").then(({ Workbox }) => {
        const wb = new Workbox("/sw.js");
        wbRef.current = wb;
        wb.addEventListener("waiting", () => setUpdateReady(true));
        wb.addEventListener("controlling", () => window.location.reload());
        wb.register().catch(() => { /* SW optional */ });
      }).catch(() => {});
    }
    syncCatalog();
    if ("Notification" in window && Notification.permission === "granted") setPushState("on");
    // Only show push UI when the server actually has VAPID keys configured.
    fetch(`${API_URL}/push/vapid-public-key`).then((r) => r.json()).then((d) => setPushConfigured(Boolean(d?.publicKey))).catch(() => setPushConfigured(false));
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      try { localStorage.setItem("khales_app_installed", "1"); } catch { /* ignore */ }
    }
    setInstallEvent(null);
  }

  async function enablePush() {
    setPushState("busy");
    try {
      const keyRes = await fetch(`${API_URL}/push/vapid-public-key`);
      const { publicKey } = await keyRes.json().catch(() => ({}));
      if (!publicKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        setPushState("unavailable");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState("idle"); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      await apiFetch("/push/subscribe", { method: "POST", body: JSON.stringify(sub.toJSON()) });
      setPushState("on");
    } catch {
      setPushState("unavailable");
    }
  }

  if (pathname.startsWith("/admin")) return null;
  const showInstall = installEvent && !installed && !dismissed;

  return (
    <>
      {!online && (
        <div role="status" className="fixed top-0 left-0 right-0 z-[60] bg-gray-900 text-white text-center text-sm font-bold py-2 px-3 flex items-center justify-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden />{t("pwa.offlineBanner")}
        </div>
      )}
      {updateReady && (
        <div className="fixed bottom-24 md:bottom-6 start-3 end-3 sm:start-auto sm:end-6 z-[60] bg-deep text-white rounded-2xl shadow-xl p-4 flex items-center gap-3">
          <p className="font-bold text-sm flex-1 flex items-center gap-2"><Sparkles className="w-4 h-4 shrink-0" aria-hidden />{t("pwa.updateReady")}</p>
          <button onClick={() => wbRef.current?.messageSkipWaiting()}
            className="bg-mustard text-gray-900 font-extrabold px-4 py-2 rounded-full text-sm inline-flex items-center gap-1.5"><RefreshCw className="w-4 h-4" aria-hidden />{t("pwa.updateNow")}</button>
        </div>
      )}
      {showInstall && (
        <div className="fixed bottom-24 md:bottom-6 start-3 end-20 sm:start-6 sm:end-auto z-[55] bg-white border-2 border-leaf rounded-2xl shadow-xl p-3 flex items-center gap-3 max-w-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="Khales app icon" className="w-12 h-12 rounded-xl" />
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-deep text-sm">{t("pwa.installTitle")}</p>
            <p className="text-xs text-gray-600">{t("pwa.installText")}</p>
          </div>
          <button onClick={install} className="bg-leaf text-white font-extrabold px-4 py-2 rounded-full text-sm inline-flex items-center gap-1.5 shrink-0"><Download className="w-4 h-4" aria-hidden />{t("pwa.installBtn")}</button>
          <button onClick={() => setDismissed(true)} aria-label={t("common.close")} className="text-gray-400 p-1"><X className="w-5 h-5" aria-hidden /></button>
        </div>
      )}
      {installed && pushConfigured && pushState !== "on" && pushState !== "unavailable" && !showInstall && online && (
        <button onClick={enablePush} disabled={pushState === "busy"}
          className="fixed bottom-24 md:bottom-6 end-3 z-[50] bg-white border border-mint shadow-lg rounded-full px-3 py-2 text-xs font-bold text-deep inline-flex items-center gap-1.5">
          <Bell className="w-4 h-4" aria-hidden />{t("pwa.enableNotifications")}
        </button>
      )}
    </>
  );
}
