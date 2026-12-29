"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/PasswordField";
import { authClient, authErrorMessage, clearAuthStorage } from "@/lib/auth-client";

export default function ResetPasswordClient() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") || "";
  const linkError = params.get("error") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("দুইবার দেওয়া পাসওয়ার্ড এক হয়নি। একই পাসওয়ার্ড আবার দিন।");
      return;
    }
    setBusy(true);
    try {
      const { error: authError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (authError) {
        setError(
          authErrorMessage(authError, "পাসওয়ার্ড বদলানো যায়নি। আবার চেষ্টা করুন।"),
        );
        return;
      }
      // Force a fresh login with the new password.
      clearAuthStorage();
      router.push("/login?reset=success");
    } catch {
      setError("ইন্টারনেট সংযোগে সমস্যা হচ্ছে। সংযোগ ঠিক করে আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  if (!token || linkError) {
    return (
      <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
        <h1 className="text-3xl font-extrabold text-deep text-center mb-6">নতুন পাসওয়ার্ড দিন</h1>
        <div className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm text-center">
          <p className="text-5xl" aria-hidden>⚠️</p>
          <p className="font-semibold text-deep">
            এই লিংকটির মেয়াদ শেষ হয়ে গেছে বা লিংকটি ভুল।
          </p>
          <p className="text-gray-600 text-sm">
            আবার পাসওয়ার্ড রিসেটের অনুরোধ করে নতুন লিংক নিন।
          </p>
          <Link href="/forgot-password" className="btn-primary w-full">
            নতুন রিসেট লিংক নিন
          </Link>
          <p className="text-center text-gray-600 text-sm">
            <Link href="/login" className="text-leaf font-bold underline">লগইন পেজে ফিরুন</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6">নতুন পাসওয়ার্ড দিন</h1>
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="label" htmlFor="password">নতুন পাসওয়ার্ড *</label>
          <PasswordField
            id="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            placeholder="কমপক্ষে ৮ অক্ষর"
          />
        </div>
        <div>
          <label className="label" htmlFor="confirm-password">নতুন পাসওয়ার্ড আবার দিন *</label>
          <PasswordField
            id="confirm-password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
            placeholder="একই পাসওয়ার্ড আবার লিখুন"
          />
        </div>
        {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
        <button disabled={busy} className="btn-primary w-full">
          {busy ? "পাসওয়ার্ড বদলানো হচ্ছে…" : "পাসওয়ার্ড বদলান"}
        </button>
        <p className="text-center text-gray-600 text-sm">
          <Link href="/login" className="text-leaf font-bold underline">লগইন পেজে ফিরুন</Link>
        </p>
      </form>
    </div>
  );
}
