"use client";
// App-only perks: rendered ONLY in installed/standalone PWA mode.
// Browser website visitors never see this section.
import { Heart, History } from "lucide-react";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useLanguage } from "@/context/LanguageContext";
import { recentlyViewed, wishlistItems } from "@/lib/idb";
import type { Product } from "@/lib/types";

export function isStandaloneApp() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export default function AppOnlyHome() {
  const [app, setApp] = useState(false);
  const [recent, setRecent] = useState<Product[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const { t } = useLanguage();

  useEffect(() => {
    if (!isStandaloneApp()) return;
    setApp(true);
    recentlyViewed().then(setRecent).catch(() => {});
    wishlistItems().then(setWishlist).catch(() => {});
  }, []);


  if (!app) return null;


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

  if (!wishlist.length && !recent.length) return null;
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-4 py-5">
      {rail(t("app.yourWishlist"), wishlist, Heart)}
      {rail(t("app.recentlyViewed"), recent, History)}
    </section>
  );
}
