"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/PasswordField";
import GoogleButton from "@/components/GoogleButton";
import { useAuth } from "@/context/AuthContext";

export default function RegisterClient() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      router.push("/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "অ্যাকাউন্ট খোলা যায়নি।");
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6">নতুন অ্যাকাউন্ট খুলুন</h1>
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="label" htmlFor="name">আপনার নাম *</label>
          <input id="name" required autoComplete="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="পুরো নাম" />
        </div>
        <div>
          <label className="label" htmlFor="email">ইমেইল *</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="phone">মোবাইল নম্বর *</label>
          <input id="phone" required inputMode="tel" autoComplete="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" />
        </div>
        <div>
          <label className="label" htmlFor="password">পাসওয়ার্ড *</label>
          <PasswordField
            id="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={(v) => set("password", v)}
            placeholder="কমপক্ষে ৮ অক্ষর"
          />
        </div>
        {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? "অ্যাকাউন্ট খোলা হচ্ছে…" : "অ্যাকাউন্ট খুলুন"}</button>
        <p className="text-center text-gray-600 text-sm">
          অ্যাকাউন্ট আছে? <Link href="/login" className="text-leaf font-bold underline">লগইন করুন</Link>
        </p>
      <GoogleButton />
      </form>
    </div>
  );
}
