"use client";
import { KeyRound, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/PasswordField";
import { useLanguage } from "@/context/LanguageContext";
import { authClient, authErrorMessage, clearAuthStorage } from "@/lib/auth-client";

export default function ResetPasswordClient() {
  const { t } = useLanguage();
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
      setError(t("auth.passwordMismatch"));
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
          authErrorMessage(authError, t("auth.resetFailed")),
        );
        return;
      }
      // Force a fresh login with the new password.
      clearAuthStorage();
      router.push("/login?reset=success");
    } catch {
      setError(t("common.connectionError"));
    } finally {
      setBusy(false);
    }
  }

  if (!token || linkError) {
    return (
      <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
        <h1 className="text-3xl font-extrabold text-deep text-center mb-6 flex items-center justify-center gap-2.5"><KeyRound className="w-8 h-8 text-leaf" aria-hidden />{t("auth.newPasswordTitle")}</h1>
        <div className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm text-center">
          <TriangleAlert className="w-16 h-16 mx-auto text-mustard" aria-hidden />
          <p className="font-semibold text-deep">{t("auth.linkExpired")}</p>
          <p className="text-gray-600 text-sm">{t("auth.linkExpiredText")}</p>
          <Link href="/forgot-password" className="btn-primary w-full">
            {t("auth.getNewResetLink")}
          </Link>
          <p className="text-center text-gray-600 text-sm">
            <Link href="/login" className="text-leaf font-bold underline">{t("common.backToLogin")}</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6 flex items-center justify-center gap-2.5"><KeyRound className="w-8 h-8 text-leaf" aria-hidden />{t("auth.newPasswordTitle")}</h1>
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <label className="label" htmlFor="password">{t("auth.newPassword")}</label>
          <PasswordField
            id="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            placeholder={t("auth.passwordMinPlaceholder")}
          />
        </div>
        <div>
          <label className="label" htmlFor="confirm-password">{t("auth.newPasswordAgain")}</label>
          <PasswordField
            id="confirm-password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={setConfirm}
            placeholder={t("auth.samePasswordPlaceholder")}
          />
        </div>
        {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
        <button disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2">
          <KeyRound className="w-5 h-5" aria-hidden />{busy ? t("auth.changingPassword") : t("auth.changePassword")}
        </button>
        <p className="text-center text-gray-600 text-sm">
          <Link href="/login" className="text-leaf font-bold underline">{t("common.backToLogin")}</Link>
        </p>
      </form>
    </div>
  );
}
