"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, MapPin, MessageCircle, Phone, Save } from "lucide-react";
import {
  Notice,
  PageHeader,
  adminBtn,
  adminCard,
  adminInput,
  adminLabel,
} from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import { fallbackSettings } from "@/lib/data";
import type { Settings } from "@/lib/types";

// WhatsApp & Contact: edits phone / WhatsApp / email / address through the
// existing settings API. The full settings object is loaded first and sent
// back merged, so other settings are never wiped by this page.

export default function WhatsAppClient() {
  const [settings, setSettings] = useState<Settings>(fallbackSettings);
  const [form, setForm] = useState({
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    whatsappEnabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<"success" | "error">("success");

  useEffect(() => {
    const apply = (s: Settings) => {
      setSettings(s);
      setForm({
        phone: s.phone || "",
        whatsapp: s.whatsapp || "",
        email: s.email || "",
        address: s.address || "",
        whatsappEnabled: s.whatsappEnabled !== false,
      });
    };
    apply(fallbackSettings);
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => {
        if (d.settings) apply({ ...fallbackSettings, ...d.settings });
      })
      .catch(() => {
        /* keep fallback values */
      })
      .finally(() => setLoading(false));
  }, []);

  const waDigits = form.whatsapp.replace(/\D/g, "");
  const waLink = waDigits
    ? `https://wa.me/${waDigits.startsWith("880") ? waDigits : `88${waDigits}`}`
    : "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const next: Settings = {
        ...settings,
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        whatsappEnabled: form.whatsappEnabled,
      };
      await apiFetch("/admin/settings", {
        method: "PUT",
        body: JSON.stringify(next),
      });
      setSettings(next);
      setMsgTone("success");
      setMsg(
        "Saved. The website now shows this phone and WhatsApp number, including the floating WhatsApp button."
      );
    } catch (err) {
      setMsgTone("error");
      setMsg(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const field = (
    key: "phone" | "whatsapp" | "email" | "address",
    label: string,
    placeholder: string,
    help?: string,
    type = "text"
  ) => (
    <div>
      <label className={adminLabel} htmlFor={`wa-${key}`}>
        {label}
      </label>
      <input
        id={`wa-${key}`}
        type={type}
        value={form[key]}
        placeholder={placeholder}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className={adminInput}
      />
      {help && <p className="mt-1 text-xs text-slate-400">{help}</p>}
    </div>
  );

  return (
    <div>
      <PageHeader
        title="WhatsApp & Contact"
        subtitle="The phone and WhatsApp numbers customers use to reach your shop."
      />
      {msg && <Notice tone={msgTone}>{msg}</Notice>}
      {loading && <Notice>Loading contact settings…</Notice>}

      <div className="grid gap-4 lg:grid-cols-3">
        <form onSubmit={submit} className={`${adminCard} p-5 lg:col-span-2`}>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#063d24]">
            <span className="rounded-lg bg-[#e7f4ec] p-1.5 text-[#0a7a3d]">
              <MessageCircle className="h-5 w-5" aria-hidden />
            </span>
            Contact Numbers
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("phone", "Phone number", "01324-197067", "Shown in the header, footer and contact page.")}
            {field(
              "whatsapp",
              "WhatsApp number (with country code)",
              "8801324197067",
              "Used by the floating WhatsApp button and order messages."
            )}
            {field("email", "Email", "khalesproduct@gmail.com", undefined, "email")}
            {field("address", "Address", "পূর্ব রশিদাবাদ, কিশোরগঞ্জ")}
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 font-semibold text-slate-700">
            <input
              type="checkbox"
              className="h-5 w-5 accent-[#0a7a3d]"
              checked={form.whatsappEnabled}
              onChange={(e) =>
                setForm((f) => ({ ...f, whatsappEnabled: e.target.checked }))
              }
            />
            Show the floating WhatsApp button on the website
          </label>
          <button type="submit" disabled={busy} className={`${adminBtn} mt-5`}>
            <Save className="h-4 w-4" aria-hidden />
            {busy ? "Saving…" : "Save contact info"}
          </button>
          <p className="mt-3 text-sm text-slate-500">
            More shop settings (delivery charges, social links, homepage
            sections) are in{" "}
            <Link href="/admin/settings" className="font-bold text-[#0a7a3d] underline">
              Website Settings
            </Link>
            .
          </p>
        </form>

        <section className={`${adminCard} h-fit p-5`}>
          <h2 className="mb-3 font-extrabold text-[#063d24]">Customers see</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#0a7a3d]" aria-hidden />
              {form.phone ? (
                <a href={`tel:${form.phone.replace(/[^+\d]/g, "")}`} className="font-bold text-slate-800 hover:underline">
                  {form.phone}
                </a>
              ) : (
                <span className="text-slate-400">No phone number set</span>
              )}
            </li>
            <li className="flex items-center gap-2.5">
              <MessageCircle className="h-4 w-4 shrink-0 text-[#0a7a3d]" aria-hidden />
              {waLink ? (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-slate-800 hover:underline"
                >
                  WhatsApp: {form.whatsapp}
                </a>
              ) : (
                <span className="text-slate-400">No WhatsApp number set</span>
              )}
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#0a7a3d]" aria-hidden />
              <span className="min-w-0 truncate font-semibold text-slate-700">
                {form.email || "No email set"}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0a7a3d]" aria-hidden />
              <span className="font-semibold text-slate-700">
                {form.address || "No address set"}
              </span>
            </li>
          </ul>
          <p className="mt-4 border-t border-[#eef5f0] pt-3 text-xs text-slate-400">
            Floating WhatsApp button is currently{" "}
            <strong className="text-slate-600">
              {form.whatsappEnabled ? "ON" : "OFF"}
            </strong>
            . Changes apply after you save.
          </p>
        </section>
      </div>
    </div>
  );
}
