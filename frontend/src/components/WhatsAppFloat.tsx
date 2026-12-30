"use client";
import { MessageCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import type { Settings } from "@/lib/types";

// Floating help/chat button — shown on every page via the root layout.
// First tap opens a small help card; the WhatsApp option inside it links to
// wa.me. Number + on/off come from admin settings (settings.whatsapp /
// settings.whatsappEnabled), fallback 8801324197067.

// Card copy per storefront language (kept local so no i18n keys are needed).
const COPY = {
  bn: {
    openAria: "সাহায্যের জন্য চ্যাট খুলুন",
    help: "আসসালামু আলাইকুম! অর্ডার বা যেকোনো সাহায্যের জন্য WhatsApp-এ মেসেজ করুন।",
    whatsapp: "WhatsApp-এ মেসেজ করুন",
  },
  en: {
    openAria: "Open help chat",
    help: "Assalamu alaikum! Message us on WhatsApp for orders or any help.",
    whatsapp: "Chat on WhatsApp",
  },
  ar: {
    openAria: "افتح محادثة المساعدة",
    help: "السلام عليكم! راسلنا عبر واتساب للطلب أو لأي مساعدة.",
    whatsapp: "مراسلة عبر واتساب",
  },
} as const;

// 8801324197067 -> 01324-197067 (anything else shown as +<digits>).
function displayNumber(digits: string) {
  if (digits.startsWith("880") && digits.length === 13) {
    return `0${digits.slice(3, 7)}-${digits.slice(7)}`;
  }
  return `+${digits}`;
}

export default function WhatsAppFloat() {
  const [number, setNumber] = useState("8801324197067");
  const [enabled, setEnabled] = useState(true);
  const [shopName, setShopName] = useState("");
  const [shopNameEn, setShopNameEn] = useState("");
  const [open, setOpen] = useState(false);
  const { lang, t } = useLanguage();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => {
        setEnabled(d.settings?.whatsappEnabled !== false);
        if (d.settings?.shopName) setShopName(d.settings.shopName);
        if (d.settings?.shopNameEn) setShopNameEn(d.settings.shopNameEn);
        const raw = String(d.settings?.whatsapp || d.settings?.phone || "").replace(/\D/g, "");
        if (raw) setNumber(raw.startsWith("880") ? raw : `88${raw}`);
      })
      .catch(() => { /* keep fallback number */ });
  }, []);

  // Close on click/tap outside the card, or on Esc (focus back to the button).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Never inside the admin panel (it has its own WhatsApp & Contact page).
  if (!enabled || pathname.startsWith("/admin")) return null;

  const copy = COPY[lang] ?? COPY.bn;
  const name =
    lang === "en" ? shopNameEn || shopName || t("brand.name")
    : lang === "ar" ? t("brand.name")
    : shopName || t("brand.name");
  const shown = displayNumber(number);
  const text = encodeURIComponent(t("whatsapp.prefill"));

  return (
    // Above the mobile bottom nav (incl. safe-area), clear of the cart tab.
    <div
      ref={rootRef}
      onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setOpen(true); }}
      onMouseLeave={() => { if (window.matchMedia("(hover: hover)").matches) setOpen(false); }}
      className="fixed bottom-[calc(5.25rem_+_env(safe-area-inset-bottom))] md:bottom-6 end-3 md:end-4 z-50 flex flex-col items-end gap-3"
    >
      {open && (
        <div
          role="dialog"
          aria-label={name}
          className="w-[min(20rem,calc(100vw-1.5rem))] rounded-2xl bg-white shadow-2xl border border-mint overflow-hidden"
        >
          <div className="flex items-start justify-between gap-2 bg-deep text-white px-4 py-3">
            <p className="font-extrabold leading-snug min-w-0">{name}</p>
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
              className="p-1 -m-1 shrink-0 rounded-full hover:bg-white/15 transition"
            >
              <X className="w-5 h-5" aria-hidden />
            </button>
          </div>
          <div className="px-4 py-3">
            <p className="text-sm text-gray-700 leading-relaxed">{copy.help}</p>
            <a
              href={`https://wa.me/${number}?text=${text}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              aria-label={t("whatsapp.aria", { phone: shown })}
              className="mt-3 flex items-center gap-3 rounded-xl bg-[#25D366] px-3.5 py-3 text-white shadow hover:brightness-95 active:scale-[0.99] transition"
            >
              <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0 fill-white" aria-hidden="true">
                <path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.6.8 5 2.4 7L5 29l7.3-1.9c1.1.6 2.4.9 3.7.9 6.6 0 12-5.3 12-11.9C28 8.3 22.6 3 16 3zm0 21.8c-1.2 0-2.4-.3-3.4-.9l-.2-.1-2.5.7.7-2.5-.2-.3a9.7 9.7 0 0 1-1.5-5.1C8.9 10.2 12.1 7 16 7s7.1 3.2 7.1 7.1-3.2 7.7-7.1 7.7zm3.9-5.8c-.2-.1-1.3-.6-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a8.6 8.6 0 0 1-4.2-3.7c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1.1 2.6c.1.2 1.9 2.9 4.5 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1 0-.1-.2-.2-.4-.3z" />
              </svg>
              <span className="min-w-0">
                <span className="block font-extrabold leading-tight">{copy.whatsapp}</span>
                <span dir="ltr" className="block text-sm font-semibold opacity-95 leading-tight">{shown}</span>
              </span>
            </a>
          </div>
        </div>
      )}

      <button
        ref={toggleRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t("common.close") : copy.openAria}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-deep text-white shadow-lg flex items-center justify-center hover:bg-leaf hover:scale-105 active:scale-95 transition"
      >
        {open
          ? <X className="w-6 h-6 md:w-7 md:h-7" aria-hidden />
          : <MessageCircle className="w-6 h-6 md:w-7 md:h-7" aria-hidden />}
      </button>
    </div>
  );
}
