"use client";
import { useEffect, useMemo, useState } from "react";
import { MapPin, Phone, RefreshCw, Search, StickyNote, User } from "lucide-react";
import {
  EmptyState,
  Notice,
  ORDER_STATUSES,
  PageHeader,
  StatusBadge,
  adminBtnGhost,
  adminInput,
  adminLabel,
  formatDate,
  statusText,
} from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

type AdminOrder = Order & { paymentStatus?: string };

const paymentText: Record<string, string> = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  nagad: "Nagad",
};

export default function OrdersClient() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<"success" | "error">("success");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const d = await apiFetch<{ orders: AdminOrder[] }>("/admin/orders");
      setOrders(d.orders || []);
    } catch (err) {
      setMsgTone("error");
      setMsg(err instanceof Error ? err.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    // Arriving from global search: /admin/orders?q=KH-1001
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function updateStatus(order: AdminOrder, status: string) {
    try {
      await apiFetch(`/admin/orders/${order._id}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      setOrders((prev) => prev.map((o) => (o._id === order._id ? { ...o, status } : o)));
      setMsgTone("success");
      setMsg(
        `Order #${order.orderId || order._id} is now “${statusText[status] || status}”.`
      );
    } catch (err) {
      setMsgTone("error");
      setMsg(err instanceof Error ? err.message : "Could not update the order status.");
    }
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const o of orders) c[o.status || "pending"] = (c[o.status || "pending"] || 0) + 1;
    return c;
  }, [orders]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter && (o.status || "pending") !== filter) return false;
      if (!q) return true;
      return [o.orderId, o.customer?.name, o.customer?.phone, o.customer?.district]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [orders, filter, search]);

  const chip = (value: string, label: string, count: number) => (
    <button
      key={value || "all"}
      type="button"
      onClick={() => setFilter(value)}
      aria-pressed={filter === value}
      className={`rounded-full px-3.5 py-2 text-sm font-bold transition ${
        filter === value
          ? "bg-slate-900 text-white"
          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
      }`}
    >
      {label} <span className={filter === value ? "text-amber-400" : "text-slate-400"}>{count}</span>
    </button>
  );

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle="See every order and change its status. Cancelling an order returns its stock."
        action={
          <button type="button" onClick={load} disabled={loading} className={adminBtnGhost}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </button>
        }
      />
      {msg && <Notice tone={msgTone}>{msg}</Notice>}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {chip("", "All Orders", orders.length)}
        {ORDER_STATUSES.map((s) => chip(s, statusText[s], counts[s] || 0))}
        <div className="relative ml-auto">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, name, phone…"
            aria-label="Search orders"
            className={`${adminInput} !w-60 !py-2 pl-9`}
          />
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center font-semibold text-slate-500">Loading orders…</p>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <EmptyState>
            {orders.length === 0
              ? "No orders yet. New orders will show here."
              : "No orders match this filter."}
          </EmptyState>
        </div>
      ) : (
        <div className="space-y-4">
          {shown.map((o) => (
            <article
              key={o._id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="flex flex-wrap items-center gap-2 font-extrabold text-slate-900">
                    Order #{o.orderId || o._id}
                    <StatusBadge status={o.status} />
                  </h2>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-4 w-4 text-slate-400" aria-hidden />
                      {o.customer?.name || "—"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-4 w-4 text-slate-400" aria-hidden />
                      {o.customer?.phone || "—"}
                    </span>
                    <span>{formatDate(o.createdAt)}</span>
                  </p>
                  <p className="mt-1 flex items-start gap-1 text-sm text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                    {[o.customer?.address, o.customer?.thana, o.customer?.district]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  {o.customer?.note && (
                    <p className="mt-1 flex items-start gap-1 text-sm text-slate-600">
                      <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                      {o.customer.note}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xl font-extrabold text-slate-900">{taka(o.total || 0)}</p>
                  <p className="text-sm text-slate-500">
                    {paymentText[o.paymentMethod || "cod"] || o.paymentMethod}
                    {o.paymentStatus ? ` · ${o.paymentStatus}` : ""}
                  </p>
                  <label className={`${adminLabel} mt-3 text-left`} htmlFor={`status-${o._id}`}>
                    Change status
                  </label>
                  <select
                    id={`status-${o._id}`}
                    className={`${adminInput} !w-auto !py-2 font-semibold`}
                    value={o.status || "pending"}
                    onChange={(e) => updateStatus(o, e.target.value)}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusText[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-sm text-slate-700">
                {o.items?.map((i, idx) => (
                  <li key={idx} className="flex justify-between gap-3">
                    <span>
                      {i.name || "Product"} × {i.qty}
                    </span>
                    {i.price ? <span className="font-semibold">{taka(i.price * i.qty)}</span> : null}
                  </li>
                ))}
                {o.deliveryCharge ? (
                  <li className="flex justify-between gap-3 text-slate-500">
                    <span>Delivery charge</span>
                    <span>{taka(o.deliveryCharge)}</span>
                  </li>
                ) : null}
                {o.discount ? (
                  <li className="flex justify-between gap-3 font-semibold text-emerald-700">
                    <span>Coupon discount ({o.couponCode})</span>
                    <span>-{taka(o.discount)}</span>
                  </li>
                ) : null}
              </ul>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
