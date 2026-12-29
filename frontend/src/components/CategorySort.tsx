"use client";
import { ArrowUpDown } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { I18nKey } from "@/lib/i18n";

const OPTIONS: { value: string; label: I18nKey }[] = [
  { value: "", label: "category.sortDefault" },
  { value: "price-asc", label: "category.sortPriceAsc" },
  { value: "price-desc", label: "category.sortPriceDesc" },
  { value: "rating", label: "category.sortRating" },
];

export default function CategorySort({ sort }: { sort?: string }) {
  const { t } = useLanguage();
  return (
    <form method="get" className="flex items-center gap-2">
      <label htmlFor="sort" className="text-sm font-semibold flex items-center gap-1">
        <ArrowUpDown className="w-4 h-4 text-leaf" aria-hidden />{t("category.sort")}
      </label>
      <select id="sort" name="sort" defaultValue={sort || ""} className="field !w-auto !py-2">
        {OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
      </select>
      <button type="submit" className="bg-leaf text-white font-bold px-4 py-2 rounded-full hover:bg-deep">
        {t("category.view")}
      </button>
    </form>
  );
}
