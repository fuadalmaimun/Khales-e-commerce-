"use client";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { taka } from "@/lib/data";

export default function CartClient() {
  const { items, subtotal, updateQty, removeFromCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-6xl" aria-hidden>🛒</p>
        <h1 className="text-2xl font-extrabold text-deep mt-3">আপনার কার্ট খালি</h1>
        <p className="text-gray-600 mt-2">পছন্দের খাঁটি পণ্য কার্টে যোগ করুন।</p>
        <Link href="/" className="btn-primary mt-5">কেনাকাটা শুরু করুন</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-5">🛒 আপনার কার্ট</h1>
      <div className="space-y-3">
        {items.map((item) => (
          <article key={item.productId} className="flex gap-3 sm:gap-4 bg-white border border-mint rounded-2xl p-3 sm:p-4">
            <div className="w-20 h-20 rounded-xl bg-mint flex items-center justify-center text-4xl shrink-0 overflow-hidden">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
              ) : (item.emoji || "🫙")}
            </div>
            <div className="flex-1 min-w-0">
              <Link href={`/product/${item.slug}`} className="font-bold text-gray-800 hover:text-leaf">{item.name}</Link>
              <p className="text-leaf font-extrabold mt-0.5">{taka(item.price)}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <button aria-label="কমান" onClick={() => updateQty(item.productId, item.qty - 1)} className="w-8 h-8 rounded-full bg-mint font-bold">−</button>
                <span className="font-bold w-6 text-center">{item.qty}</span>
                <button aria-label="বাড়ান" onClick={() => updateQty(item.productId, item.qty + 1)} className="w-8 h-8 rounded-full bg-mint font-bold">+</button>
                <button onClick={() => removeFromCart(item.productId)} className="ml-2 text-red-600 text-sm font-semibold">মুছুন</button>
                <span className="ml-auto font-extrabold text-deep">{taka(item.price * item.qty)}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="bg-cream border border-mint rounded-2xl p-5 mt-6">
        <p className="flex justify-between text-lg font-bold"><span>সাবটোটাল</span><span className="text-leaf">{taka(subtotal)}</span></p>
        <p className="text-sm text-gray-500 mt-1">ডেলিভারি চার্জ চেকআউটে যোগ হবে (ঢাকায় ৳৭০, বাইরে ৳১৩০)।</p>
        <div className="flex flex-col sm:flex-row gap-3 mt-4">
          <Link href="/checkout" className="btn-primary flex-1">অর্ডার করুন →</Link>
          <Link href="/" className="btn-mustard flex-1">আরও কেনাকাটা করুন</Link>
        </div>
      </div>
    </div>
  );
}
