"use client";
import { Languages } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LANGS } from "@/lib/i18n";

// Compact BN | EN | عربي segmented switcher for the navbar corner
// (desktop + mobile) and the mobile menu sheet. Order stays LTR in RTL.
export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      dir="ltr"
      role="group"
      aria-label={t("common.language")}
      className={`inline-flex items-center shrink-0 rounded-full border border-mint bg-mint/60 p-0.5 ${className}`}
    >
      <Languages className="hidden min-[420px]:block w-3.5 h-3.5 mx-1 text-deep" aria-hidden />
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          aria-pressed={lang === l.code}
          aria-label={l.aria}
          title={l.aria}
          className={`px-1.5 min-[420px]:px-2 py-1 rounded-full text-[11px] font-extrabold leading-none transition ${
            lang === l.code ? "bg-leaf text-white shadow-sm" : "text-deep hover:bg-white"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
