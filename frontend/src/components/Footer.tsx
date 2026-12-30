"use client";
import {
  Camera, Clapperboard, Globe, Mail, MapPin, MessageCircle, Package,
  Phone, Tag, Truck,
} from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { CategoryIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";
import { fallbackCategories, SHOP, taka } from "@/lib/data";
import { categoryNameFor } from "@/lib/i18n";
import { useSettings } from "@/lib/useSettings";

export default function Footer() {
  const pathname = usePathname();
  const s = useSettings();
  // The admin panel has its own shell (no storefront footer).
  if (pathname.startsWith("/admin")) return null;
  const { lang, t } = useLanguage();
  const phone = s.phone || SHOP.phone;
  const whatsapp = String(s.whatsapp || SHOP.whatsapp).replace(/\D/g, "");
  // Brand/tagline: translated when still the built-in default, admin copy as-is.
  const rawName = s.shopName || SHOP.name;
  const name = rawName === SHOP.name ? t("brand.name") : rawName;
  const rawTagline = s.tagline || SHOP.tagline;
  const tagline = rawTagline === SHOP.tagline ? t("brand.tagline") : rawTagline;
  const contactItem = "flex items-center gap-2";
  const iconCls = "w-4 h-4 shrink-0 text-mustard";
  return (
    <footer className="bg-deep text-white mt-14">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-8 sm:py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src="/images/logo-transparent.png" alt={t("header.logoAlt")} width={150} height={64} className="h-16 w-auto" />
          <p className="mt-3 text-mint text-sm leading-relaxed">{t("footer.blurb", { name })}</p>
          <p className="mt-2 text-sm text-mint">{t("footer.manufacturer", { name: s.manufacturer || SHOP.manufacturer })}</p>
          <p className="mt-1 text-sm font-bold text-mustard flex items-center gap-1.5">
            <Tag className="w-4 h-4 shrink-0" aria-hidden /> {t("brand.wholesale")}
          </p>
        </div>
        <nav aria-label={t("footer.categoryLinks")}>
          <h3 className="font-bold text-lg mb-3">{t("common.categories")}</h3>
          <ul className="space-y-2 text-mint">
            {fallbackCategories.map((c) => (
              <li key={c.slug}>
                <Link className="hover:text-mustard flex items-center gap-2" href={`/category/${c.slug}`}>
                  <CategoryIcon slug={c.slug} className="w-4 h-4 shrink-0" /> {categoryNameFor(lang, c)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label={t("footer.helpLinks")}>
          <h3 className="font-bold text-lg mb-3">{t("footer.help")}</h3>
          <ul className="space-y-2 text-mint">
            <li><Link className="hover:text-mustard flex items-center gap-2" href="/track-order"><Truck className={iconCls} aria-hidden />{t("footer.trackYourOrder")}</Link></li>
            <li><Link className="hover:text-mustard flex items-center gap-2" href="/my-orders"><Package className={iconCls} aria-hidden />{t("common.myOrders")}</Link></li>
            <li><Link className="hover:text-mustard" href="/about">{t("common.about")}</Link></li>
            <li><Link className="hover:text-mustard" href="/contact">{t("common.contact")}</Link></li>
            <li><Link className="hover:text-mustard" href="/login">{t("common.login")}</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="font-bold text-lg mb-3">{t("common.contact")}</h3>
          <ul className="space-y-2 text-mint">
            <li className={contactItem}><MapPin className={iconCls} aria-hidden />{s.address || SHOP.address}</li>
            <li className={contactItem}><Phone className={iconCls} aria-hidden /><a className="hover:text-mustard" href={`tel:+88${phone.replace("-", "")}`} dir="ltr">{phone}</a></li>
            <li className={contactItem}><MessageCircle className={iconCls} aria-hidden /><a className="hover:text-mustard" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp: <span dir="ltr">{phone}</span></a></li>
            <li className={contactItem}><Mail className={iconCls} aria-hidden /><a className="hover:text-mustard break-all" href={`mailto:${s.email || SHOP.email}`} dir="ltr">{s.email || SHOP.email}</a></li>
            <li className={contactItem}><Truck className={iconCls} aria-hidden />{t("footer.deliveryLine", { dhaka: taka(s.deliveryDhaka ?? SHOP.deliveryDhaka), outside: taka(s.deliveryOutside ?? SHOP.deliveryOutside) })}</li>
            {s.facebook ? <li className={contactItem}><Globe className={iconCls} aria-hidden /><a className="hover:text-mustard" href={s.facebook} target="_blank" rel="noreferrer">Facebook Page</a></li> : null}
            {s.instagram ? <li className={contactItem}><Camera className={iconCls} aria-hidden /><a className="hover:text-mustard" href={s.instagram} target="_blank" rel="noreferrer">Instagram</a></li> : null}
            {s.youtube ? <li className={contactItem}><Clapperboard className={iconCls} aria-hidden /><a className="hover:text-mustard" href={s.youtube} target="_blank" rel="noreferrer">YouTube</a></li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/20 text-center text-sm text-mint py-4 px-4">
        {t("footer.rights", { year: new Date().getFullYear(), name })}
      </div>
    </footer>
  );
}
