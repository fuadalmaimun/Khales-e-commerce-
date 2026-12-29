"use client";
import Link from "next/link";
import { useRef } from "react";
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

  function scrollBy(dir: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 240), behavior: "smooth" });
  }

  const arrow =
    "shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white border border-gray-200 shadow-sm text-deep text-lg font-extrabold flex items-center justify-center hover:bg-mint transition";

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-4 py-5" aria-label="Featured Categories">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-lg sm:text-2xl font-extrabold text-deep leading-tight">
          Featured Categories{" "}
          <span className="text-sm sm:text-base font-bold text-leaf">ক্যাটাগরি অনুযায়ী কিনুন</span>
        </h2>
        <div className="hidden sm:flex gap-2 shrink-0">
          <button type="button" aria-label="আগের ক্যাটাগরি" onClick={() => scrollBy(-1)} className={arrow}>‹</button>
          <button type="button" aria-label="পরের ক্যাটাগরি" onClick={() => scrollBy(1)} className={arrow}>›</button>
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
                  alt={c.name}
                  loading="lazy"
                  className="mx-auto w-16 h-16 min-[400px]:w-20 min-[400px]:h-20 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-mint bg-mint"
                />
              ) : (
                <span className="mx-auto w-16 h-16 min-[400px]:w-20 min-[400px]:h-20 sm:w-28 sm:h-28 rounded-full bg-mint flex items-center justify-center text-4xl sm:text-5xl" aria-hidden>
                  {c.emoji || "🛍️"}
                </span>
              )}
              <span className="font-bold text-deep block mt-2.5 text-sm sm:text-base leading-snug">{c.name}</span>
              {c.nameEn && <span className="text-xs text-gray-500 block mt-0.5">{c.nameEn}</span>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
