"use client";
import { useEffect, useState } from "react";
import { statusLabel } from "@/app/track-order/TrackClient";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

const statuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export default function OrdersClient() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const d = await apiFetch<{ orders: Order[] }>("/admin/orders");
      setOrders(d.orders || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "অর্ডার লোড করা যায়নি।");
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function updateStatus(order: Order, status: string) {
    try {
      await apiFetch(`/admin/orders/${order._id}`, { method: "PUT", body: JSON.stringify({ status }) });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? { ...o, status } : o)));
      setMsg(`✅ অর্ডার #${order.orderId || order._id} — অবস্থা হালনাগাদ হয়েছে।`);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "হালনাগাদ করা যায়নি।");
    }
  }

  const shown = filter ? orders.filter((o) => o.status === filter) : orders;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-deep">📦 অর্ডার ব্যবস্থাপনা ({shown.length})</h1>
        <select aria-label="অবস্থা অনুযায়ী ফিল্টার" className="field !w-auto !py-2" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">সব অর্ডার</option>
          {statuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
        </select>
      </div>
      {msg && <p className="mb-4 bg-mint text-deep font-semibold rounded-xl px-4 py-2.5">{msg}</p>}
      {loading ? <p className="text-gray-500">লোড হচ্ছে…</p> : shown.length === 0 ? (
        <p className="text-gray-500">কোনো অর্ডার নেই।</p>
      ) : (
        <div className="space-y-4">
          {shown.map((o) => (
            <article key={o._id} className="bg-white border border-mint rounded-2xl p-5">
              <div className="flex flex-wrap justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-deep">অর্ডার #{o.orderId || o._id}</h2>
                  <p className="text-sm text-gray-600">
                    {o.customer?.name} • {o.customer?.phone}
                    {o.createdAt ? ` • ${new Date(o.createdAt).toLocaleDateString("bn-BD")}` : ""}
                  </p>
                  <p className="text-sm text-gray-600">📍 {o.customer?.address}, {o.customer?.thana}, {o.customer?.district}</p>
                  {o.customer?.note && <p className="text-sm text-gray-600">📝 {o.customer.note}</p>}
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-leaf text-lg">{taka(o.total || 0)}</p>
                  <p className="text-sm text-gray-600">পেমেন্ট: {o.paymentMethod === "cod" ? "ক্যাশ অন ডেলিভারি" : o.paymentMethod}</p>
                  <label className="label mt-2" htmlFor={`status-${o._id}`}>অবস্থা বদলান</label>
                  <select id={`status-${o._id}`} className="field !py-2" value={o.status || "pending"}
                    onChange={(e) => updateStatus(o, e.target.value)}>
                    {statuses.map((s) => <option key={s} value={s}>{statusLabel[s]}</option>)}
                  </select>
                </div>
              </div>
              <ul className="mt-3 text-sm text-gray-700 space-y-1 border-t border-mint pt-3">
                {o.items?.map((i, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{i.name || "পণ্য"} × {i.qty}</span>
                    {i.price ? <span>{taka(i.price * i.qty)}</span> : null}
                  </li>
                ))}
                {o.deliveryCharge ? <li className="flex justify-between text-gray-500"><span>ডেলিভারি চার্জ</span><span>{taka(o.deliveryCharge)}</span></li> : null}
                {o.discount ? <li className="flex justify-between text-leaf"><span>কুপন ছাড় ({o.couponCode})</span><span>-{taka(o.discount)}</span></li> : null}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
