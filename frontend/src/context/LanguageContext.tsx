"use client";
import { usePathname } from "next/navigation";
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
  type ReactNode,
} from "react";
import {
  dirFor, isLang, LANG_STORAGE_KEY, translate,
  type I18nKey, type Lang, type Vars,
} from "@/lib/i18n";

interface LanguageState {
  lang: Lang; // effective language (forced to Bangla on /admin)
  setLang: (lang: Lang) => void;
  dir: "rtl" | "ltr";
  t: (key: I18nKey, vars?: Vars) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

// Storefront language: Bangla default, English, Arabic (RTL).
// - Choice persists in localStorage ("khales_lang").
// - A beforeInteractive script in the root layout applies lang/dir (and
//   briefly hides the page) before first paint, so there is no flash of
//   the wrong language/direction; this provider then syncs React state.
// - /admin always stays Bangla/LTR regardless of the storefront choice.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const [stored, setStored] = useState<Lang>("bn");
  const isAdmin = pathname.startsWith("/admin");
  const lang: Lang = isAdmin ? "bn" : stored;
  const dir = dirFor(lang);

  // Load the persisted choice once (matches what the inline script applied).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (isLang(saved)) setStored(saved);
      else {
        // Admin-set default language for new visitors.
        fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/settings`)
          .then((r) => r.json())
          .then((d) => { if (isLang(d?.settings?.defaultLanguage)) setStored(d.settings.defaultLanguage); })
          .catch(() => {});
      }
    } catch { /* private mode etc. — stay on Bangla */ }
    // Reveal the page the inline script may have hidden pre-hydration.
    document.documentElement.style.visibility = "";
  }, []);

  // Keep <html lang/dir> in sync (also when navigating to/from /admin).
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = dir;
    el.dataset.lang = lang;
  }, [lang, dir]);

  // Follow changes made in another tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && isLang(e.newValue)) setStored(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setStored(next);
    try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* ignore */ }
  }, []);

  const t = useCallback(
    (key: I18nKey, vars?: Vars) => translate(lang, key, vars),
    [lang],
  );

  const value = useMemo(
    () => ({ lang, setLang, dir, t }),
    [lang, setLang, dir, t],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
