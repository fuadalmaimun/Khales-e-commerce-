"use client";
import { MapPin, PackageSearch } from "lucide-react";
import { useState } from "react";
import { StatusIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";
import type { I18nKey } from "@/lib/i18n";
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

const STATUS_KEYS: Record<string, I18nKey> = {
  pending: "status.pending", confirmed: "status.confirmed",
  processing: "status.processing", shipped: "status.shipped", out_for_delivery: "status.out_for_delivery",
  delivered: "status.delivered", cancelled: "status.cancelled",
};

export default function TrackClient() {
  const { t } = useLanguage();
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
      setError(err instanceof Error ? err.message : t("track.notFound"));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-2 flex items-center gap-2.5"><PackageSearch className="w-8 h-8 text-leaf" aria-hidden />{t("track.title")}</h1>
      <p className="text-gray-600 mb-5">{t("track.intro")}</p>
      <form onSubmit={track} className="bg-white border border-mint rounded-2xl p-5 space-y-4">
        <div>
          <label className="label" htmlFor="orderId">{t("track.orderNumber")}</label>
          <input id="orderId" required className="field" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder={t("track.orderNumberPlaceholder")} />
        </div>
        <div>
          <label className="label" htmlFor="phone">{t("common.mobile")}</label>
          <input id="phone" required inputMode="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
        </div>
        {error && <p className="text-red-600 font-semibold text-sm">{error}</p>}
        <button disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2"><PackageSearch className="w-5 h-5" aria-hidden />{busy ? t("track.searching") : t("track.viewOrder")}</button>
      </form>

      {order && (
        <article className="bg-cream border border-mint rounded-2xl p-5 mt-6">
          <h2 className="text-xl font-extrabold text-deep">{t("track.orderHash", { id: order.orderId || order._id })}</h2>
          <p className="mt-2 text-lg flex items-center gap-2 flex-wrap">{t("track.status")}
            <strong className="text-leaf inline-flex items-center gap-1.5">
              <StatusIcon status={order.status} className="w-5 h-5" />
              {STATUS_KEYS[order.status || "pending"] ? t(STATUS_KEYS[order.status || "pending"]) : order.status}
            </strong>
          </p>
          <ul className="mt-3 space-y-1 text-gray-700">
            {order.items?.map((i, idx) => (
              <li key={idx} className="flex justify-between">
                <span>{i.name || t("common.product")} × {i.qty}</span>
                {i.price ? <span>{taka(i.price * i.qty)}</span> : null}
              </li>
            ))}
          </ul>
          {order.total ? <p className="mt-3 font-extrabold text-deep text-lg">{t("common.grandTotal")}: {taka(order.total)}</p> : null}
          {order.customer?.address && (
            <p className="text-gray-600 mt-2 flex items-center gap-1.5"><MapPin className="w-4 h-4 shrink-0 text-leaf" aria-hidden />{order.customer.address}, {order.customer.thana}, {order.customer.district}</p>
          )}
        </article>
      )}
    </div>
  );
}
