"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/PasswordField";
import GoogleButton from "@/components/GoogleButton";
import { useAuth } from "@/context/AuthContext";

export default function LoginClient() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") || "/profile";
  // Only allow internal redirects.
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/profile";
  const resetDone = params.get("reset") === "success";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const user = await login(email.trim(), password);
      router.push(user.role === "admin" ? "/admin" : next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "লগইন করা যায়নি।");
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6">লগইন করুন</h1>
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm">
        {resetDone && (
          <p className="bg-mint text-deep font-semibold rounded-xl px-4 py-2.5 text-sm">
            ✅ পাসওয়ার্ড বদলানো হয়েছে। নতুন পাসওয়ার্ড দিয়ে লগইন করুন।
          </p>
        )}
        <div>
          <label className="label" htmlFor="email">ইমেইল *</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="password">পাসওয়ার্ড *</label>
          <PasswordField
            id="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            placeholder="••••••••"
          />
          <p className="text-right mt-1.5">
            <Link href="/forgot-password" className="text-leaf font-bold underline text-sm">
              পাসওয়ার্ড ভুলে গেছেন?
            </Link>
          </p>
        </div>
        {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
        <button disabled={busy} className="btn-primary w-full">{busy ? "লগইন হচ্ছে…" : "লগইন করুন"}</button>
        <p className="text-center text-gray-600 text-sm">
          অ্যাকাউন্ট নেই? <Link href="/register" className="text-leaf font-bold underline">নতুন অ্যাকাউন্ট খুলুন</Link>
        </p>
      <GoogleButton />
      </form>
    </div>
  );
}
