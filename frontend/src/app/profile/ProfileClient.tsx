"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { districts, thanaMap } from "@/lib/districts";
import type { User } from "@/lib/types";

export default function ProfileClient() {
  const { user, loading, logout, setUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", district: "", thana: "", address: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login?next=/profile");
  }, [loading, user, router]);

  useEffect(() => {
    if (user) setForm({
      name: user.name || "", phone: user.phone || "",
      district: user.address?.district || "", thana: user.address?.thana || "",
      address: user.address?.address || "",
    });
  }, [user]);

  if (loading || !user) return <p className="text-center py-16 text-gray-500">লোড হচ্ছে…</p>;
  const thanas = thanaMap[form.district] || [];
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const d = await apiFetch<{ user: User }>("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({
          name: form.name, phone: form.phone,
          address: { district: form.district, thana: form.thana, address: form.address },
        }),
      });
      // Merge so fields the profile endpoint may omit (id/role/email)
      // are not lost from the signed-in user.
      if (d.user) setUser({ ...user, ...d.user });
      setMsg("✅ প্রোফাইল সংরক্ষণ হয়েছে।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি।");
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep">আমার প্রোফাইল</h1>
      <p className="text-gray-600 mt-1">{user.email}{user.role === "admin" ? " (অ্যাডমিন)" : ""}</p>
      <div className="flex flex-wrap gap-3 mt-4">
        <Link href="/my-orders" className="btn-primary">📦 আমার অর্ডার</Link>
        {user.role === "admin" && <Link href="/admin" className="btn-mustard">🛠️ অ্যাডমিন প্যানেল</Link>}
        <button onClick={() => { logout(); router.push("/"); }}
          className="py-3 px-6 rounded-full border-2 border-red-300 text-red-600 font-bold hover:bg-red-50">লগআউট</button>
      </div>

      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-5 space-y-4 mt-6">
        <h2 className="text-xl font-extrabold text-deep">তথ্য ও সংরক্ষিত ঠিকানা</h2>
        <div>
          <label className="label" htmlFor="name">নাম</label>
          <input id="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="phone">মোবাইল নম্বর</label>
          <input id="phone" inputMode="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="district">জেলা</label>
            <select id="district" className="field" value={form.district}
              onChange={(e) => setForm((f) => ({ ...f, district: e.target.value, thana: "" }))}>
              <option value="">জেলা বেছে নিন</option>
              {districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="thana">থানা / উপজেলা</label>
            {thanas.length > 0 ? (
              <select id="thana" className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)}>
                <option value="">থানা বেছে নিন</option>
                {thanas.map((t) => <option key={t} value={t}>{t}</option>)}
                <option value="Other">অন্যান্য</option>
              </select>
            ) : (
              <input id="thana" className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)} placeholder="থানার নাম" />
            )}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="address">সম্পূর্ণ ঠিকানা</label>
          <textarea id="address" className="field" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="বাসা, রোড, এলাকা" />
        </div>
        {msg && <p className="font-semibold text-deep text-sm">{msg}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}</button>
      </form>
    </div>
  );
}
