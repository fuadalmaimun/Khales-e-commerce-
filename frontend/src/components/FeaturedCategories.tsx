"use client";
import { ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { CategoryIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";
import { categoryNameFor } from "@/lib/i18n";
import type { Category } from "@/lib/types";

// Existing banner photos per category slug (category.image from older seeds
// points at /images/categories/* which does not exist in public/).
const SLUG_IMAGE: Record<string, string> = {
  "mustard-oil": "/images/cover.jpg",
  "spice-powder": "/images/banner-spices.jpg",
  flour: "/images/products-group.jpg",
  "special-oil": "/images/banner-oils.jpg",
  combo: "/images/banner-wide.jpg",
};

function tileImage(c: Category): string {
  if (c.image && !c.image.startsWith("/images/categories/")) return c.image;
  return SLUG_IMAGE[c.slug] || "";
}

// Featured Categories: horizontal carousel of round/rounded tiles with
// prev/next arrows (swipe on mobile, arrows on desktop too).
export default function FeaturedCategories({ categories }: { categories: Category[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const { lang, dir, t } = useLanguage();

  function scrollBy(step: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    // In RTL the scroll axis is mirrored, so flip the sign.
    const sign = dir === "rtl" ? -1 : 1;
    el.scrollBy({ left: sign * step * Math.max(el.clientWidth * 0.8, 240), behavior: "smooth" });
  }

  const arrow =
    "shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-gray-200 shadow-sm text-deep flex items-center justify-center hover:bg-mint transition";

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-4 py-5" aria-label={t("home.featuredCategories")}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-lg sm:text-2xl font-extrabold text-deep leading-tight flex items-center gap-2">
          <LayoutGrid className="w-6 h-6 text-leaf shrink-0" aria-hidden />{t("home.featuredCategories")}
        </h2>
        <div className="hidden sm:flex gap-2 shrink-0">
          <button type="button" aria-label={t("home.prevCategory")} onClick={() => scrollBy(-1)} className={arrow}><ChevronLeft className="w-5 h-5 rtl:rotate-180" aria-hidden /></button>
          <button type="button" aria-label={t("home.nextCategory")} onClick={() => scrollBy(1)} className={arrow}><ChevronRight className="w-5 h-5 rtl:rotate-180" aria-hidden /></button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((c) => {
          const img = tileImage(c);
          return (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="snap-start shrink-0 w-[29%] min-w-[104px] sm:w-44 lg:w-52 bg-white border border-gray-200 rounded-3xl p-2.5 sm:p-4 text-center shadow-sm hover:shadow-md transition"
            >
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img}
                  alt={categoryNameFor(lang, c)}
                  loading="lazy"
                  className="mx-auto w-16 h-16 min-[400px]:w-20 min-[400px]:h-20 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-mint bg-mint"
                />
              ) : (
                <span className="mx-auto w-16 h-16 min-[400px]:w-20 min-[400px]:h-20 sm:w-28 sm:h-28 rounded-full bg-mint flex items-center justify-center" aria-hidden>
                  <CategoryIcon slug={c.slug} className="w-10 h-10 sm:w-14 sm:h-14 text-leaf" />
                </span>
              )}
              <span className="font-bold text-deep mt-2.5 text-sm sm:text-base leading-snug flex items-center justify-center gap-1.5">
                <CategoryIcon slug={c.slug} className="w-4 h-4 shrink-0 text-leaf" />{categoryNameFor(lang, c)}
              </span>
              {lang === "bn" && c.nameEn && <span className="text-xs text-gray-500 block mt-0.5">{c.nameEn}</span>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
