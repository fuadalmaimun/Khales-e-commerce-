"use client";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

export const statusLabel: Record<string, string> = {
  pending: "⏳ অপেক্ষমাণ",
  confirmed: "✅ নিশ্চিত হয়েছে",
  processing: "📦 প্রস্তুত হচ্ছে",
  shipped: "🚚 পাঠানো হয়েছে",
  delivered: "🎉 ডেলিভারি সম্পন্ন",
  cancelled: "❌ বাতিল",
};

export default function TrackClient() {
  const [orderId, setOrderId] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function track(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setOrder(null);
    try {
      const d = await apiFetch<{ order: Order }>(
        `/orders/track?orderId=${encodeURIComponent(orderId.trim())}&phone=${encodeURIComponent(phone.trim())}`);
      setOrder(d.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "অর্ডার পাওয়া যায়নি। নম্বর দুটি মিলিয়ে দেখুন।");
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-2">অর্ডার ট্র্যাক করুন</h1>
      <p className="text-gray-600 mb-5">অর্ডার নম্বর ও অর্ডারের সময় দেওয়া মোবাইল নম্বর দিন।</p>
      <form onSubmit={track} className="bg-white border border-mint rounded-2xl p-5 space-y-4">
        <div>
          <label className="label" htmlFor="orderId">অর্ডার নম্বর *</label>
          <input id="orderId" required className="field" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="যেমন: KH123456" />
        </div>
        <div>
          <label className="label" htmlFor="phone">মোবাইল নম্বর *</label>
          <input id="phone" required inputMode="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
        </div>
        {error && <p className="text-red-600 font-semibold text-sm">{error}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? "খোঁজা হচ্ছে…" : "🔍 অর্ডার দেখুন"}</button>
      </form>

      {order && (
        <article className="bg-cream border border-mint rounded-2xl p-5 mt-6">
          <h2 className="text-xl font-extrabold text-deep">অর্ডার #{order.orderId || order._id}</h2>
          <p className="mt-2 text-lg">অবস্থা: <strong className="text-leaf">{statusLabel[order.status || "pending"] || order.status}</strong></p>
          <ul className="mt-3 space-y-1 text-gray-700">
            {order.items?.map((i, idx) => (
              <li key={idx} className="flex justify-between">
                <span>{i.name || "পণ্য"} × {i.qty}</span>
                {i.price ? <span>{taka(i.price * i.qty)}</span> : null}
              </li>
            ))}
          </ul>
          {order.total ? <p className="mt-3 font-extrabold text-deep text-lg">সর্বমোট: {taka(order.total)}</p> : null}
          {order.customer?.address && (
            <p className="text-gray-600 mt-2">📍 {order.customer.address}, {order.customer.thana}, {order.customer.district}</p>
          )}
        </article>
      )}
    </div>
  );
}
