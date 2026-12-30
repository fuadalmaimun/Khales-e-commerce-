"use client";
import { ArrowRight, Minus, Package, Plus, ShoppingBag, ShoppingCart, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { taka } from "@/lib/data";

export default function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, updateQty, removeFromCart } = useCart();
  const { t, localName } = useLanguage();
  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label={t("cart.drawerAria")}>
      <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
      <aside className="absolute end-0 top-0 h-full w-full max-w-sm bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-mint">
          <h2 className="text-lg font-bold text-deep flex items-center gap-2"><ShoppingCart className="w-5 h-5" aria-hidden />{t("cart.yourCart")}</h2>
          <button onClick={() => setDrawerOpen(false)} aria-label={t("common.close")} className="p-1"><X className="w-6 h-6" aria-hidden /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 && (
            <div className="text-center text-gray-500 py-10">
              <ShoppingCart className="w-14 h-14 mx-auto text-gray-300" aria-hidden />
              <p className="mt-3">{t("cart.drawerEmpty")}</p>
            </div>
          )}
          {items.map((item) => (
            <div key={item.productId} className="flex gap-3 border border-mint rounded-xl p-3">
              <div className="w-14 h-14 rounded-lg bg-mint flex items-center justify-center text-3xl shrink-0 overflow-hidden">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={localName(item)} className="w-full h-full object-cover" />
                 ) : (<Package className="w-7 h-7 text-leaf/60" aria-hidden />)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm leading-snug">{localName(item)}</p>
                <p className="text-leaf font-bold">{taka(item.price)}</p>
                <div className="flex items-center gap-2 mt-1">
                  <button aria-label={t("common.decrease")} onClick={() => updateQty(item.productId, item.qty - 1)} className="w-7 h-7 rounded-full bg-mint flex items-center justify-center"><Minus className="w-4 h-4" aria-hidden /></button>
                  <span className="font-bold">{item.qty}</span>
                  <button aria-label={t("common.increase")} onClick={() => updateQty(item.productId, item.qty + 1)} className="w-7 h-7 rounded-full bg-mint flex items-center justify-center"><Plus className="w-4 h-4" aria-hidden /></button>
                  <button onClick={() => removeFromCart(item.productId)} className="ms-auto text-red-600 text-sm flex items-center gap-1"><Trash2 className="w-4 h-4" aria-hidden />{t("common.remove")}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="p-4 border-t border-mint space-y-3">
            <p className="flex justify-between font-bold text-lg"><span>{t("common.subtotal")}</span><span className="text-leaf">{taka(subtotal)}</span></p>
            <Link href="/checkout" onClick={() => setDrawerOpen(false)}
              className="flex items-center justify-center gap-2 py-3 rounded-full bg-leaf text-white font-bold hover:bg-deep">{t("common.orderNow")}<ArrowRight className="w-5 h-5 rtl:rotate-180" aria-hidden /></Link>
            <Link href="/cart" onClick={() => setDrawerOpen(false)}
              className="flex items-center justify-center gap-2 py-3 rounded-full bg-mint text-deep font-bold"><ShoppingBag className="w-5 h-5" aria-hidden />{t("common.viewCart")}</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
