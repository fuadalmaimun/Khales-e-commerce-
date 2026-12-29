"use client";
import { CheckCircle2, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/PasswordField";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

export default function LoginClient() {
  const { login } = useAuth();
  const { t } = useLanguage();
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
      setError(err instanceof Error ? err.message : t("auth.loginFailed"));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6 flex items-center justify-center gap-2.5"><LogIn className="w-8 h-8 text-leaf" aria-hidden />{t("auth.loginTitle")}</h1>
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
        {resetDone && (
          <p className="bg-mint text-deep font-semibold rounded-xl px-4 py-2.5 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-leaf" aria-hidden />{t("auth.resetDone")}
          </p>
        )}
        <div>
          <label className="label" htmlFor="email">{t("common.email")}</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("common.password")}</label>
          <PasswordField
            id="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            placeholder="••••••••"
          />
          <p className="text-end mt-1.5">
            <Link href="/forgot-password" className="text-leaf font-bold underline text-sm">
              {t("auth.forgotPassword")}
            </Link>
          </p>
        </div>
        {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
        <button disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2"><LogIn className="w-5 h-5" aria-hidden />{busy ? t("auth.loggingIn") : t("auth.loginBtn")}</button>
        <p className="text-center text-gray-600 text-sm">
          {t("auth.noAccount")} <Link href="/register" className="text-leaf font-bold underline">{t("auth.createAccount")}</Link>
        </p>
      </form>
    </div>
  );
}
