"use client";
import { ArrowRight, X } from "lucide-react";
import { bannerIn, bannerSize } from "@/lib/types";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { fallbackBanners } from "@/lib/data";
import type { Banner, Settings } from "@/lib/types";

// Promo popup: shows ONCE per browser session / app entry only.
// Reload inside the same session = NO popup (sessionStorage flag).
// Close tab/app and re-enter = new session = popup shows again, random banner.
// Close via X / backdrop / Esc. NEVER on /admin pages.
// Admin controls: settings.popupEnabled (on/off) + per-banner showInPopup.
export default function PromoPopup() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [banner, setBanner] = useState<Banner | null>(null);
  const [open, setOpen] = useState(false);
  const decidedRef = useRef(false); // once per page load

  useEffect(() => {
    if (decidedRef.current) return;
    if (pathname.startsWith("/admin")) return; // never on admin; may show after leaving admin
    // Session gate: reload in same session must NOT show popup again.
    try {
      if (sessionStorage.getItem("khales_popup_shown") === "1") { decidedRef.current = true; return; }
    } catch { /* storage unavailable: show once this load */ }
    decidedRef.current = true;

    let cancelled = false;
    const load = Promise.allSettled([
      apiFetch<{ banners: Banner[] }>("/banners"),
      apiFetch<{ settings: Settings }>("/settings"),
    ]);
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500));

    Promise.race([load, timeout]).then((result) => {
      if (cancelled) return;
      let banners: Banner[] = fallbackBanners;
      let popupEnabled = true;
      if (result) {
        const [bannersRes, settingsRes] = result;
        if (bannersRes.status === "fulfilled" && bannersRes.value.banners?.length) {
          banners = bannersRes.value.banners;
        }
        if (settingsRes.status === "fulfilled" && settingsRes.value.settings) {
          popupEnabled = settingsRes.value.settings.popupEnabled !== false;
        }
      }
      if (!popupEnabled) return;

      const active = banners.filter((b) => b.image && b.isActive !== false);
      const pool = active.filter((b) => bannerIn(b, "popup"));
      const choices = pool.length ? pool : active; // fallback to hero banners
      if (!choices.length) return;

      // Random each entry; avoid repeating the last-shown banner when possible
      let pick = choices[Math.floor(Math.random() * choices.length)];
      try {
        const last = localStorage.getItem("khales_popup_last");
        if (choices.length > 1 && pick.image === last) {
          const others = choices.filter((b) => b.image !== last);
          pick = others[Math.floor(Math.random() * others.length)];
        }
        localStorage.setItem("khales_popup_last", pick.image);
      } catch { /* ignore */ }

      try { sessionStorage.setItem("khales_popup_shown", "1"); } catch { /* ignore */ }
      setBanner(pick);
      setOpen(true);
    });

    return () => { cancelled = true; };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !banner || pathname.startsWith("/admin")) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={t("promo.aria")}>
      <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} aria-hidden />
      <div style={{ maxWidth: bannerSize(banner, "popup") === "small" ? 340 : bannerSize(banner, "popup") === "large" ? 560 : 420 }} className="relative bg-white rounded-3xl shadow-2xl w-[92vw] max-h-[88dvh] overflow-y-auto">
        <button onClick={() => setOpen(false)} aria-label={t("promo.close")}
          className="absolute top-2 end-2 z-10 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70">
          <X className="w-5 h-5" aria-hidden />
        </button>
        <Link href={banner.link || "/"} onClick={() => setOpen(false)} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={banner.image} alt={banner.title || t("promo.aria")}
            className="w-full h-auto max-h-[45dvh] sm:max-h-[55vh] object-contain bg-white" />
          <span className="block text-center py-3.5 px-4">
            {banner.title && <span className="block font-extrabold text-deep">{banner.title}</span>}
            <span className="inline-flex items-center gap-2 mt-2 bg-leaf text-white font-bold px-6 py-2 rounded-full">{t("common.seeOffer")}<ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden /></span>
          </span>
        </Link>
      </div>
    </div>
  );
}
