"use client";
import { usePathname } from "next/navigation";
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from "react";
import {
  ADMIN_LANG_KEY, isAdminLang, translateAdminText, type AdminLang,
} from "@/lib/admin-i18n";

// Admin panel language: English (default) / Bangla / Arabic (RTL),
// independent from the storefront language and persisted separately
// ("khales_admin_lang"). The admin components keep their English copy;
// this provider translates the rendered admin DOM in place (text nodes,
// placeholders, aria labels, titles) with a MutationObserver, restoring
// the original English when switching back. Form values typed by the
// admin are never touched.

interface AdminLanguageState {
  lang: AdminLang;
  setLang: (lang: AdminLang) => void;
  dir: "rtl" | "ltr";
  t: (text: string) => string;
}

const AdminLanguageContext = createContext<AdminLanguageState | null>(null);

const ATTRS = ["placeholder", "aria-label", "title"] as const;

export function AdminLanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/admin";
  const [lang, setLangState] = useState<AdminLang>("en");
  const rootRef = useRef<HTMLDivElement>(null);
  const originals = useRef(new WeakMap<Text, string>());
  const attrOriginals = useRef(new WeakMap<Element, Map<string, string>>());
  const applying = useRef(false);
  const dir: "rtl" | "ltr" = lang === "ar" ? "rtl" : "ltr";

  // Load the persisted choice once.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(ADMIN_LANG_KEY);
      if (isAdminLang(saved)) setLangState(saved);
    } catch { /* private mode — stay on English */ }
  }, []);

  // Follow changes made in another tab.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_LANG_KEY && isAdminLang(e.newValue)) setLangState(e.newValue);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLang = useCallback((next: AdminLang) => {
    setLangState(next);
    try { localStorage.setItem(ADMIN_LANG_KEY, next); } catch { /* ignore */ }
  }, []);

  // <html lang/dir> + browser tab title follow the admin language.
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = dir;
    el.dataset.lang = lang;
    const base = document.title.replace(/\s*\|\s*(Khales Admin|খালেস অ্যাডমিন|إدارة خالص|Khales Product|খালেস প্রোডাক্ট|منتجات خالص)\s*$/, "");
    const page = translateAdminText(base.trim(), lang);
    const suffix = translateAdminText("Khales Admin", lang);
    document.title = page ? `${page} | ${suffix}` : suffix;
  }, [lang, dir, pathname]);

  // Translate (or restore) the admin DOM whenever the language or the
  // page changes, and keep translating nodes React adds later.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const translateTextNode = (node: Text) => {
      const parent = node.parentElement;
      if (!parent || parent.closest("[data-no-translate], script, style, textarea")) return;
      let original = originals.current.get(node);
      if (original === undefined) {
        original = node.nodeValue || "";
        originals.current.set(node, original);
      }
      const lead = original.match(/^\s*/)?.[0] || "";
      const trail = original.match(/\s*$/)?.[0] || "";
      const core = original.trim();
      const next = core ? lead + translateAdminText(core, lang) + trail : original;
      if (node.nodeValue !== next) node.nodeValue = next;
    };

    const translateElement = (el: Element) => {
      if (el.closest("[data-no-translate]")) return;
      for (const attr of ATTRS) {
        const value = el.getAttribute(attr);
        if (value == null) continue;
        let map = attrOriginals.current.get(el);
        if (!map) { map = new Map(); attrOriginals.current.set(el, map); }
        if (!map.has(attr)) map.set(attr, value);
        const next = translateAdminText(map.get(attr)!, lang);
        if (value !== next) el.setAttribute(attr, next);
      }
    };

    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) { translateTextNode(node as Text); return; }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const el = node as Element;
      translateElement(el);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let t: Node | null;
      while ((t = walker.nextNode())) translateTextNode(t as Text);
      el.querySelectorAll("*").forEach(translateElement);
    };

    applying.current = true;
    walk(root);
    applying.current = false;

    const observer = new MutationObserver((mutations) => {
      if (applying.current) return;
      applying.current = true;
      for (const m of mutations) {
        if (m.type === "childList") m.addedNodes.forEach(walk);
        else if (m.type === "characterData") {
          // React wrote new English copy into a node we may have
          // translated before — treat the new value as the original,
          // unless it is our own translation coming back.
          const node = m.target as Text;
          const known = originals.current.get(node);
          const current = node.nodeValue || "";
          if (known === undefined || (current !== known && current.trim() !== translateAdminText(known.trim(), lang))) {
            originals.current.set(node, current);
          }
          translateTextNode(node);
        } else if (m.type === "attributes" && m.target instanceof Element) {
          const el = m.target;
          const attr = m.attributeName!;
          const map = attrOriginals.current.get(el);
          const current = el.getAttribute(attr) || "";
          if (map?.has(attr) && current !== translateAdminText(map.get(attr)!, lang)) {
            map.set(attr, current);
          }
          translateElement(el);
        }
      }
      applying.current = false;
    });
    observer.observe(root, {
      childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: [...ATTRS],
    });
    return () => observer.disconnect();
  }, [lang, pathname]);

  const t = useCallback((text: string) => translateAdminText(text, lang), [lang]);

  // Native confirm dialogs (e.g. delete) follow the admin language too.
  useEffect(() => {
    const original = window.confirm.bind(window);
    window.confirm = (message?: string) =>
      original(message ? translateAdminText(message, lang) : message);
    return () => { window.confirm = original; };
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, dir, t }), [lang, setLang, dir, t]);

  return (
    <AdminLanguageContext.Provider value={value}>
      <div ref={rootRef} lang={lang} dir={dir} data-admin-lang={lang}>
        {children}
      </div>
    </AdminLanguageContext.Provider>
  );
}

export function useAdminLanguage() {
  const ctx = useContext(AdminLanguageContext);
  if (!ctx) throw new Error("useAdminLanguage must be used inside AdminLanguageProvider");
  return ctx;
}
