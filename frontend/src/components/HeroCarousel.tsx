"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { fallbackBanners } from "@/lib/data";
import { bannerBoxStyle, bannerIn, type Banner } from "@/lib/types";
import BannerPicture from "@/components/BannerPicture";
import { useSettings } from "@/lib/useSettings";

// Homepage hero banners — Fuad 30 Dec exact spec:
// max-width 1220px centred, 20px gap + equal 20px spacing, 16px radius,
// EVERY banner box same aspect ratio 2/1, object-fit: contain so text/
// logo/product never crops and never stretches, clean white behind.
// Slider shows one full banner at a time, smooth 700ms transition.
// Optional tablet/mobile uploads via <picture>, fallback main image.
// Best uploads: desktop 1600x800, tablet 1400x700, mobile 1200x600.
const fallbackSlides = fallbackBanners
  .filter((b) => bannerIn(b, "hero") || (!b.placement && !b.placements?.length && !b.image.includes("banner-wide")))
  .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

const fallbackRight = fallbackBanners.find((b) => bannerIn(b, "hero-right"));

export default function HeroCarousel() {
  const { t } = useLanguage();
  const settings = useSettings();
  const [slides, setSlides] = useState<Banner[]>(fallbackSlides);
  const [right, setRight] = useState<Banner | undefined>(fallbackRight);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startX = useRef<number | null>(null);
  const movedRef = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    apiFetch<{ banners: Banner[] }>("/banners")
      .then((d) => {
        const list = (d.banners || [])
          .filter((b) => b.image && b.isActive !== false &&
            (bannerIn(b, "hero") || (!b.placement && !b.placements?.length && !b.image.includes("banner-wide"))))
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        if (list.length) { setSlides(list); setIndex(0); }
        const r = (d.banners || []).filter((b) => b.image && b.isActive !== false && bannerIn(b, "hero-right"))
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))[0];
        if (r) setRight(r);
      })
      .catch(() => { /* keep fallback slides */ });
  }, []);

  useEffect(() => {
    if (paused || dragging || slides.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % slides.length), 4000);
    return () => clearInterval(t);
  }, [paused, dragging, slides.length, index]);

  const go = (i: number) => setIndex(((i % slides.length) + slides.length) % slides.length);

  const pauseThenResume = () => {
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), 3000);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return; // left button only
    startX.current = e.clientX;
    movedRef.current = false;
    setDragging(true);
    setDragX(0);
    setPaused(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (startX.current == null) return;
    const dx = e.clientX - startX.current;
    if (Math.abs(dx) > 6) movedRef.current = true;
    setDragX(dx);
  };
  const endDrag = () => {
    if (startX.current == null) return;
    const dx = dragX;
    startX.current = null;
    setDragging(false);
    setDragX(0);
    if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1)); // snap threshold
    pauseThenResume();
  };

  if (settings.heroEnabled === false) return null;
  return (
    <div className="mx-auto w-full max-w-[1220px] px-5 pt-5 grid lg:grid-cols-2 gap-5 items-start">
    <section
      dir="ltr"
      aria-label={t("hero.aria")}
      style={bannerBoxStyle(slides[index] || slides[0], "hero")}
      className="group relative overflow-hidden select-none rounded-[16px] bg-white cursor-grab active:cursor-grabbing touch-pan-y min-w-0 w-full transition-[aspect-ratio] duration-700"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { if (!dragging) setPaused(false); }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className={`flex ${dragging ? "" : "transition-transform duration-700 ease-in-out"}`}
        style={{ transform: `translateX(calc(-${index * 100}% + ${dragX}px))` }}
      >
        {slides.map((s, i) => (
          <Link key={`${s.image}-${i}`} href={s.link || "/"} className="relative w-full shrink-0 block overflow-hidden"
            aria-hidden={i !== index} tabIndex={i === index ? 0 : -1} draggable={false}
            onClick={(e) => { if (movedRef.current) e.preventDefault(); }}>
            <span className="relative block w-full h-full bg-white" style={bannerBoxStyle(s, "hero")}>
              <BannerPicture banner={s} alt={s.title || t("hero.bannerAlt")}
                loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} />
            </span>
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {slides.map((s, i) => (
              <button key={`${s.image}-dot-${i}`} onClick={() => go(i)} aria-label={t("hero.viewBanner", { n: i + 1 })}
                onPointerDown={(e) => e.stopPropagation()}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-mustard" : "w-2.5 bg-white/80"}`} />
            ))}
          </div>
          <button onClick={() => go(index - 1)} aria-label={t("hero.prev")}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute left-1.5 sm:left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-11 rounded bg-white text-deep shadow flex items-center justify-center opacity-0 pointer-events-none transition-opacity duration-200 group-hover:opacity-100 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto"><ChevronLeft className="w-5 h-5" aria-hidden /></button>
          <button onClick={() => go(index + 1)} aria-label={t("hero.next")}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-11 rounded bg-white text-deep shadow flex items-center justify-center opacity-0 pointer-events-none transition-opacity duration-200 group-hover:opacity-100 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto"><ChevronRight className="w-5 h-5" aria-hidden /></button>
        </>
      )}
    </section>
    {right && (
      <Link href={right.link || "/"} style={bannerBoxStyle(right, "hero-right")} className="relative block overflow-hidden rounded-[16px] bg-white w-full" aria-label={right.title || t("hero.bannerAlt")}>
        <BannerPicture banner={right} alt={right.title || t("hero.bannerAlt")} loading="eager" fetchPriority="high" />
      </Link>
    )}
    </div>
  );
}
