"use client";
import { ArrowRight, Minus, Package, Plus, ShoppingBag, ShoppingCart, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP, taka } from "@/lib/data";

export default function CartClient() {
  const { items, subtotal, updateQty, removeFromCart } = useCart();
  const { t, localName } = useLanguage();

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <ShoppingCart className="w-20 h-20 mx-auto text-leaf/50" aria-hidden />
        <h1 className="text-2xl font-extrabold text-deep mt-3">{t("cart.emptyTitle")}</h1>
        <p className="text-gray-600 mt-2">{t("cart.emptyText")}</p>
        <Link href="/" className="btn-primary mt-5 inline-flex items-center gap-2"><ShoppingBag className="w-5 h-5" aria-hidden />{t("common.startShopping")}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-5 flex items-center gap-2.5"><ShoppingCart className="w-8 h-8 text-leaf" aria-hidden />{t("cart.yourCart")}</h1>
      <div className="space-y-3">
        {items.map((item) => (
          <article key={item.productId} className="flex gap-3 sm:gap-4 bg-white border border-mint rounded-2xl p-3 sm:p-4">
            <div className="w-20 h-20 rounded-xl bg-mint flex items-center justify-center text-4xl shrink-0 overflow-hidden">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={localName(item)} className="w-full h-full object-cover" />
              ) : (<Package className="w-10 h-10 text-leaf/60" aria-hidden />)}
            </div>
            <div className="flex-1 min-w-0">
              <Link href={`/product/${item.slug}`} className="font-bold text-gray-800 hover:text-leaf">{localName(item)}</Link>
              <p className="text-leaf font-extrabold mt-0.5">{taka(item.price)}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <button aria-label={t("common.decrease")} onClick={() => updateQty(item.productId, item.qty - 1)} className="w-8 h-8 rounded-full bg-mint flex items-center justify-center"><Minus className="w-4 h-4" aria-hidden /></button>
                <span className="font-bold w-6 text-center">{item.qty}</span>
                <button aria-label={t("common.increase")} onClick={() => updateQty(item.productId, item.qty + 1)} className="w-8 h-8 rounded-full bg-mint flex items-center justify-center"><Plus className="w-4 h-4" aria-hidden /></button>
                <button onClick={() => removeFromCart(item.productId)} className="ms-2 text-red-600 text-sm font-semibold flex items-center gap-1"><Trash2 className="w-4 h-4" aria-hidden />{t("common.remove")}</button>
                <span className="ms-auto font-extrabold text-deep">{taka(item.price * item.qty)}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="bg-cream border border-mint rounded-2xl p-5 mt-6">
        <p className="flex justify-between text-lg font-bold"><span>{t("common.subtotal")}</span><span className="text-leaf">{taka(subtotal)}</span></p>
        <p className="text-sm text-gray-500 mt-1">{t("cart.deliveryNote", { dhaka: taka(SHOP.deliveryDhaka), outside: taka(SHOP.deliveryOutside) })}</p>
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <Link href="/checkout" className="btn-primary flex-1 flex items-center justify-center gap-2">{t("common.orderNow")}<ArrowRight className="w-5 h-5 rtl:rotate-180" aria-hidden /></Link>
          <Link href="/" className="btn-mustard flex-1 flex items-center justify-center gap-2"><ShoppingBag className="w-5 h-5" aria-hidden />{t("common.continueShopping")}</Link>
        </div>
      </div>
    </div>
  );
}
