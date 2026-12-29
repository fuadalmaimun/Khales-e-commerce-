"use client";
import { useLanguage } from "@/context/LanguageContext";
import { categoryDescFor, categoryNameFor, type I18nKey, type Vars } from "@/lib/i18n";

// Tiny client islands so server-rendered pages (home, category, product,
// about, contact, offline…) can show translated chrome without losing
// SSR/metadata. Product names themselves always stay as-is.
export function T({ k, vars }: { k: I18nKey; vars?: Vars }) {
  const { t } = useLanguage();
  return <>{t(k, vars)}</>;
}

export function CatName({
  slug, name, nameEn,
}: { slug: string; name?: string; nameEn?: string }) {
  const { lang } = useLanguage();
  return <>{categoryNameFor(lang, { slug, name, nameEn })}</>;
}

export function CatDesc({
  slug, description, fallbackDescription,
}: { slug: string; description?: string; fallbackDescription?: string }) {
  const { lang } = useLanguage();
  return <>{categoryDescFor(lang, { slug, description }, fallbackDescription)}</>;
}
