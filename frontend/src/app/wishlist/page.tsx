"use client";
import { Heart, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useLanguage } from "@/context/LanguageContext";
import { wishlistItems } from "@/lib/idb";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const [items, setItems] = useState<Product[] | null>(null);
  const { t } = useLanguage();
  useEffect(() => { wishlistItems().then(setItems).catch(() => setItems([])); }, []);
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-4 flex items-center gap-2.5"><Heart className="w-8 h-8 text-red-600 fill-red-600" aria-hidden />{t("wishlist.title")}</h1>
      {items === null ? (
        <p className="text-gray-500">{t("common.loading")}</p>
      ) : items.length === 0 ? (
        <div className="text-center py-14">
          <Heart className="w-16 h-16 mx-auto text-gray-300" aria-hidden />
          <p className="text-gray-500 my-4">{t("wishlist.empty")}</p>
          <Link href="/search" className="btn-primary inline-flex items-center gap-2"><Search className="w-5 h-5" aria-hidden />{t("common.viewProducts")}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
          {items.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
