"use client";
import { ChevronDown, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { LANGS } from "@/lib/i18n";

// Language dropdown menu (English / বাংলা / العربية). Choice persists
// in localStorage via LanguageContext and translates the whole site.
export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGS.find((l) => l.code === lang) || LANGS[1];

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  const hoverCapable = () => window.matchMedia("(hover: hover)").matches;

  return (
    <div ref={ref} dir="ltr" className={`relative shrink-0 ${className}`}
      onMouseEnter={() => { if (hoverCapable()) setOpen(true); }}
      onMouseLeave={() => { if (hoverCapable()) setOpen(false); }}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
        aria-label={t("common.language")}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#cfe3d4] bg-[#f7faf7] px-3 text-sm font-extrabold text-[#063d24] transition hover:bg-[#e7f4ec]">
        <Globe className="h-5 w-5 shrink-0" aria-hidden />
        <span>{current.label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <div className="absolute end-0 top-full z-50 pt-1.5">
        <ul role="listbox" aria-label={t("common.language")}
          className="w-40 overflow-hidden rounded-xl border border-[#e2efe5] bg-white shadow-xl py-1">
          {LANGS.map((l) => (
            <li key={l.code}>
              <button type="button" role="option" aria-selected={lang === l.code}
                onClick={() => { setLang(l.code); setOpen(false); }}
                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-bold transition ${lang === l.code ? "bg-mint text-deep" : "text-gray-700 hover:bg-mint/50"}`}>
                <span>{l.label}</span>
                {lang === l.code && <span aria-hidden>✓</span>}
              </button>
            </li>
          ))}
        </ul>
        </div>
      )}
    </div>
  );
}
