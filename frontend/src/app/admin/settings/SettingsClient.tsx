"use client";
import { useEffect, useState } from "react";
import PasswordField from "@/components/PasswordField";
import { apiFetch } from "@/lib/api";
import { fallbackSettings } from "@/lib/data";
import type { Settings } from "@/lib/types";

const fields: { key: string; label: string; type?: string; placeholder?: string }[] = [
  { key: "shopName", label: "দোকানের নাম (বাংলা)", placeholder: "খালেস প্রোডাক্ট" },
  { key: "shopNameEn", label: "দোকানের নাম (English)", placeholder: "Khales Product" },
  { key: "phone", label: "ফোন নম্বর", placeholder: "01324-197067" },
  { key: "whatsapp", label: "WhatsApp নম্বর (দেশের কোডসহ)", placeholder: "8801324197067" },
  { key: "email", label: "ইমেইল", placeholder: "khalesproduct@gmail.com" },
  { key: "address", label: "ঠিকানা", placeholder: "পূর্ব রশিদাবাদ, কিশোরগঞ্জ" },
  { key: "manufacturer", label: "প্রস্তুতকারক", placeholder: "Al-Hadi Group" },
  { key: "tagline", label: "ট্যাগলাইন", placeholder: "নিজস্ব মেশিনে তৈরি ১০০% খালেস ও হালাল পণ্যের বিশ্বস্ত ঠিকানা" },
  { key: "facebook", label: "Facebook Page লিংক", placeholder: "https://www.facebook.com/..." },
  { key: "instagram", label: "Instagram লিংক", placeholder: "https://www.instagram.com/..." },
  { key: "youtube", label: "YouTube লিংক", placeholder: "https://www.youtube.com/..." },
  { key: "appOfferTitle", label: "অ্যাপ অফার — শিরোনাম (শুধু অ্যাপে দেখাবে)", placeholder: "📱 অ্যাপ ব্যবহারকারীদের জন্য বিশেষ অফার" },
  { key: "appOfferText", label: "অ্যাপ অফার — লেখা", placeholder: "অ্যাপ থেকে অর্ডারে কুপন কোড ব্যবহার করুন" },
  { key: "appOfferCoupon", label: "অ্যাপ অফার — কুপন কোড", placeholder: "KHALES10" },
  { key: "deliveryDhaka", label: "ডেলিভারি চার্জ — ঢাকার ভিতরে (৳)", type: "number" },
  { key: "deliveryOutside", label: "ডেলিভারি চার্জ — ঢাকার বাইরে (৳)", type: "number" },
  { key: "freeDeliveryAbove", label: "ফ্রি ডেলিভারি — এই টাকার উপরে অর্ডারে (৳)", type: "number" },
  { key: "popupEnabled", label: "প্রোমো পপআপ চালু রাখুন", type: "checkbox" },
];

