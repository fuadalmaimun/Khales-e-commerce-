"use client";
import { Banknote, CheckCircle2, ClipboardList, ShoppingBag, ShoppingCart, Smartphone, TicketPercent, Truck, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { linkPushPhone } from "@/lib/push-client";
import { SHOP, taka } from "@/lib/data";
import { districts, thanaMap } from "@/lib/districts";
import type { Order, Settings } from "@/lib/types";
import { isStandaloneApp } from "@/components/AppOnlyHome";

export default function CheckoutClient() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const { t, localName } = useLanguage();
  const router = useRouter();

  const [form, setForm] = useState({ name: "", phone: "", district: "", thana: "", address: "", note: "" });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [delivery, setDelivery] = useState({ dhaka: SHOP.deliveryDhaka, outside: SHOP.deliveryOutside });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [isApp, setIsApp] = useState(false);
  const [appCoupon, setAppCoupon] = useState<{code:string;text:string}|null>(null);

  // Prefill from logged-in user + saved address
  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        name: f.name || user.name || "",
        phone: f.phone || user.phone || "",
        district: f.district || user.address?.district || "",
        thana: f.thana || user.address?.thana || "",
        address: f.address || user.address?.address || "",
      }));
    }
  }, [user]);

  // Delivery charges from admin settings (fallback 70 / 130)
  useEffect(() => {
    setIsApp(isStandaloneApp());
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => { setDelivery({
        dhaka: Number(d.settings?.deliveryDhaka) || SHOP.deliveryDhaka,
        outside: Number(d.settings?.deliveryOutside) || SHOP.deliveryOutside,
      });
        const st=d.settings as unknown as Record<string,unknown>;
        if (st?.appOfferEnabled !== false) setAppCoupon({ code: String(st?.appOfferCoupon || "KHALES10"), text: String(st?.appOfferText || "") });
      })
      .catch(() => { /* keep fallback */ });
  }, []);

  const deliveryCharge = form.district ? (form.district === "Dhaka" ? delivery.dhaka : delivery.outside) : 0;
  const total = Math.max(0, subtotal - discount) + deliveryCharge;
  const thanas = thanaMap[form.district] || [];

  async function applyCoupon() {
    setCouponMsg("");
    if (!couponCode.trim()) return;
    try {
      const d = await apiFetch<{ valid?: boolean; discount?: number; message?: string }>("/coupons/validate", {
        method: "POST", body: JSON.stringify({ code: couponCode.trim(), subtotal }),
      });
      if (d.discount) {
        setDiscount(d.discount);
        setCouponMsg(t("checkout.couponApplied", { amount: taka(d.discount) }));
      } else {
        setDiscount(0);
        setCouponMsg(d.message || t("checkout.couponInvalid"));
      }
    } catch (err) {
      setDiscount(0);
      setCouponMsg(err instanceof Error ? err.message : t("checkout.couponFailed"));
    }
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (items.length === 0) { setError(t("checkout.cartEmptyError")); return; }
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, ""))) {
      setError(t("checkout.phoneError")); return;
    }
    setBusy(true);
    try {
      await linkPushPhone(form.phone.replace(/[\s-]/g, ""));
      const d = await apiFetch<{ order: Order }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
          customer: form,
          paymentMethod,
          couponCode: discount > 0 ? couponCode.trim() : undefined,
        }),
      });
      clearCart();
      const id = d.order?.orderId || d.order?._id || "";
      router.push(`/order-success?orderId=${encodeURIComponent(id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("checkout.orderFailed"));
    } finally { setBusy(false); }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <ShoppingCart className="w-20 h-20 mx-auto text-leaf/50" aria-hidden />
        <h1 className="text-2xl font-extrabold text-deep mt-3">{t("checkout.cartEmptyTitle")}</h1>
        <Link href="/" className="btn-primary mt-5 inline-flex items-center gap-2"><ShoppingBag className="w-5 h-5" aria-hidden />{t("common.startShopping")}</Link>
      </div>
    );
  }

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-2 flex items-center gap-2.5"><ClipboardList className="w-8 h-8 text-leaf" aria-hidden />{t("checkout.title")}</h1>
      {!user && (
        <p className="text-gray-600 mb-5">
          {t("checkout.guestBefore")}
          <Link href="/login" className="text-leaf font-bold underline">{t("checkout.guestLink")}</Link>{t("checkout.guestAfter")}
        </p>
      )}
      <form onSubmit={placeOrder} className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 min-w-0 bg-white border border-mint rounded-2xl p-4 sm:p-5 space-y-4">
          <h2 className="text-xl font-extrabold text-deep flex items-center gap-2"><Truck className="w-5 h-5 text-leaf" aria-hidden />{t("checkout.deliveryInfo")}</h2>
          <div>
            <label className="label" htmlFor="name">{t("common.yourName")}</label>
            <input id="name" required className="field" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("checkout.fullNamePlaceholder")} />
          </div>
          <div>
            <label className="label" htmlFor="phone">{t("common.mobile")}</label>
            <input id="phone" required inputMode="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="district">{t("checkout.districtReq")}</label>
              <select id="district" required className="field" value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value, thana: "" }))}>
                <option value="">{t("common.selectDistrict")}</option>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="thana">{t("checkout.thanaReq")}</label>
              {thanas.length > 0 ? (
                <select id="thana" required className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)}>
                  <option value="">{t("common.selectThana")}</option>
                  {thanas.map((t) => <option key={t} value={t}>{t}</option>)}
                  <option value="Other">{t("checkout.otherThana")}</option>
                </select>
              ) : (
                <input id="thana" required className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)} placeholder={t("checkout.thanaPlaceholder")} />
              )}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="address">{t("checkout.addressReq")}</label>
            <textarea id="address" required className="field" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder={t("checkout.addressPlaceholder")} />
          </div>
          <div>
            <label className="label" htmlFor="note">{t("checkout.noteOptional")}</label>
            <input id="note" className="field" value={form.note} onChange={(e) => set("note", e.target.value)} placeholder={t("checkout.notePlaceholder")} />
          </div>

          <h2 className="text-xl font-extrabold text-deep pt-2 flex items-center gap-2"><Wallet className="w-5 h-5 text-leaf" aria-hidden />{t("checkout.paymentMethod")}</h2>
          <div className="space-y-2">
            {[
              { value: "cod", icon: Banknote, label: t("common.cod"), hint: t("checkout.codHint") },
              { value: "bkash", icon: Smartphone, label: t("checkout.bkash"), hint: t("checkout.sendMoneyHint", { phone: SHOP.phone }) },
              { value: "nagad", icon: Smartphone, label: t("checkout.nagad"), hint: t("checkout.sendMoneyHint", { phone: SHOP.phone }) },
            ].map((m) => (
              <label key={m.value} className={`flex gap-3 border rounded-xl p-3 cursor-pointer ${paymentMethod === m.value ? "border-leaf bg-mint/60" : "border-gray-200"}`}>
                <input type="radio" name="payment" value={m.value} checked={paymentMethod === m.value}
                  onChange={() => setPaymentMethod(m.value)} className="mt-1 accent-[#0a7a3d]" />
                <span><span className="font-bold flex items-center gap-2"><m.icon className="w-5 h-5 text-leaf" aria-hidden />{m.label}</span><span className="text-sm text-gray-600">{m.hint}</span></span>
              </label>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-2 min-w-0 bg-cream border border-mint rounded-2xl p-4 sm:p-5 h-fit">
          <h2 className="text-xl font-extrabold text-deep mb-3 flex items-center gap-2"><ClipboardList className="w-5 h-5 text-leaf" aria-hidden />{t("checkout.orderSummary")}</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2">
                <span>{localName(i)} × {i.qty}</span><span className="font-semibold">{taka(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          {isApp && appCoupon && (
            <button type="button" onClick={() => setCouponCode(appCoupon.code)} className="mt-4 w-full text-left bg-mint/70 border border-leaf/30 rounded-xl px-3 py-2.5 text-sm font-bold text-deep inline-flex items-center gap-2">
              <TicketPercent className="w-5 h-5 text-leaf shrink-0" aria-hidden />
              <span>{appCoupon.text || t("checkout.appCouponText")} <span className="bg-deep text-white px-2 py-0.5 rounded-md tracking-wide">{appCoupon.code}</span></span>
            </button>
          )}
          <div className="flex gap-2 mt-4">
            <input aria-label={t("checkout.couponAria")} className="field flex-1 min-w-0" value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)} placeholder={t("checkout.couponPlaceholder")} />
            <button type="button" onClick={applyCoupon} className="bg-deep text-white font-bold px-4 rounded-xl hover:bg-leaf inline-flex items-center gap-1.5"><TicketPercent className="w-4 h-4" aria-hidden />{t("checkout.apply")}</button>
          </div>
          {couponMsg && <p className="text-sm font-semibold text-deep mt-2">{couponMsg}</p>}
          <dl className="mt-4 space-y-1.5 border-t border-mint pt-3">
            <div className="flex justify-between"><dt>{t("common.subtotal")}</dt><dd className="font-semibold">{taka(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-leaf"><dt>{t("checkout.couponDiscount")}</dt><dd>-{taka(discount)}</dd></div>}
            <div className="flex justify-between">
              <dt>{t("checkout.deliveryCharge")}{form.district ? t(form.district === "Dhaka" ? "checkout.dhakaSuffix" : "checkout.outsideSuffix") : ""}</dt>
              <dd className="font-semibold">{form.district ? taka(deliveryCharge) : t("common.selectDistrict")}</dd>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-deep border-t border-mint pt-2">
              <dt>{t("common.grandTotal")}</dt><dd>{taka(total)}</dd>
            </div>
          </dl>
          {error && <p className="mt-3 text-red-600 font-semibold text-sm">{error}</p>}
          <button disabled={busy} className="btn-mustard w-full mt-4 !py-3.5 text-lg flex items-center justify-center gap-2">
            <CheckCircle2 className="w-6 h-6" aria-hidden />{busy ? t("checkout.placingOrder") : t("checkout.confirmOrder")}
          </button>
          <p className="text-xs text-gray-500 mt-3 text-center">{t("checkout.confirmNote", { phone: SHOP.phone })}</p>
        </aside>
      </form>
    </div>
  );
}
