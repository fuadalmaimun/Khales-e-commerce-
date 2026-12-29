"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { apiFetch } from "@/lib/api";
import { SHOP, taka } from "@/lib/data";
import { districts, thanaMap } from "@/lib/districts";
import type { Order, Settings } from "@/lib/types";

export default function CheckoutClient() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({ name: "", phone: "", district: "", thana: "", address: "", note: "" });
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [couponCode, setCouponCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMsg, setCouponMsg] = useState("");
  const [delivery, setDelivery] = useState({ dhaka: SHOP.deliveryDhaka, outside: SHOP.deliveryOutside });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => setDelivery({
        dhaka: Number(d.settings?.deliveryDhaka) || SHOP.deliveryDhaka,
        outside: Number(d.settings?.deliveryOutside) || SHOP.deliveryOutside,
      }))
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
        setCouponMsg(`✅ কুপন প্রয়োগ হয়েছে — ${taka(d.discount)} ছাড়!`);
      } else {
        setDiscount(0);
        setCouponMsg(d.message || "এই কুপনটি প্রযোজ্য নয়।");
      }
    } catch (err) {
      setDiscount(0);
      setCouponMsg(err instanceof Error ? err.message : "কুপন যাচাই করা যায়নি।");
    }
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (items.length === 0) { setError("কার্ট খালি আছে।"); return; }
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, ""))) {
      setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 01324197067)।"); return;
    }
    setBusy(true);
    try {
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
      setError(err instanceof Error ? err.message : "অর্ডার করা যায়নি। WhatsApp-এ অর্ডার করুন।");
    } finally { setBusy(false); }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-6xl" aria-hidden>🛒</p>
        <h1 className="text-2xl font-extrabold text-deep mt-3">কার্ট খালি — আগে পণ্য যোগ করুন</h1>
        <Link href="/" className="btn-primary mt-5">কেনাকাটা শুরু করুন</Link>
      </div>
    );
  }

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-2">চেকআউট — অর্ডার সম্পন্ন করুন</h1>
      {!user && (
        <p className="text-gray-600 mb-5">
          গেস্ট হিসেবে অর্ডার করতে পারবেন। অ্যাকাউন্ট থাকলে{" "}
          <Link href="/login" className="text-leaf font-bold underline">লগইন করুন</Link> — তথ্য অটো পূরণ হবে।
        </p>
      )}
      <form onSubmit={placeOrder} className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 min-w-0 bg-white border border-mint rounded-2xl p-4 sm:p-5 space-y-4">
          <h2 className="text-xl font-extrabold text-deep">ডেলিভারির তথ্য</h2>
          <div>
            <label className="label" htmlFor="name">আপনার নাম *</label>
            <input id="name" required className="field" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="পুরো নাম লিখুন" />
          </div>
          <div>
            <label className="label" htmlFor="phone">মোবাইল নম্বর *</label>
            <input id="phone" required inputMode="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="district">জেলা *</label>
              <select id="district" required className="field" value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value, thana: "" }))}>
                <option value="">জেলা বেছে নিন</option>
                {districts.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="thana">থানা / উপজেলা *</label>
              {thanas.length > 0 ? (
                <select id="thana" required className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)}>
                  <option value="">থানা বেছে নিন</option>
                  {thanas.map((t) => <option key={t} value={t}>{t}</option>)}
                  <option value="Other">অন্যান্য (ঠিকানায় লিখুন)</option>
                </select>
              ) : (
                <input id="thana" required className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)} placeholder="থানা / উপজেলার নাম" />
              )}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="address">সম্পূর্ণ ঠিকানা *</label>
            <textarea id="address" required className="field" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="বাসা/হোল্ডিং, রোড, এলাকা, গ্রাম/মহল্লা" />
          </div>
          <div>
            <label className="label" htmlFor="note">নোট (ঐচ্ছিক)</label>
            <input id="note" className="field" value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="বিকাশ/নগদ পেমেন্ট করলে TrxID এখানে লিখুন" />
          </div>

          <h2 className="text-xl font-extrabold text-deep pt-2">পেমেন্ট পদ্ধতি</h2>
          <div className="space-y-2">
            {[
              { value: "cod", label: "💵 ক্যাশ অন ডেলিভারি", hint: "পণ্য হাতে পেয়ে টাকা দিন" },
              { value: "bkash", label: "📱 বিকাশ (bKash)", hint: `${SHOP.phone} নম্বরে Send Money করে TrxID নোটে লিখুন` },
              { value: "nagad", label: "📱 নগদ (Nagad)", hint: `${SHOP.phone} নম্বরে Send Money করে TrxID নোটে লিখুন` },
            ].map((m) => (
              <label key={m.value} className={`flex gap-3 border rounded-xl p-3 cursor-pointer ${paymentMethod === m.value ? "border-leaf bg-mint/60" : "border-gray-200"}`}>
                <input type="radio" name="payment" value={m.value} checked={paymentMethod === m.value}
                  onChange={() => setPaymentMethod(m.value)} className="mt-1 accent-[#0a7a3d]" />
                <span><span className="font-bold block">{m.label}</span><span className="text-sm text-gray-600">{m.hint}</span></span>
              </label>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-2 min-w-0 bg-cream border border-mint rounded-2xl p-4 sm:p-5 h-fit">
          <h2 className="text-xl font-extrabold text-deep mb-3">অর্ডার সারাংশ</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.productId} className="flex justify-between gap-2">
                <span>{i.name} × {i.qty}</span><span className="font-semibold">{taka(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 mt-4">
            <input aria-label="কুপন কোড" className="field flex-1 min-w-0" value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)} placeholder="কুপন কোড থাকলে লিখুন" />
            <button type="button" onClick={applyCoupon} className="bg-deep text-white font-bold px-4 rounded-xl hover:bg-leaf">প্রয়োগ</button>
          </div>
          {couponMsg && <p className="text-sm font-semibold text-deep mt-2">{couponMsg}</p>}
          <dl className="mt-4 space-y-1.5 border-t border-mint pt-3">
            <div className="flex justify-between"><dt>সাবটোটাল</dt><dd className="font-semibold">{taka(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-leaf"><dt>কুপন ছাড়</dt><dd>-{taka(discount)}</dd></div>}
            <div className="flex justify-between">
              <dt>ডেলিভারি চার্জ{form.district ? (form.district === "Dhaka" ? " (ঢাকা)" : " (ঢাকার বাইরে)") : ""}</dt>
              <dd className="font-semibold">{form.district ? taka(deliveryCharge) : "জেলা বেছে নিন"}</dd>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-deep border-t border-mint pt-2">
              <dt>সর্বমোট</dt><dd>{taka(total)}</dd>
            </div>
          </dl>
          {error && <p className="mt-3 text-red-600 font-semibold text-sm">{error}</p>}
          <button disabled={busy} className="btn-mustard w-full mt-4 !py-3.5 text-lg">
            {busy ? "অর্ডার হচ্ছে…" : "✅ অর্ডার নিশ্চিত করুন"}
          </button>
          <p className="text-xs text-gray-500 mt-3 text-center">অর্ডারের পর আমাদের টিম ফোনে নিশ্চিত করবে। জিজ্ঞাসা: {SHOP.phone}</p>
        </aside>
      </form>
    </div>
  );
}
