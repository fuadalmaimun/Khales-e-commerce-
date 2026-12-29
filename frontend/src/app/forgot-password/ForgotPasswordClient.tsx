"use client";
import { KeyRound, MailCheck, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { authClient, authErrorMessage } from "@/lib/auth-client";

export default function ForgotPasswordClient() {
  const { t } = useLanguage();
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
        setError(authErrorMessage(authError, t("auth.requestFailed")));
        return;
      }
      setDone(true);
    } catch {
      setError(t("common.connectionError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6 flex items-center justify-center gap-2.5"><KeyRound className="w-8 h-8 text-leaf" aria-hidden />{t("auth.forgotTitle")}</h1>
      {done ? (
        <div className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm text-center">
          <MailCheck className="w-16 h-16 mx-auto text-leaf" aria-hidden />
          <p className="font-semibold text-deep">{t("auth.resetSent")}</p>
          <p className="text-gray-600 text-sm">{t("auth.resetSentText")}</p>
          <button
            type="button"
            onClick={() => setDone(false)}
            className="text-leaf font-bold underline"
          >
            {t("auth.sendAgain")}
          </button>
          <p className="text-center text-gray-600 text-sm">
            <Link href="/login" className="text-leaf font-bold underline">{t("common.backToLogin")}</Link>
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm">
          <p className="text-gray-600 text-sm">{t("auth.forgotIntro")}</p>
          <div>
            <label className="label" htmlFor="email">{t("common.email")}</label>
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
          <button disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2">
            <Send className="w-5 h-5 rtl:-scale-x-100" aria-hidden />{busy ? t("auth.sending") : t("auth.sendResetLink")}
          </button>
          <p className="text-center text-gray-600 text-sm">
            {t("auth.remembered")} <Link href="/login" className="text-leaf font-bold underline">{t("auth.loginBtn")}</Link>
          </p>
        </form>
      )}
    </div>
  );
}
