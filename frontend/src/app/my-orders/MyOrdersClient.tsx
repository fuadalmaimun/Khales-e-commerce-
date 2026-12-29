"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { statusLabel } from "@/app/track-order/TrackClient";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

export default function MyOrdersClient() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [state, setState] = useState<"loading" | "done" | "error">("loading");

  useEffect(() => {
    if (!loading && !user) router.push("/login?next=/my-orders");
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ orders: Order[] }>("/orders/my")
      .then((d) => { setOrders(d.orders || []); setState("done"); })
      .catch(() => setState("error"));
  }, [user]);

  if (loading || !user) return <p className="text-center py-16 text-gray-500">লোড হচ্ছে…</p>;

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-5">📦 আমার অর্ডার</h1>
      {state === "loading" && <p className="text-gray-500">অর্ডার লোড হচ্ছে…</p>}
      {state === "error" && <p className="text-red-600 font-semibold">অর্ডার লোড করা যায়নি। পরে আবার চেষ্টা করুন।</p>}
      {state === "done" && orders.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600">এখনো কোনো অর্ডার করেননি।</p>
          <Link href="/" className="btn-primary mt-4">কেনাকাটা শুরু করুন</Link>
        </div>
      )}
      <div className="space-y-4">
        {orders.map((o) => (
          <article key={o._id} className="bg-white border border-mint rounded-2xl p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="font-extrabold text-deep">অর্ডার #{o.orderId || o._id}</h2>
              <span className="font-bold text-leaf">{statusLabel[o.status || "pending"] || o.status}</span>
            </div>
            {o.createdAt && <p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleDateString("bn-BD")}</p>}
            <ul className="mt-2 space-y-1 text-gray-700 text-sm">
              {o.items?.map((i, idx) => (
                <li key={idx} className="flex justify-between">
                  <span>{i.name || "পণ্য"} × {i.qty}</span>
                  {i.price ? <span>{taka(i.price * i.qty)}</span> : null}
                </li>
              ))}
            </ul>
            <p className="mt-3 font-extrabold text-deep">
              সর্বমোট: {taka(o.total || 0)}
              <span className="ml-3 text-sm font-semibold text-gray-500">
                পেমেন্ট: {o.paymentMethod === "cod" ? "ক্যাশ অন ডেলিভারি" : o.paymentMethod}
              </span>
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
