"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { fallbackCategories, SHOP } from "@/lib/data";

// Mobile bottom nav (GhorerBazar style): Home / Menu / Cart / Search / Account.
// Menu opens a sheet with all categories + help links.
export default function MobileNav() {
  const { count, setDrawerOpen } = useCart();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  const item = (active: boolean) =>
    `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? "text-leaf" : "text-gray-600"}`;

  return (
    <>
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-40" role="dialog" aria-label="মেনু">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-4/5 max-w-xs bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-mint bg-deep text-white">
              <p className="font-extrabold">☰ Menu — {SHOP.name}</p>
              <button onClick={() => setMenuOpen(false)} aria-label="মেনু বন্ধ করুন" className="text-2xl leading-none px-2">×</button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="ক্যাটাগরি মেনু">
              <Link href="/" className="block px-3 py-2.5 rounded-xl font-bold text-deep hover:bg-mint">🏠 Home — হোম</Link>
              {fallbackCategories.map((c) => (
                <Link key={c.slug} href={`/category/${c.slug}`}
                  className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">
                  {c.emoji || "🛍️"} {c.name}
                </Link>
              ))}
              <div className="border-t border-mint my-2" />
              <Link href="/track-order" className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">🚚 অর্ডার ট্র্যাক</Link>
              <Link href="/wishlist" className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">❤️ Wishlist</Link>
              <Link href="/my-orders" className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">📦 আমার অর্ডার</Link>
              <Link href="/about" className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">ℹ️ আমাদের সম্পর্কে</Link>
              <Link href="/contact" className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">📞 যোগাযোগ</Link>
              <a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noreferrer"
                className="block px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint">
                💬 WhatsApp: {SHOP.phone}
              </a>
            </nav>
          </aside>
        </div>
      )}

      <nav aria-label="মোবাইল নেভিগেশন" className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.08)] grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        <Link href="/" className={item(pathname === "/")}>
          <span className="text-xl leading-none" aria-hidden>🏠</span>Home
        </Link>
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="মেনু খুলুন"
          className={item(menuOpen || pathname.startsWith("/category"))}>
          <span className="text-xl leading-none" aria-hidden>☰</span>Menu
        </button>
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label="কার্ট খুলুন" className={`${item(false)} relative`}>
          <span className="text-xl leading-none" aria-hidden>🛒</span>Cart
          {count > 0 && (
            <span className="absolute top-1 right-1/4 bg-red-600 text-white text-[10px] font-extrabold rounded-full min-w-4 h-4 px-0.5 flex items-center justify-center">
              {count}
            </span>
          )}
        </button>
        <Link href="/search" className={item(pathname === "/search")}>
          <span className="text-xl leading-none" aria-hidden>🔍</span>Search
        </Link>
        <Link href="/profile" className={item(pathname === "/profile" || pathname === "/login")}>
          <span className="text-xl leading-none" aria-hidden>👤</span>Account
        </Link>
      </nav>
    </>
  );
}
