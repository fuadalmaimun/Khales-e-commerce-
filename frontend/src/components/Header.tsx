"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { fallbackCategories, SHOP } from "@/lib/data";
import { useSettings } from "@/lib/useSettings";

export default function Header() {
  const { count, setDrawerOpen } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [q, setQ] = useState("");
  const settings = useSettings();
  const phone = settings.phone || SHOP.phone;

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      <div className="bg-deep text-white text-center text-xs sm:text-sm py-1.5 px-3">
        সারাদেশে ক্যাশ অন ডেলিভারি 🚚 অর্ডার করুন: {phone}
      </div>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-5">
        <Link href="/" aria-label="খালেস প্রোডাক্ট হোম" className="shrink-0 flex items-center gap-2">
          <Image src="/images/logo-transparent.png" alt="খালেস প্রোডাক্ট লোগো — Khales Product" width={260} height={121} className="block h-11 sm:h-16 lg:h-20 w-auto max-w-[150px] sm:max-w-none object-contain" priority />
        </Link>
        <form
          className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 flex min-w-0"
          role="search"
          onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(q)}`); }}
        >
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="পণ্য খুঁজুন…"
            aria-label="পণ্য খুঁজুন"
            className="flex-1 min-w-0 border-2 border-leaf rounded-l-full px-4 py-2 sm:py-2.5 outline-none focus:border-deep"
          />
          <button type="submit" aria-label="খুঁজুন" className="bg-leaf text-white px-4 sm:px-6 rounded-r-full font-bold hover:bg-deep">🔍</button>
        </form>
        <a href={`tel:+88${phone.replace("-", "")}`} className="hidden lg:block text-deep font-bold whitespace-nowrap">
          📞 {phone}
        </a>
        <Link href={user ? "/profile" : "/login"} className="ml-auto sm:ml-0 text-center text-deep font-semibold whitespace-nowrap">
          <span className="block text-xl leading-none">👤</span>
          <span className="text-[11px] sm:text-xs">{user ? user.name.split(" ")[0] : "লগইন"}</span>
        </Link>
        <button onClick={() => setDrawerOpen(true)} aria-label="কার্ট খুলুন" className="relative text-center text-deep font-semibold">
          <span className="block text-2xl leading-none">🛒</span>
          <span className="text-xs hidden sm:block">কার্ট</span>
          {count > 0 && (
            <span className="absolute -top-1 -right-2 bg-mustard text-gray-900 text-xs font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">{count}</span>
          )}
        </button>
      </div>
      <nav aria-label="ক্যাটাগরি" className="bg-deep text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 flex gap-4 sm:gap-5 overflow-x-auto whitespace-nowrap py-2.5 font-semibold text-sm sm:text-base [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link href="/" className="hover:text-mustard">হোম</Link>
          {fallbackCategories.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="hover:text-mustard">{c.name}</Link>
          ))}
          <Link href="/track-order" className="hover:text-mustard">অর্ডার ট্র্যাক</Link>
          <Link href="/about" className="hover:text-mustard">আমাদের সম্পর্কে</Link>
          <Link href="/contact" className="hover:text-mustard">যোগাযোগ</Link>
        </div>
      </nav>
    </header>
  );
}
