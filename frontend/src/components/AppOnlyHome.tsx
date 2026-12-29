"use client";
// App-only perks: rendered ONLY in installed/standalone PWA mode.
// Browser website visitors never see this section.
import { Check, Heart, History, RotateCcw, Share2, Smartphone, TicketPercent, Wifi, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { recentlyViewed, wishlistItems } from "@/lib/idb";
import { useSettings } from "@/lib/useSettings";
import type { Order, Product } from "@/lib/types";

export function isStandaloneApp() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export default function AppOnlyHome() {
  const [app, setApp] = useState(false);
  const [online, setOnline] = useState(true);
  const [recent, setRecent] = useState<Product[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const settings = useSettings();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { t } = useLanguage();

  useEffect(() => {
    if (!isStandaloneApp()) return;
    setApp(true);
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    recentlyViewed().then(setRecent).catch(() => {});
    wishlistItems().then(setWishlist).catch(() => {});
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  useEffect(() => {
    if (!app || !user) return;
    apiFetch<{ orders: Order[] }>("/orders/my")
      .then((d) => { if (d.orders?.length) setLastOrder(d.orders[0]); })
      .catch(() => {});
  }, [app, user]);

  if (!app) return null;

  const offerTitle = (settings.appOfferTitle as string) || t("app.offerTitle");
  const offerText = (settings.appOfferText as string) || t("app.offerText");
  const coupon = (settings.appOfferCoupon as string) || "KHALES10";

  async function shareApp() {
    const data = { title: t("brand.name"), text: t("app.shareText"), url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(data.url); setCopied(true); }
    } catch { /* user cancelled */ }
  }

  async function reorder() {
    if (!lastOrder) return;
    try {
      const d = await apiFetch<{ products: Product[] }>("/products");
      const byId = new Map((d.products || []).map((p) => [p._id, p]));
      let added = 0;
      for (const item of lastOrder.items || []) {
        const p = byId.get(item.productId || "") || byId.get(item.product || "");
        if (p) { addToCart(p, item.qty || 1, false); added++; }
      }
      if (added) window.location.href = "/cart";
    } catch { /* stay on page */ }
  }

  const rail = (title: string, items: Product[], Icon: typeof Heart) => items.length > 0 && (
    <div className="mt-4">
      <h3 className="font-extrabold text-deep mb-2 flex items-center gap-2"><Icon className="w-5 h-5 text-leaf" aria-hidden />{title}</h3>
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.slice(0, 8).map((p) => (
          <div key={p._id} className="w-40 sm:w-52 shrink-0 snap-start"><ProductCard product={p} /></div>
        ))}
      </div>
    </div>
  );

  return (
    <section aria-label={t("app.offerTitle")} className="max-w-7xl mx-auto px-3 sm:px-4 py-5">
      {settings.appOfferEnabled !== false && (
      <div className="bg-gradient-to-br from-deep to-leaf text-white rounded-3xl p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg sm:text-2xl font-extrabold flex-1 min-w-[200px] flex items-center gap-2">
            <Smartphone className="w-6 h-6 shrink-0" aria-hidden />{offerTitle}
          </h2>
          <span className={`text-xs font-extrabold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 ${online ? "bg-white/20" : "bg-mustard text-gray-900"}`}>
            {online ? <Wifi className="w-3.5 h-3.5" aria-hidden /> : <WifiOff className="w-3.5 h-3.5" aria-hidden />}
            {online ? t("app.online") : t("app.offlineMode")}
          </span>
        </div>
        <p className="mt-1.5 text-mint text-sm sm:text-base">{offerText}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { navigator.clipboard?.writeText(coupon).catch(() => {}); setCopied(true); }}
            className="bg-mustard text-gray-900 font-extrabold px-4 py-2 rounded-full text-sm inline-flex items-center gap-1.5">
            <TicketPercent className="w-4 h-4" aria-hidden />{t("app.copyCoupon", { code: coupon })}
          </button>
          {lastOrder && (
            <button type="button" onClick={reorder} className="bg-white text-deep font-extrabold px-4 py-2 rounded-full text-sm inline-flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" aria-hidden />{t("app.reorder")}
            </button>
          )}
          <button type="button" onClick={shareApp} className="bg-white/15 border border-white/40 font-extrabold px-4 py-2 rounded-full text-sm inline-flex items-center gap-1.5">
            <Share2 className="w-4 h-4" aria-hidden />{t("app.share")}
          </button>
          <Link href="/wishlist" className="bg-white/15 border border-white/40 font-extrabold px-4 py-2 rounded-full text-sm inline-flex items-center gap-1.5">
            <Heart className="w-4 h-4" aria-hidden />{t("app.myWishlist")}
          </Link>
          {copied && <span className="text-sm font-bold text-mustard inline-flex items-center gap-1"><Check className="w-4 h-4" aria-hidden />{t("app.copied")}</span>}
        </div>
        <p className="mt-3 text-xs text-mint">{t("app.offlineNote")}</p>
      </div>
      )}
      {rail(t("app.yourWishlist"), wishlist, Heart)}
      {rail(t("app.recentlyViewed"), recent, History)}
    </section>
  );
}
