"use client";
import {
  Heart, Home, Info, Menu, MessageCircle, Package, Phone, Search,
  ShoppingCart, Truck, User, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/icons";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { fallbackCategories, SHOP } from "@/lib/data";
import { categoryNameFor } from "@/lib/i18n";

// Mobile bottom nav: Home / Menu / Cart / Search / Account.
// Menu opens a sheet with all categories + help links + language switcher.
export default function MobileNav() {
  const { count, setDrawerOpen } = useCart();
  const { lang, t } = useLanguage();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  const item = (active: boolean) =>
    `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? "text-leaf" : "text-gray-600"}`;
  const sheetLink = "flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold text-gray-800 hover:bg-mint";
  const sheetIcon = "w-5 h-5 shrink-0 text-deep";

  return (
    <>
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-40" role="dialog" aria-label={t("mobile.menuAria")}>
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute start-0 top-0 h-full w-4/5 max-w-xs bg-white shadow-xl flex flex-col">
            <div className="flex items-center justify-between gap-2 p-4 border-b border-mint bg-deep text-white">
              <p className="font-extrabold flex items-center gap-2 min-w-0">
                <Menu className="w-5 h-5 shrink-0" aria-hidden />
                <span className="truncate">{t("common.menu")} — {t("brand.name")}</span>
              </p>
              <button onClick={() => setMenuOpen(false)} aria-label={t("common.closeMenu")} className="p-1 shrink-0">
                <X className="w-6 h-6" aria-hidden />
              </button>
            </div>
            <div className="px-3 pt-3">
              <LanguageSwitcher />
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label={t("mobile.categoryMenu")}>
              <Link href="/" className={`${sheetLink} font-bold text-deep`}>
                <Home className={sheetIcon} aria-hidden />{t("common.home")}
              </Link>
              {fallbackCategories.map((c) => (
                <Link key={c.slug} href={`/category/${c.slug}`} className={sheetLink}>
                  <CategoryIcon slug={c.slug} className={sheetIcon} /> {categoryNameFor(lang, c)}
                </Link>
              ))}
              <div className="border-t border-mint my-2" />
              <Link href="/track-order" className={sheetLink}><Truck className={sheetIcon} aria-hidden />{t("common.trackOrder")}</Link>
              <Link href="/wishlist" className={sheetLink}><Heart className={sheetIcon} aria-hidden />{t("common.wishlist")}</Link>
              <Link href="/my-orders" className={sheetLink}><Package className={sheetIcon} aria-hidden />{t("common.myOrders")}</Link>
              <Link href="/about" className={sheetLink}><Info className={sheetIcon} aria-hidden />{t("common.about")}</Link>
              <Link href="/contact" className={sheetLink}><Phone className={sheetIcon} aria-hidden />{t("common.contact")}</Link>
              <a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noreferrer" className={sheetLink}>
                <MessageCircle className={sheetIcon} aria-hidden />WhatsApp: <span dir="ltr">{SHOP.phone}</span>
              </a>
            </nav>
          </aside>
        </div>
      )}

      <nav aria-label={t("mobile.navAria")} className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.08)] grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">
        <Link href="/" className={item(pathname === "/")}>
          <Home className="w-6 h-6" aria-hidden />{t("common.home")}
        </Link>
        <button type="button" onClick={() => setMenuOpen(true)} aria-label={t("common.openMenu")}
          className={item(menuOpen || pathname.startsWith("/category"))}>
          <Menu className="w-6 h-6" aria-hidden />{t("common.menu")}
        </button>
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label={t("common.openCart")} className={`${item(false)} relative`}>
          <ShoppingCart className="w-6 h-6" aria-hidden />{t("common.cartNav")}
          {count > 0 && (
            <span className="absolute top-1 end-1/4 bg-red-600 text-white text-[10px] font-extrabold rounded-full min-w-4 h-4 px-0.5 flex items-center justify-center">
              {count}
            </span>
          )}
        </button>
        <Link href="/search" className={item(pathname === "/search")}>
          <Search className="w-6 h-6" aria-hidden />{t("common.search")}
        </Link>
        <Link href="/profile" className={item(pathname === "/profile" || pathname === "/login")}>
          <User className="w-6 h-6" aria-hidden />{t("common.account")}
        </Link>
      </nav>
    </>
  );
}
