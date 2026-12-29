"use client";
import { CircleUserRound, LogOut, Package, Save, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { districts, thanaMap } from "@/lib/districts";
import type { User } from "@/lib/types";

export default function ProfileClient() {
  const { user, loading, logout, setUser } = useAuth();
  const { t } = useLanguage();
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

  if (loading || !user) return <p className="text-center py-16 text-gray-500">{t("common.loading")}</p>;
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
      setMsg(t("profile.saved"));
    } catch (err) {
      setMsg(err instanceof Error ? err.message : t("profile.saveFailed"));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep flex items-center gap-2.5"><CircleUserRound className="w-8 h-8 text-leaf" aria-hidden />{t("common.profile")}</h1>
      <p className="text-gray-600 mt-1"><span dir="ltr">{user.email}</span>{user.role === "admin" ? ` (${t("profile.admin")})` : ""}</p>
      <div className="flex flex-wrap gap-3 mt-4">
        <Link href="/my-orders" className="btn-primary inline-flex items-center gap-2"><Package className="w-5 h-5" aria-hidden />{t("common.myOrders")}</Link>
        {user.role === "admin" && <Link href="/admin" className="btn-mustard inline-flex items-center gap-2"><Wrench className="w-5 h-5" aria-hidden />{t("profile.adminPanel")}</Link>}
        <button onClick={() => { logout(); router.push("/"); }}
          className="py-3 px-6 rounded-full border-2 border-red-300 text-red-600 font-bold hover:bg-red-50 inline-flex items-center gap-2"><LogOut className="w-5 h-5 rtl:-scale-x-100" aria-hidden />{t("common.logout")}</button>
      </div>

      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-5 space-y-4 mt-6">
        <h2 className="text-xl font-extrabold text-deep">{t("profile.infoAddress")}</h2>
        <div>
          <label className="label" htmlFor="name">{t("common.nameLabel")}</label>
          <input id="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="phone">{t("common.mobileLabel")}</label>
          <input id="phone" inputMode="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="district">{t("common.district")}</label>
            <select id="district" className="field" value={form.district}
              onChange={(e) => setForm((f) => ({ ...f, district: e.target.value, thana: "" }))}>
              <option value="">{t("common.selectDistrict")}</option>
              {districts.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="thana">{t("common.thana")}</label>
            {thanas.length > 0 ? (
              <select id="thana" className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)}>
                <option value="">{t("common.selectThana")}</option>
                {thanas.map((t) => <option key={t} value={t}>{t}</option>)}
                <option value="Other">{t("common.other")}</option>
              </select>
            ) : (
              <input id="thana" className="field" value={form.thana} onChange={(e) => set("thana", e.target.value)} placeholder={t("profile.thanaPlaceholder")} />
            )}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="address">{t("common.fullAddress")}</label>
          <textarea id="address" className="field" rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder={t("profile.addressPlaceholder")} />
        </div>
        {msg && <p className="font-semibold text-deep text-sm">{msg}</p>}
        <button disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2"><Save className="w-5 h-5" aria-hidden />{busy ? t("profile.saving") : t("profile.save")}</button>
      </form>
    </div>
  );
}
