"use client";
import { CreditCard, Package, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusIcon } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import type { I18nKey } from "@/lib/i18n";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

const STATUS_KEYS: Record<string, I18nKey> = {
  pending: "status.pending", confirmed: "status.confirmed",
  processing: "status.processing", shipped: "status.shipped", out_for_delivery: "status.out_for_delivery",
  delivered: "status.delivered", cancelled: "status.cancelled",
};

export default function MyOrdersClient() {
  const { t, lang } = useLanguage();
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

  if (loading || !user) return <p className="text-center py-16 text-gray-500">{t("common.loading")}</p>;

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-5 flex items-center gap-2.5"><Package className="w-8 h-8 text-leaf" aria-hidden />{t("common.myOrders")}</h1>
      {state === "loading" && <p className="text-gray-500">{t("orders.loading")}</p>}
      {state === "error" && <p className="text-red-600 font-semibold">{t("orders.loadFailed")}</p>}
      {state === "done" && orders.length === 0 && (
        <div className="text-center py-12">
          <Package className="w-16 h-16 mx-auto text-gray-300" aria-hidden />
          <p className="text-gray-600 mt-3">{t("orders.empty")}</p>
          <Link href="/" className="btn-primary mt-4 inline-flex items-center gap-2"><ShoppingBag className="w-5 h-5" aria-hidden />{t("common.startShopping")}</Link>
        </div>
      )}
      <div className="space-y-4">
        {orders.map((o) => (
          <article key={o._id} className="bg-white border border-mint rounded-2xl p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="font-extrabold text-deep">{t("track.orderHash", { id: o.orderId || o._id })}</h2>
              <span className="font-bold text-leaf inline-flex items-center gap-1.5">
                <StatusIcon status={o.status} className="w-5 h-5" />
                {STATUS_KEYS[o.status || "pending"] ? t(STATUS_KEYS[o.status || "pending"]) : o.status}
              </span>
            </div>
            {o.createdAt && <p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleDateString(lang === "bn" ? "bn-BD" : lang === "ar" ? "ar-EG" : "en-GB")}</p>}
            <ul className="mt-2 space-y-1 text-gray-700 text-sm">
              {o.items?.map((i, idx) => (
                <li key={idx} className="flex justify-between">
                  <span>{i.name || t("common.product")} × {i.qty}</span>
                  {i.price ? <span>{taka(i.price * i.qty)}</span> : null}
                </li>
              ))}
            </ul>
            <p className="mt-3 font-extrabold text-deep flex items-center gap-3 flex-wrap">
              <span>{t("common.grandTotal")}: {taka(o.total || 0)}</span>
              <span className="text-sm font-semibold text-gray-500 inline-flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" aria-hidden />{t("orders.payment")} {o.paymentMethod === "cod" ? t("common.cod") : o.paymentMethod}
              </span>
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
