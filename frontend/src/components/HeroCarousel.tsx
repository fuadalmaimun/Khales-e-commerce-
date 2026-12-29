"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { fallbackBanners } from "@/lib/data";
import type { Banner } from "@/lib/types";

// Homepage hero carousel.
// - Banner size FIXED per breakpoint with object-contain so the WHOLE banner
//   (all text) is always visible, never cropped / pushed up:
//   mobile h-[230px], tablet sm:h-[340px], laptop lg:h-[430px], xl:h-[470px].
//   A blurred copy of the same image fills the sides behind it.
// - Drag: mouse left-button click-drag + touch swipe, threshold 50px,
//   snap next/prev, live follow while dragging, click suppressed after drag.
// - Arrows + dots, autoplay 4s, pause on hover/drag, resume after.
const fallbackSlides = fallbackBanners
  .filter((b) => !b.image.includes("banner-wide"))
  .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

export default function HeroCarousel() {
  const [slides, setSlides] = useState<Banner[]>(fallbackSlides);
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
          .filter((b) => b.image && b.isActive !== false)
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        if (list.length) { setSlides(list); setIndex(0); }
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

  return (
    <section
      aria-label="প্রধান ব্যানার"
      className="relative overflow-hidden select-none max-w-7xl mx-auto sm:rounded-b-3xl bg-deep cursor-grab active:cursor-grabbing touch-pan-y"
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
            <img src={s.image} alt={s.title || "খালেস প্রোডাক্ট ব্যানার"} draggable={false}
              className="relative w-full h-[230px] sm:h-[340px] lg:h-[430px] xl:h-[470px] object-contain object-center pointer-events-none" />
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {slides.map((s, i) => (
              <button key={`${s.image}-dot-${i}`} onClick={() => go(i)} aria-label={`ব্যানার ${i + 1} দেখুন`}
                onPointerDown={(e) => e.stopPropagation()}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-8 bg-mustard" : "w-2.5 bg-white/80"}`} />
            ))}
          </div>
          <button onClick={() => go(index - 1)} aria-label="আগের ব্যানার"
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute left-1.5 sm:left-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/35 text-white text-xl flex items-center justify-center">‹</button>
          <button onClick={() => go(index + 1)} aria-label="পরের ব্যানার"
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-black/35 text-white text-xl flex items-center justify-center">›</button>
        </>
      )}
    </section>
  );
}
