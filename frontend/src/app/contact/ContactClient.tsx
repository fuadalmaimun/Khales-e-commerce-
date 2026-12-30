"use client";
import { useState } from "react";
import { Mail, MapPin, MessageCircle, Phone, Send, Truck, type LucideIcon } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP, taka } from "@/lib/data";
import type { Settings } from "@/lib/types";

export default function ContactClient({ settings: s }: { settings: Settings }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function sendMessage(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      await apiFetch("/push/message", { method: "POST", body: JSON.stringify(form) });
      setSent(true); setForm({ name: "", phone: "", message: "" });
    } catch { /* keep form */ } finally { setBusy(false); }
  }
  const phone = s.phone || SHOP.phone;
  const whatsapp = String(s.whatsapp || SHOP.whatsapp).replace(/\D/g, "");
  const cards: { icon: LucideIcon; title: string; value: string; href?: string; ltr?: boolean }[] = [
    { icon: Phone, title: t("contact.phoneWhatsapp"), value: phone, href: `tel:+88${phone.replace("-", "")}`, ltr: true },
    { icon: MessageCircle, title: t("contact.whatsappMessage"), value: t("contact.sendMessage"), href: `https://wa.me/${whatsapp}` },
    { icon: Mail, title: t("common.emailLabel"), value: s.email || SHOP.email, href: `mailto:${s.email || SHOP.email}`, ltr: true },
    { icon: MapPin, title: t("contact.address"), value: s.address || SHOP.address },
  ];
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-2 flex items-center gap-2.5">
        <Phone className="w-8 h-8 text-leaf" aria-hidden />{t("contact.title")}
      </h1>
      <p className="text-gray-600 mb-6">
        {t("contact.intro", { manufacturer: s.manufacturer || SHOP.manufacturer })}
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        {cards.map((c) => {
          const inner = (
            <>
              <c.icon className="w-10 h-10 mx-auto text-leaf" aria-hidden />
              <h2 className="font-extrabold text-deep text-lg mt-2">{c.title}</h2>
              <p className="text-gray-700 mt-1 break-all" dir={c.ltr ? "ltr" : undefined}>{c.value}</p>
            </>
          );
          const cls = "bg-cream border border-mint rounded-2xl p-6 text-center block hover:shadow-md transition";
          return c.href ? (
            <a key={c.title} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={cls}>{inner}</a>
          ) : (
            <div key={c.title} className={cls}>{inner}</div>
          );
        })}
      </div>
      <form onSubmit={sendMessage} className="bg-white border border-mint rounded-2xl p-5 mt-6">
        <h2 className="font-extrabold text-deep text-lg flex items-center gap-2"><Send className="w-5 h-5 text-leaf" aria-hidden />Message us</h2>
        {sent && <p className="text-leaf font-bold mt-2">✅ Message sent. We will reply soon, In Sha Allah.</p>}
        <div className="grid sm:grid-cols-2 gap-3 mt-3">
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className="border border-mint rounded-xl px-4 py-3 w-full" />
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone (optional)" dir="ltr" className="border border-mint rounded-xl px-4 py-3 w-full" />
        </div>
        <textarea required rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Your message…" className="border border-mint rounded-xl px-4 py-3 w-full mt-3" />
        <button disabled={busy} className="btn-primary mt-3 inline-flex items-center gap-2"><Send className="w-4 h-4" aria-hidden />Send message</button>
      </form>
      <div className="bg-mint rounded-2xl p-5 mt-6 text-center">
        <p className="font-bold text-deep flex items-center justify-center gap-2">
          <Truck className="w-5 h-5 text-leaf" aria-hidden />{t("contact.deliveryInfo")}
        </p>
        <p className="text-gray-700 mt-1">
          {t("contact.deliveryText", {
            dhaka: taka(s.deliveryDhaka ?? SHOP.deliveryDhaka),
            outside: taka(s.deliveryOutside ?? SHOP.deliveryOutside),
          })}
        </p>
      </div>
    </div>
  );
}
