"use client";
import { ChevronDown, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAdminLanguage } from "@/context/AdminLanguageContext";
import type { AdminLang } from "@/lib/admin-i18n";

const OPTIONS: { code: AdminLang; label: string; short: string }[] = [
  { code: "en", label: "English", short: "EN" },
  { code: "bn", label: "বাংলা", short: "বাংলা" },
  { code: "ar", label: "العربية", short: "العربية" },
];

// Admin header language dropdown: English / বাংলা / العربية.
// The choice persists (khales_admin_lang) and translates the whole
// admin panel; Arabic also flips the panel to RTL.
export default function AdminLanguageSwitcher() {
  const { lang, setLang } = useAdminLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = OPTIONS.find((o) => o.code === lang) || OPTIONS[0];

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, []);

  return (
    <div ref={ref} dir="ltr" data-no-translate className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setOpen(true); }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Language / ভাষা / اللغة"
        className="inline-flex h-10 items-center gap-1 rounded-full border border-[#cfe3d4] bg-[#f7faf7] px-2.5 text-xs font-extrabold text-[#063d24] transition hover:bg-[#e7f4ec] sm:px-3 sm:text-sm"
      >
        <Globe className="h-4 w-4 shrink-0" aria-hidden />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="sm:hidden">{current.short}</span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open && (
        <ul
          role="listbox"
          aria-label="Language / ভাষা / اللغة"
          onMouseLeave={() => { if (window.matchMedia("(hover: hover)").matches) setOpen(false); }}
          className="absolute right-0 top-full z-50 mt-1.5 w-40 overflow-hidden rounded-xl border border-[#e2efe5] bg-white py-1 shadow-xl"
        >
          {OPTIONS.map((o) => (
            <li key={o.code}>
              <button
                type="button"
                role="option"
                aria-selected={lang === o.code}
                onClick={() => { setLang(o.code); setOpen(false); }}
                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-bold transition ${
                  lang === o.code ? "bg-[#e7f4ec] text-[#063d24]" : "text-slate-700 hover:bg-[#f4f8f5]"
                }`}
              >
                <span>{o.label}</span>
                {lang === o.code && <span aria-hidden>✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
