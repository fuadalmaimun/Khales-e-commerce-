"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { fallbackBanners } from "@/lib/data";
import type { Banner } from "@/lib/types";
import { useSettings } from "@/lib/useSettings";

// Homepage hero carousel.
// - Banner size FIXED per breakpoint with object-contain so the WHOLE banner
//   (all text) is always visible, never cropped / pushed up:
//   mobile h-[230px], tablet sm:h-[340px], laptop lg:h-[430px], xl:h-[470px].
//   A blurred copy of the same image fills the sides behind it.
// - Drag: mouse left-button click-drag + touch swipe, threshold 50px,
//   snap next/prev, live follow while dragging, click suppressed after drag.
// - Arrows + dots, autoplay 4s, pause on hover/drag, resume after.
const fallbackSlides = fallbackBanners
  .filter((b) => b.placement === "hero" || (!b.placement && !b.image.includes("banner-wide")))
  .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

const fallbackRight = fallbackBanners.find((b) => b.placement === "hero-right");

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
            (b.placement === "hero" || (!b.placement && !b.image.includes("banner-wide"))))
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        if (list.length) { setSlides(list); setIndex(0); }
        const r = (d.banners || []).filter((b) => b.image && b.isActive !== false && b.placement === "hero-right")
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
    <div className="max-w-7xl mx-auto lg:px-4 lg:pt-4 grid lg:grid-cols-[2.3fr_1fr] gap-3 lg:gap-4 items-stretch">
    <section
      dir="ltr"
      aria-label={t("hero.aria")}
      className="group relative overflow-hidden select-none lg:rounded-3xl bg-deep cursor-grab active:cursor-grabbing touch-pan-y min-w-0"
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
            {/* blurred fill so contain never leaves empty bars */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt="" aria-hidden draggable={false}
              className="absolute inset-0 w-full h-full object-cover object-center scale-110 blur-xl opacity-60 pointer-events-none" />
            {/* whole banner visible, text never cropped */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={s.title || t("hero.bannerAlt")} draggable={false} loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} decoding="async"
              className="relative w-full h-[190px] sm:h-[270px] lg:h-[330px] xl:h-[360px] object-contain object-center pointer-events-none" />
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
      <Link href={right.link || "/"} className="relative block overflow-hidden mx-3 sm:mx-4 lg:mx-0 rounded-3xl bg-deep min-h-[160px] lg:min-h-0" aria-label={right.title || t("hero.bannerAlt")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={right.image} alt={right.title || t("hero.bannerAlt")} loading="eager" fetchPriority="high" decoding="async"
          className="absolute inset-0 w-full h-full object-cover object-center" />
      </Link>
    )}
    </div>
  );
}
