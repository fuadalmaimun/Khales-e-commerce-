"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import type { Settings } from "@/lib/types";

// Floating WhatsApp button — shown on every page via the root layout.
// Number comes from admin settings (settings.whatsapp), fallback 8801324197067.
export default function WhatsAppFloat() {
  const [number, setNumber] = useState("8801324197067");
  const { t } = useLanguage();

  useEffect(() => {
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => {
        const raw = String(d.settings?.whatsapp || d.settings?.phone || "").replace(/\D/g, "");
        if (raw) setNumber(raw.startsWith("880") ? raw : `88${raw}`);
      })
      .catch(() => { /* keep fallback number */ });
  }, []);

  const text = encodeURIComponent(t("whatsapp.prefill"));
  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noreferrer"
      aria-label={t("whatsapp.aria", { phone: "01324-197067" })}
      className="fixed bottom-[5.25rem] md:bottom-6 end-3 md:end-4 z-50 w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#25D366] shadow-lg flex items-center justify-center hover:scale-105 transition"
    >
      <svg viewBox="0 0 32 32" className="w-8 h-8 fill-white" aria-hidden="true">
        <path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.6.8 5 2.4 7L5 29l7.3-1.9c1.1.6 2.4.9 3.7.9 6.6 0 12-5.3 12-11.9C28 8.3 22.6 3 16 3zm0 21.8c-1.2 0-2.4-.3-3.4-.9l-.2-.1-2.5.7.7-2.5-.2-.3a9.7 9.7 0 0 1-1.5-5.1C8.9 10.2 12.1 7 16 7s7.1 3.2 7.1 7.1-3.2 7.7-7.1 7.7zm3.9-5.8c-.2-.1-1.3-.6-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a8.6 8.6 0 0 1-4.2-3.7c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.1s.9 2.4 1.1 2.6c.1.2 1.9 2.9 4.5 4 .6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1 0-.1-.2-.2-.4-.3z" />
      </svg>
    </a>
  );
}
