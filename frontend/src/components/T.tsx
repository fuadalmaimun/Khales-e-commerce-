"use client";
import { useLanguage } from "@/context/LanguageContext";
import { categoryDescFor, categoryNameFor, localField, localName, type I18nKey, type Vars } from "@/lib/i18n";

// Tiny client islands so server-rendered pages (home, category, product,
// about, contact, offline…) can show translated chrome without losing
// SSR/metadata. Product names translate via LocalName.
export function T({ k, vars }: { k: I18nKey; vars?: Vars }) {
  const { t } = useLanguage();
  return <>{t(k, vars)}</>;
}

export function CatName({
  slug, name, nameEn, nameAr,
}: { slug: string; name?: string; nameEn?: string; nameAr?: string }) {
  const { lang } = useLanguage();
  return <>{categoryNameFor(lang, { slug, name, nameEn, nameAr })}</>;
}

/** Product/category name in the selected language. */
export function LocalName({ item }: { item: { name?: string; nameEn?: string; nameAr?: string; slug?: string } }) {
  const { lang } = useLanguage();
  return <>{localName(lang, item)}</>;
}

/** description/ingredients etc. in the selected language. */
export function LocalField({ item, field }: { item: Record<string, unknown>; field: string }) {
  const { lang } = useLanguage();
  return <>{localField(lang, item, field)}</>;
}

export function CatDesc({
  slug, description, fallbackDescription,
}: { slug: string; description?: string; fallbackDescription?: string }) {
  const { lang } = useLanguage();
  return <>{categoryDescFor(lang, { slug, description }, fallbackDescription)}</>;
}
