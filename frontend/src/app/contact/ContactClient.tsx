"use client";
import { Mail, MapPin, MessageCircle, Phone, Truck, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP, taka } from "@/lib/data";
import type { Settings } from "@/lib/types";

export default function ContactClient({ settings: s }: { settings: Settings }) {
  const { t } = useLanguage();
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
