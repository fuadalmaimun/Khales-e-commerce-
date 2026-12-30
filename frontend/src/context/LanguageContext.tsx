"use client";
import { usePathname } from "next/navigation";
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
  type ReactNode,
} from "react";
import {
  dirFor, formatPrice, isLang, LANG_STORAGE_KEY, localName, translate,
  type I18nKey, type Lang, type Vars,
} from "@/lib/i18n";

interface LanguageState {
  lang: Lang; // effective storefront language (admin has its own)
  setLang: (lang: Lang) => void;
  dir: "rtl" | "ltr";
  t: (key: I18nKey, vars?: Vars) => string;
  localName: (item: { name?: string; nameEn?: string; nameAr?: string; slug?: string }) => string;
  formatPrice: (n: number) => string;
}

const LanguageContext = createContext<LanguageState | null>(null);

// Storefront language: English default for new visitors, Bangla, Arabic (RTL).
// - Choice persists in localStorage ("khales_lang").
// - A beforeInteractive script in the root layout applies lang/dir (and
//   briefly hides the page) before first paint, so there is no flash of
//   the wrong language/direction; this provider then syncs React state.
// - /admin has its own language (AdminLanguageProvider) and is not
//   touched here, so the two choices never fight over <html>.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const [stored, setStored] = useState<Lang>("en");
  const isAdmin = pathname.startsWith("/admin");
  const lang: Lang = isAdmin ? "en" : stored;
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
    } catch { /* private mode etc. — stay on English */ }
    // Reveal the page the inline script may have hidden pre-hydration.
    document.documentElement.style.visibility = "";
  }, []);

  // Keep <html lang/dir> in sync (also when navigating to/from /admin).
  useEffect(() => {
    if (isAdmin) return; // AdminLanguageProvider owns <html> on /admin
    const el = document.documentElement;
    el.lang = lang;
    el.dir = dir;
    el.dataset.lang = lang;
  }, [lang, dir, isAdmin]);

  // Follow changes made in another tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY && isLang(e.newValue)) setStored(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLang = useCallback((next: Lang) => {
    document.documentElement.dataset.lang = next; // taka() reads this
    setStored(next);
    try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* ignore */ }
  }, []);

  const t = useCallback(
    (key: I18nKey, vars?: Vars) => translate(lang, key, vars),
    [lang],
  );

  const value = useMemo(
    () => ({
      lang, setLang, dir, t,
      localName: (item: { name?: string; nameEn?: string; nameAr?: string; slug?: string }) => localName(lang, item),
      formatPrice: (n: number) => formatPrice(n, lang),
    }),
    [lang, setLang, dir, t],
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
