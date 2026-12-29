"use client";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/data";

export default function GoogleButton() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch(`${API_URL.replace(/\/+$/, "")}/auth-providers`)
      .then((r) => r.json())
      .then((d) => setEnabled(Boolean(d.google)))
      .catch(() => setEnabled(false));
  }, []);
  async function go() {
    setBusy(true);
    await authClient.signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/profile`,
    });
  }
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 text-gray-400 text-sm">
        <span className="flex-1 border-t" />অথবা<span className="flex-1 border-t" />
      </div>
      <button type="button" disabled={!enabled || busy} onClick={go}
        className="w-full border-2 border-mint rounded-xl py-2.5 font-bold disabled:opacity-50 bg-white">
        {busy ? "Google-এ যাচ্ছে…" : "Google দিয়ে লগইন"}
      </button>
      {enabled === false && (
        <p className="text-center text-gray-500 text-xs">Google লগইন এখনো চালু হয়নি — ইমেইল দিয়ে লগইন করুন।</p>
      )}
    </div>
  );
}
