"use client";
import { Banknote, Droplets, Info, Leaf, ShoppingBag, Tag, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP, taka } from "@/lib/data";
import type { Settings } from "@/lib/types";

export default function AboutClient({ settings: s }: { settings: Settings }) {
  const { t } = useLanguage();
  const rawName = s.shopName || SHOP.name;
  const name = rawName === SHOP.name ? t("brand.name") : rawName;
  const rawTagline = s.tagline || SHOP.tagline;
  const tagline = rawTagline === SHOP.tagline ? t("brand.tagline") : rawTagline;
  const badges = [
    { icon: Leaf, text: t("about.badgePure") },
    { icon: Droplets, text: t("about.badgeGhani") },
    { icon: Truck, text: t("about.badgeDelivery") },
    { icon: Banknote, text: t("common.cod") },
  ];
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-5 flex items-center gap-2.5">
        <Info className="w-8 h-8 text-leaf" aria-hidden />{t("common.about")}
      </h1>
      <Image src="/images/products-group.jpg" alt={t("brand.name")} width={1400} height={800}
        className="w-full h-auto rounded-3xl object-cover" />
      <p className="text-center font-extrabold text-deep text-lg mt-5">{tagline}</p>
      <p className="text-center font-bold text-leaf mt-1 flex items-center justify-center gap-1.5">
        <Tag className="w-4 h-4 shrink-0" aria-hidden />{t("brand.wholesale")}
      </p>
      <div className="mt-6 space-y-4 text-gray-700 leading-relaxed text-lg">
        <p>{t("about.p1", {
          name,
          address: s.address || SHOP.address,
          manufacturer: s.manufacturer || SHOP.manufacturer,
        })}</p>
        <p>{t("about.p2")}</p>
        <p>{t("about.p3", {
          dhaka: taka(s.deliveryDhaka ?? SHOP.deliveryDhaka),
          outside: taka(s.deliveryOutside ?? SHOP.deliveryOutside),
        })}</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-8 text-center">
        {badges.map((b) => (
          <div key={b.text} className="bg-mint rounded-2xl p-4">
            <b.icon className="w-9 h-9 mx-auto text-leaf" aria-hidden />
            <p className="font-bold text-deep mt-1">{b.text}</p>
          </div>
        ))}
      </div>
      <div className="text-center mt-8">
        <Link href="/category/mustard-oil" className="btn-primary inline-flex items-center gap-2">
          <ShoppingBag className="w-5 h-5" aria-hidden />{t("common.viewProducts")}
        </Link>
      </div>
    </div>
  );
}
