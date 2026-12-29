"use client";
import { MessageCircle, Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { markViewed } from "@/lib/idb";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP } from "@/lib/data";
import type { Product } from "@/lib/types";

export default function ProductActions({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  useEffect(() => { markViewed(product); }, [product]);

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3">
        <span className="font-semibold">{t("common.quantity")}</span>
        <button aria-label={t("common.decrease")} onClick={() => setQty(Math.max(1, qty - 1))} className="w-10 h-10 rounded-full bg-mint flex items-center justify-center"><Minus className="w-5 h-5" aria-hidden /></button>
        <span className="font-extrabold text-lg w-8 text-center">{qty}</span>
        <button aria-label={t("common.increase")} onClick={() => setQty(Math.min(product.stock || 99, qty + 1))} className="w-10 h-10 rounded-full bg-mint flex items-center justify-center"><Plus className="w-5 h-5" aria-hidden /></button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mt-4">
        <button onClick={() => addToCart(product, qty)} disabled={product.stock < 1} className="btn-primary flex-1 flex items-center justify-center gap-2">
          <ShoppingCart className="w-5 h-5" aria-hidden />{t("common.addToCartLong")}
        </button>
        <button onClick={() => { addToCart(product, qty, false); router.push("/checkout"); }} disabled={product.stock < 1} className="btn-mustard flex-1 flex items-center justify-center gap-2">
          <Zap className="w-5 h-5" aria-hidden />{t("common.buyNowLong")}
        </button>
      </div>
      <a href={`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(t("product.whatsappText", { name: product.name }))}`}
        target="_blank" rel="noreferrer"
        className="flex items-center justify-center gap-2 mt-3 py-3 rounded-full border-2 border-[#25D366] text-deep font-bold hover:bg-mint">
        <MessageCircle className="w-5 h-5 text-[#128C4B]" aria-hidden />{t("product.whatsappOrder")}
      </a>
    </div>
  );
}