export default function SettingsClient() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [acc, setAcc] = useState({ currentPassword: "", newEmail: "", newPassword: "" });
  const [accMsg, setAccMsg] = useState("");
  const [accBusy, setAccBusy] = useState(false);

  useEffect(() => {
    const apply = (s: Settings) => {
      const f: Record<string, string> = {};
      fields.forEach(({ key, type }) => {
        f[key] = type === "checkbox" ? String(s[key] !== false) : s[key] == null ? "" : String(s[key]);
      });
      setForm(f);
    };
    apply(fallbackSettings);
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => { if (d.settings) apply({ ...fallbackSettings, ...d.settings }); })
      .catch(() => { /* keep fallback values */ });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      await apiFetch("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          ...form,
          deliveryDhaka: Number(form.deliveryDhaka) || 0,
          deliveryOutside: Number(form.deliveryOutside) || 0,
          freeDeliveryAbove: Number(form.freeDeliveryAbove) || 0,
          popupEnabled: form.popupEnabled !== "false",
        }),
      });
      setMsg("✅ সেটিংস সংরক্ষণ হয়েছে। WhatsApp বাটনসহ পুরো সাইটে নতুন তথ্য দেখাবে।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি।");
    } finally { setBusy(false); }
  }

  async function submitAccount(e: React.FormEvent) {
    e.preventDefault(); setAccMsg(""); setAccBusy(true);
    try {
      await apiFetch("/admin/account", { method: "PUT", body: JSON.stringify(acc) });
      setAcc({ currentPassword: "", newEmail: "", newPassword: "" });
      setAccMsg("✅ Admin account আপডেট হয়েছে। নতুন email/password দিয়ে আবার login করুন।");
    } catch (err) { setAccMsg(err instanceof Error ? err.message : "আপডেট করা যায়নি।"); }
    finally { setAccBusy(false); }
  }

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-4">⚙️ সাইট সেটিংস</h1>
      {msg && <p className="mb-4 bg-mint text-deep font-semibold rounded-xl px-4 py-2.5">{msg}</p>}
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-5">
        <div className="grid sm:grid-cols-2 gap-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="label" htmlFor={`s-${f.key}`}>{f.label}</label>
              {f.type === "checkbox" ? (
                <label className="flex items-center gap-2 py-2.5 font-semibold">
                  <input id={`s-${f.key}`} type="checkbox" className="w-5 h-5 accent-[#0a7a3d]"
                    checked={form[f.key] !== "false"}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: String(e.target.checked) }))} />
                  {form[f.key] !== "false" ? "চালু আছে" : "বন্ধ আছে"}
                </label>
              ) : (
                <input id={`s-${f.key}`} type={f.type || "text"} className="field" placeholder={f.placeholder}
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))} />
              )}
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-500 mt-3">
          💬 WhatsApp নম্বর বদলালে সাইটের ভাসমান WhatsApp বাটনেও নতুন নম্বর কাজ করবে।
          প্রোমো পপআপ বন্ধ করলে সাইটে ঢুকলে আর অফার পপআপ দেখাবে না (কোন ব্যানার পপআপে যাবে তা ব্যানার পেজ থেকে ঠিক করুন)।
        </p>
        <button disabled={busy} className="btn-primary mt-4">{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}</button>
      </form>

      <form onSubmit={submitAccount} className="bg-white border border-mint rounded-2xl p-5 mt-6">
        <h2 className="text-xl font-extrabold text-deep mb-1">🔐 Admin Account — Email / Password বদলান</h2>
        <p className="text-sm text-gray-500 mb-4">বর্তমান password দিতে হবে। নতুন email বা password যেটা বদলাতে চান শুধু সেটা লিখুন।</p>
        {accMsg && <p className="mb-4 bg-mint text-deep font-semibold rounded-xl px-4 py-2.5">{accMsg}</p>}
        <div className="grid sm:grid-cols-3 gap-4">
          <div><label className="label" htmlFor="acc-current-password">বর্তমান Password *</label>
            <PasswordField id="acc-current-password" required autoComplete="current-password"
              value={acc.currentPassword}
              onChange={(v) => setAcc({ ...acc, currentPassword: v })} /></div>
          <div><label className="label" htmlFor="acc-new-email">নতুন Email</label>
            <input id="acc-new-email" type="email" autoComplete="email" className="field" placeholder="khales12@gmail.com" value={acc.newEmail}
              onChange={(e) => setAcc({ ...acc, newEmail: e.target.value })} /></div>
          <div><label className="label" htmlFor="acc-new-password">নতুন Password</label>
            <PasswordField id="acc-new-password" minLength={8} autoComplete="new-password"
              placeholder="কমপক্ষে ৮ অক্ষর"
              value={acc.newPassword}
              onChange={(v) => setAcc({ ...acc, newPassword: v })} /></div>
        </div>
        <button disabled={accBusy} className="btn-primary mt-4">
          {accBusy ? "আপডেট হচ্ছে…" : "Account আপডেট করুন"}
        </button>
      </form>
    </div>
  );
}
