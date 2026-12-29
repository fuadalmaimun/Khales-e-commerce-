"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { fallbackBanners } from "@/lib/data";
import type { Banner } from "@/lib/types";

// Homepage hero carousel: auto-advance ~4s, arrows + dots, swipe on mobile,
// pause on hover/touch. Banners come from GET /banners sorted by sortOrder
// (admin-manageable in /admin/banners). Fallback order confirmed by Fuad:
// 1) banner-oils.jpg  2) cover.jpg  3) banner-spices.jpg
const fallbackSlides = fallbackBanners
  .filter((b) => !b.image.includes("banner-wide"))
  .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

export default function HeroCarousel() {
  const [slides, setSlides] = useState<Banner[]>(fallbackSlides);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    apiFetch<{ banners: Banner[] }>("/banners")
      .then((d) => {
        const list = (d.banners || [])
          .filter((b) => b.image && b.isActive !== false)
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        if (list.length) { setSlides(list); setIndex(0); }
      })
      .catch(() => { /* keep fallback slides */ });
  }, []);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, [paused, slides.length, index]);

  const go = (i: number) => setIndex(((i % slides.length) + slides.length) % slides.length);

  return (
    <section
      aria-label="প্রধান ব্যানার"
      className="relative overflow-hidden select-none max-w-7xl mx-auto sm:rounded-b-3xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { setPaused(true); touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        setTimeout(() => setPaused(false), 2500);
        if (start == null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      }}
    >
      <div className="flex transition-transform duration-700 ease-in-out" style={{ transform: `translateX(-${index * 100}%)` }}>
        {slides.map((s, i) => (
          <Link key={`${s.image}-${i}`} href={s.link || "/"} className="w-full shrink-0"
            aria-hidden={i !== index} tabIndex={i === index ? 0 : -1} draggable={false}>
            {s.image.startsWith("/") ? (
              <Image src={s.image} alt={s.title || "খালেস প্রোডাক্ট ব্যানার"} width={1600} height={600}
                priority={i === 0} className="w-full aspect-[2/1] sm:aspect-auto sm:h-[300px] lg:h-[380px] object-cover object-center pointer-events-none" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.image} alt={s.title || "খালেস প্রোডাক্ট ব্যানার"}
                className="w-full aspect-[2/1] sm:aspect-auto sm:h-[300px] lg:h-[380px] object-cover object-center pointer-events-none" />
            )}
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
            {slides.map((s, i) => (
              <button key={`${s.image}-dot-${i}`} onClick={() => go(i)} aria-label={`ব্যানার ${i + 1} দেখুন`}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-mustard" : "w-2.5 bg-white/80"}`} />
            ))}
          </div>
          <button onClick={() => go(index - 1)} aria-label="আগের ব্যানার"
            className="absolute left-1.5 sm:left-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/35 text-white text-xl flex items-center justify-center">‹</button>
          <button onClick={() => go(index + 1)} aria-label="পরের ব্যানার"
            className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/35 text-white text-xl flex items-center justify-center">›</button>
        </>
      )}
    </section>
  );
}
