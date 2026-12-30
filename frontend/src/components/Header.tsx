"use client";
import { Phone, Search, ShoppingCart, Truck, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { fallbackCategories, SHOP } from "@/lib/data";
import { categoryNameFor } from "@/lib/i18n";
import { useSettings } from "@/lib/useSettings";

export default function Header() {
  const { count, setDrawerOpen } = useCart();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const router = useRouter();
  const [q, setQ] = useState("");
  const settings = useSettings();
  const pathname = usePathname();
  const phone = settings.phone || SHOP.phone;

  // The admin panel has its own shell/top bar.
  if (pathname.startsWith("/admin")) return null;

  return (
    <header className="sticky top-0 z-40 bg-white shadow-sm">
      {settings.topOfferEnabled !== false && (
        <div className="bg-deep text-white text-center text-xs sm:text-sm py-1.5 px-3 flex items-center justify-center gap-1.5">
          <Truck className="w-4 h-4 shrink-0" aria-hidden />
          {settings.topOfferText ? (
            settings.topOfferLink ? (
              <Link href={settings.topOfferLink} className="hover:underline">{settings.topOfferText}</Link>
            ) : <span>{settings.topOfferText}</span>
          ) : (
            <span>{t("header.topBar", { phone })}</span>
          )}
        </div>
      )}
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:gap-5">
        <Link href="/" aria-label={t("header.homeAria")} className="shrink-0 flex items-center gap-2">
          <Image src="/images/logo-transparent.png" alt={t("header.logoAlt")} width={260} height={121} className="block h-11 sm:h-16 lg:h-20 w-auto max-w-[118px] min-[420px]:max-w-[150px] sm:max-w-none object-contain" priority />
        </Link>
        <form
          className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 flex min-w-0"
          role="search"
          onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(q)}`); }}
        >
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            placeholder={t("header.searchPlaceholder")}
            aria-label={t("header.searchAria")}
            className="flex-1 min-w-0 border-2 border-leaf rounded-s-full px-4 py-2 sm:py-2.5 outline-none focus:border-deep"
          />
          <button type="submit" aria-label={t("header.searchBtn")} className="bg-leaf text-white px-4 sm:px-6 rounded-e-full font-bold hover:bg-deep flex items-center justify-center">
            <Search className="w-5 h-5" aria-hidden />
          </button>
        </form>
        <a href={`tel:+88${phone.replace("-", "")}`} className="hidden lg:flex items-center gap-1.5 text-deep font-bold whitespace-nowrap">
          <Phone className="w-4 h-4" aria-hidden /> <span dir="ltr">{phone}</span>
        </a>
        <Link href={user ? "/profile" : "/login"} className="ms-auto sm:ms-0 text-center text-deep font-semibold whitespace-nowrap flex flex-col items-center">
          <User className="w-6 h-6" aria-hidden />
          <span className="text-[11px] sm:text-xs">{user ? user.name.split(" ")[0] : t("common.login")}</span>
        </Link>
        <button onClick={() => setDrawerOpen(true)} aria-label={t("common.openCart")} className="relative text-center text-deep font-semibold flex flex-col items-center">
          <ShoppingCart className="w-6 h-6" aria-hidden />
          <span className="text-xs hidden sm:block">{t("common.cart")}</span>
          {count > 0 && (
            <span className="absolute -top-1 -end-2 bg-mustard text-gray-900 text-xs font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">{count}</span>
          )}
        </button>
        <LanguageSwitcher />
      </div>
      <nav aria-label={t("header.categoryNav")} className="bg-deep text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 flex gap-4 sm:gap-5 overflow-x-auto whitespace-nowrap py-2.5 font-semibold text-sm sm:text-base [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Link href="/" className="hover:text-mustard">{t("common.home")}</Link>
          {fallbackCategories.map((c) => (
            <Link key={c.slug} href={`/category/${c.slug}`} className="hover:text-mustard">{categoryNameFor(lang, c)}</Link>
          ))}
          <Link href="/track-order" className="hover:text-mustard">{t("common.trackOrder")}</Link>
          <Link href="/about" className="hover:text-mustard">{t("common.about")}</Link>
          <Link href="/contact" className="hover:text-mustard">{t("common.contact")}</Link>
        </div>
      </nav>
    </header>
  );
}
