"use client";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import PasswordField from "@/components/PasswordField";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";

export default function RegisterClient() {
  const { register } = useAuth();
  const { t } = useLanguage();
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
      setError(err instanceof Error ? err.message : t("auth.registerFailed"));
    } finally { setBusy(false); }
  }

  return (
    <div className="max-w-md mx-auto px-3 sm:px-4 py-6 sm:py-10">
      <h1 className="text-3xl font-extrabold text-deep text-center mb-6 flex items-center justify-center gap-2.5"><UserPlus className="w-8 h-8 text-leaf" aria-hidden />{t("auth.registerTitle")}</h1>
      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm">
        <div>
          <label className="label" htmlFor="name">{t("common.yourName")}</label>
          <input id="name" required autoComplete="name" className="field" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={t("auth.fullNamePlaceholder")} />
        </div>
        <div>
          <label className="label" htmlFor="email">{t("common.email")}</label>
          <input id="email" type="email" required autoComplete="email" className="field" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="phone">{t("common.mobile")}</label>
          <input id="phone" required inputMode="tel" autoComplete="tel" className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="01XXXXXXXXX" />
        </div>
        <div>
          <label className="label" htmlFor="password">{t("common.password")}</label>
          <PasswordField
            id="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={(v) => set("password", v)}
            placeholder={t("auth.passwordMinPlaceholder")}
          />
        </div>
        {error && <p className="text-red-600 font-semibold text-sm" role="alert">{error}</p>}
        <button disabled={busy} className="btn-primary w-full flex items-center justify-center gap-2"><UserPlus className="w-5 h-5" aria-hidden />{busy ? t("auth.creatingAccount") : t("auth.createAccountBtn")}</button>
        <p className="text-center text-gray-600 text-sm">
          {t("auth.haveAccount")} <Link href="/login" className="text-leaf font-bold underline">{t("auth.loginBtn")}</Link>
        </p>
      </form>
    </div>
  );
}
