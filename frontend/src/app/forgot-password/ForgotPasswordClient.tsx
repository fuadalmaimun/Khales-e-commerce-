"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient, authErrorMessage } from "@/lib/auth-client";

export default function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error: authError } = await authClient.requestPasswordReset({
        email: email.trim(),
        // Absolute URL: the reset email link goes via the backend, which
        // redirects back here with ?token=… (a relative path would resolve
        // against the backend origin instead of this site).
        redirectTo: `${window.location.origin}/reset-password`,
      });
      // Show the same generic message whether or not the account exists —
      // and also if the email service is not configured yet — so this page
      // never reveals which emails have accounts. Only real connection /
      // rate-limit problems are reported as errors.
      if (authError && (authError.status === 0 || authError.status === 429)) {
        setError(authErrorMessage(authError, "অনুরোধ পাঠানো যায়নি। আবার চেষ্টা করুন।"));
        return;
      }
      setDone(true);
    } catch {
      setError("ইন্টারনেট সংযোগে সমস্যা হচ্ছে। সংযোগ ঠিক করে আবার চেষ্টা করুন।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6">পাসওয়ার্ড ভুলে গেছেন?</h1>
      {done ? (
        <div className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm text-center">
          <p className="text-5xl" aria-hidden>📧</p>
          <p className="font-semibold text-deep">
            যদি এই ইমেইলে অ্যাকাউন্ট থাকে, তাহলে পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠানো হবে।
          </p>
          <p className="text-gray-600 text-sm">
            ইমেইলের ইনবক্স ও স্প্যাম ফোল্ডার চেক করুন। লিংকটি কিছুক্ষণের মধ্যে মেয়াদ শেষ হয়ে যাবে,
            তাই তাড়াতাড়ি নতুন পাসওয়ার্ড সেট করুন।
          </p>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="text-leaf font-bold underline"
          >
            আবার পাঠান
          </button>
          <p className="text-center text-gray-600 text-sm">
            <Link href="/login" className="text-leaf font-bold underline">লগইন পেজে ফিরুন</Link>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm">
          <p className="text-gray-600 text-sm">
            অ্যাকাউন্টের ইমেইলটি দিন। পাসওয়ার্ড বদলানোর লিংক সেই ইমেইলে পাঠানো হবে।
          </p>
          <div>
            <label className="label" htmlFor="email">ইমেইল *</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? "পাঠানো হচ্ছে…" : "রিসেট লিংক পাঠান"}
          </button>
          <p className="text-center text-gray-600 text-sm">
            পাসওয়ার্ড মনে পড়েছে? <Link href="/login" className="text-leaf font-bold underline">লগইন করুন</Link>
          </p>
        </form>
      )}
    </div>
  );
}
