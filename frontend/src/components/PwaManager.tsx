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
import { fetchPushConfig, subscribePush, type PushConfig } from "@/lib/push-client";
import type { Category, Product } from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}


export default function PwaManager() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [online, setOnline] = useState(true);
  const [updateReady, setUpdateReady] = useState(false);
  const [pushState, setPushState] = useState<"idle" | "on" | "unavailable" | "busy">("idle");
  const [pushConfigured, setPushConfigured] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [installReady, setInstallReady] = useState(false);
  const [showPushPrompt, setShowPushPrompt] = useState(false);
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
    setIsStandalone(standalone);
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    // No forever "installed" flag: if the app was uninstalled, the next
    // website entry must show the install message again. Installed is
    // decided live: standalone display, or getInstalledRelatedApps().
    setInstalled(standalone);
    try {
      localStorage.removeItem("khales_app_installed");
      localStorage.removeItem("khales_install_dismissed_until");
      // Dismiss lasts this browser session only; re-entry shows it again.
      if (sessionStorage.getItem("khales_install_dismissed") === "1") setDismissed(true);
    } catch { /* ignore */ }
    const nav = navigator as unknown as { getInstalledRelatedApps?: () => Promise<unknown[]> };
    if (!standalone && nav.getInstalledRelatedApps) {
      nav.getInstalledRelatedApps()
        .then((apps) => setInstalled(Array.isArray(apps) && apps.length > 0))
        .catch(() => setInstalled(false));
    }
    setTimeout(() => setInstallReady(true), 1200);
    const early = (window as unknown as { __khalesInstallEvent?: BeforeInstallPromptEvent }).__khalesInstallEvent;
    if (early) setInstallEvent(early);
    const onOnline = () => { setOnline(true); syncCatalog(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvent(e as BeforeInstallPromptEvent); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    const onReady = () => {
      const ev = (window as unknown as { __khalesInstallEvent?: BeforeInstallPromptEvent }).__khalesInstallEvent;
      if (ev) setInstallEvent(ev);
    };
    window.addEventListener("khales-install-ready", onReady);
    const onInstalled = () => {
      setInstalled(true); setInstallEvent(null);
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
    // Push (FCM first, VAPID fallback): on first installed-app open ask
    // permission; if already granted, (re)subscribe silently.
    fetchPushConfig().then(async (cfg: PushConfig) => {
      setPushConfigured(Boolean(cfg.firebase || cfg.vapidPublicKey));
      if (!cfg.firebase && !cfg.vapidPublicKey) return;
      if (!("serviceWorker" in navigator) || !("Notification" in window)) return;
      if (Notification.permission === "granted") {
        subscribePush(cfg).then((r) => { if (r) setPushState("on"); }).catch(() => {});
      } else if (Notification.permission === "default" && standalone) {
        let asked = false;
        try { asked = sessionStorage.getItem("khales_push_asked") === "1"; } catch { /* ignore */ }
        if (!asked) setTimeout(() => setShowPushPrompt(true), 1500);
      }
    }).catch(() => setPushConfigured(false));
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("khales-install-ready", onReady);
      window.removeEventListener("appinstalled", onInstalled);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function install() {
    if (!installEvent) { setShowHint(true); return; }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
    }
    setInstallEvent(null);
  }

  async function enablePush() {
    setPushState("busy");
    try {
      const cfg = await fetchPushConfig();
      if (!cfg.firebase && !cfg.vapidPublicKey) { setPushState("unavailable"); return; }
      try { sessionStorage.setItem("khales_push_asked", "1"); } catch { /* ignore */ }
      setShowPushPrompt(false);
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState("idle"); return; }
      const result = await subscribePush(cfg);
      setPushState(result ? "on" : "unavailable");
    } catch {
      setPushState("unavailable");
    }
  }

  if (pathname.startsWith("/admin")) return null;
  const showInstall = installReady && !isStandalone && !installed && !dismissed;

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
        <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] sm:inset-x-auto sm:start-6 sm:bottom-6 sm:w-[360px] z-[55] bg-white border border-leaf/60 rounded-2xl shadow-xl p-3 sm:p-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="Khales app icon" className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-deep text-sm sm:text-base leading-tight line-clamp-2">{t("pwa.installTitle")}</p>
            <p className="text-[11px] sm:text-xs text-gray-600 leading-tight line-clamp-2 mt-0.5">{t("pwa.installText")}</p>
          </div>
          <button onClick={install} className="bg-leaf text-white font-extrabold px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"><Download className="w-4 h-4 shrink-0" aria-hidden />{t("pwa.installBtn")}</button>
          <button onClick={() => { setDismissed(true); try { sessionStorage.setItem("khales_install_dismissed", "1"); } catch { /* ignore */ } }} aria-label={t("common.close")} className="absolute -top-2 -end-2 w-7 h-7 grid place-items-center rounded-full bg-white border border-gray-200 shadow text-gray-500"><X className="w-4 h-4" aria-hidden /></button>
          {(isIos || showHint) && <p className="basis-full text-[11px] sm:text-xs font-bold text-leaf leading-tight">{isIos ? t("pwa.iosInstall") : "Chrome menu (⋮) → Install app / Add to Home screen"}</p>}
        </div>
      )}
      {isStandalone && showPushPrompt && pushConfigured && pushState !== "on" && online && (
        <div className="fixed bottom-24 md:bottom-6 start-3 end-3 sm:start-auto sm:end-6 z-[58] bg-white border-2 border-leaf rounded-2xl shadow-xl p-4 max-w-sm">
          <p className="font-extrabold text-deep flex items-center gap-2"><Bell className="w-5 h-5 text-leaf" aria-hidden />{t("pwa.pushTitle")}</p>
          <p className="text-sm text-gray-600 mt-1">{t("pwa.pushText")}</p>
          <div className="flex gap-2 mt-3">
            <button onClick={enablePush} disabled={pushState === "busy"}
              className="flex-1 bg-leaf text-white font-extrabold px-4 py-2.5 rounded-full text-sm">{t("pwa.pushAllow")}</button>
            <button onClick={() => { setShowPushPrompt(false); try { sessionStorage.setItem("khales_push_asked", "1"); } catch { /* ignore */ } }}
              className="px-4 py-2.5 rounded-full text-sm font-bold text-gray-500 border border-gray-200">{t("pwa.pushLater")}</button>
          </div>
        </div>
      )}
      {isStandalone && !showPushPrompt && pushConfigured && pushState !== "on" && pushState !== "unavailable" && !showInstall && online && (
        <button onClick={enablePush} disabled={pushState === "busy"}
          className="fixed bottom-24 md:bottom-6 end-3 z-[50] bg-white border border-mint shadow-lg rounded-full px-3 py-2 text-xs font-bold text-deep inline-flex items-center gap-1.5">
          <Bell className="w-4 h-4" aria-hidden />{t("pwa.enableNotifications")}
        </button>
      )}
    </>
  );
}
