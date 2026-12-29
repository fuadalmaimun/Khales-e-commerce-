"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { statusLabel } from "@/app/track-order/TrackClient";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

interface Stats {
  totalProducts?: number;
  totalOrders?: number;
  totalCustomers?: number;
  totalRevenue?: number;
  pendingOrders?: number;
  recentOrders?: Order[];
  [key: string]: unknown;
}

export default function DashboardClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<{ stats: Stats }>("/admin/stats")
      .then((d) => setStats(d.stats || (d as Stats)))
      .catch((err) => setError(err instanceof Error ? err.message : "স্ট্যাটস লোড করা যায়নি। ব্যাকএন্ড চালু আছে কিনা দেখুন।"));
  }, []);

  const cards = [
    { icon: "🛍️", label: "মোট পণ্য", value: stats?.totalProducts ?? "—" },
    { icon: "📦", label: "মোট অর্ডার", value: stats?.totalOrders ?? "—" },
    { icon: "⏳", label: "অপেক্ষমাণ অর্ডার", value: stats?.pendingOrders ?? "—" },
    { icon: "👥", label: "মোট ক্রেতা", value: stats?.totalCustomers ?? "—" },
    { icon: "💰", label: "মোট বিক্রি", value: stats?.totalRevenue != null ? taka(stats.totalRevenue) : "—" },
  ];

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-4">📊 ড্যাশবোর্ড</h1>
      {error && <p className="mb-4 bg-red-50 text-red-700 font-semibold rounded-xl px-4 py-2.5">{error}</p>}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-mint rounded-2xl p-4 text-center shadow-sm">
            <p className="text-3xl" aria-hidden>{c.icon}</p>
            <p className="text-2xl font-extrabold text-deep mt-1">{c.value}</p>
            <p className="text-sm text-gray-600 font-semibold">{c.label}</p>
          </div>
        ))}
      </div>

      <h2 className="text-xl font-extrabold text-deep mt-8 mb-3">সাম্প্রতিক অর্ডার</h2>
      {stats?.recentOrders?.length ? (
        <div className="overflow-x-auto bg-white border border-mint rounded-2xl">
          <table className="w-full text-sm min-w-[520px]">
            <thead>
              <tr className="bg-mint text-deep text-left">
                <th className="px-4 py-3">অর্ডার</th><th className="px-4 py-3">ক্রেতা</th>
                <th className="px-4 py-3">মোট</th><th className="px-4 py-3">অবস্থা</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map((o) => (
                <tr key={o._id} className="border-t border-mint">
                  <td className="px-4 py-3 font-semibold">#{o.orderId || o._id}</td>
                  <td className="px-4 py-3">{o.customer?.name || "—"}<br /><span className="text-gray-500">{o.customer?.phone}</span></td>
                  <td className="px-4 py-3 font-bold text-leaf">{taka(o.total || 0)}</td>
                  <td className="px-4 py-3">{statusLabel[o.status || "pending"] || o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-500">সাম্প্রতিক অর্ডার নেই। <Link href="/admin/orders" className="text-leaf font-bold underline">সব অর্ডার দেখুন</Link></p>
      )}
    </div>
  );
}
