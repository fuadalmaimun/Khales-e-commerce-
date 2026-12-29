"use client";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { taka } from "@/lib/data";

export default function CartDrawer() {
  const { items, subtotal, drawerOpen, setDrawerOpen, updateQty, removeFromCart } = useCart();
  if (!drawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-label="শপিং কার্ট">
      <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
      <aside className="absolute right-0 top-0 h-full w-full max-w-sm bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-mint">
          <h2 className="text-lg font-bold text-deep">🛒 আপনার কার্ট</h2>
          <button onClick={() => setDrawerOpen(false)} aria-label="বন্ধ করুন" className="text-2xl leading-none px-2">×</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 && <p className="text-center text-gray-500 py-10">কার্ট খালি আছে।<br />পছন্দের পণ্য যোগ করুন।</p>}
          {items.map((item) => (
            <div key={item.productId} className="flex gap-3 border border-mint rounded-xl p-3">
              <div className="w-14 h-14 rounded-lg bg-mint flex items-center justify-center text-3xl shrink-0 overflow-hidden">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                ) : (item.emoji || "🫙")}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm leading-snug">{item.name}</p>
                <p className="text-leaf font-bold">{taka(item.price)}</p>
                <div className="flex items-center gap-2 mt-1">
                  <button aria-label="কমান" onClick={() => updateQty(item.productId, item.qty - 1)} className="w-7 h-7 rounded-full bg-mint font-bold">−</button>
                  <span className="font-bold">{item.qty}</span>
                  <button aria-label="বাড়ান" onClick={() => updateQty(item.productId, item.qty + 1)} className="w-7 h-7 rounded-full bg-mint font-bold">+</button>
                  <button onClick={() => removeFromCart(item.productId)} className="ml-auto text-red-600 text-sm">মুছুন</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="p-4 border-t border-mint space-y-3">
            <p className="flex justify-between font-bold text-lg"><span>সাবটোটাল</span><span className="text-leaf">{taka(subtotal)}</span></p>
            <Link href="/checkout" onClick={() => setDrawerOpen(false)}
              className="block text-center py-3 rounded-full bg-leaf text-white font-bold hover:bg-deep">অর্ডার করুন →</Link>
            <Link href="/cart" onClick={() => setDrawerOpen(false)}
              className="block text-center py-3 rounded-full bg-mint text-deep font-bold">কার্ট দেখুন</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
