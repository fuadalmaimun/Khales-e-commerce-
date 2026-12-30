"use client";
// Translated home-page sections (tagline band, trust cards, customer
// reviews, about teaser) as client islands; the home page itself stays
// server-rendered for SEO/data fetching. Review quotes are customer
// content and stay as written.
import { Banknote, Leaf, MessageCircle, MessageSquareQuote, Tag, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Stars } from "@/components/ProductCard";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP, taka } from "@/lib/data";

export function HomeTagline() {
  const { t } = useLanguage();
  return (
    <section aria-label={t("brand.tagline")} className="bg-deep text-white text-center px-4 py-4">
      <p className="font-extrabold text-base sm:text-xl">{t("brand.tagline")}</p>
      <p className="text-mustard font-bold mt-1 flex items-center justify-center gap-1.5 flex-wrap">
        <Tag className="w-4 h-4 shrink-0" aria-hidden />
        {t("brand.wholesale")} — {t("home.orderPhone", { phone: SHOP.phone })}
      </p>
    </section>
  );
}

const homeReviews = [
  { name: "রহিম উদ্দিন, কিশোরগঞ্জ", rating: 5, comment: "তেলের ঘ্রাণটা একদম খাঁটি, ছোটবেলার ঘানির তেলের মতো।" },
  { name: "ফাতেমা বেগম, ঢাকা", rating: 5, comment: "২ দিনে ডেলিভারি পেয়েছি। হলুদ গুঁড়ার রংটা অসাধারণ।" },
  { name: "আব্দুল করিম, ময়মনসিংহ", rating: 5, comment: "দাম অনুযায়ী মান খুব ভালো। পরিবারের সবাই পছন্দ করেছে।" },
];

export function HomeInfo({
  shopName, manufacturer, address, showTrust = true, showReviews = true,
}: { shopName: string; manufacturer: string; address: string; showTrust?: boolean; showReviews?: boolean }) {
  const { t } = useLanguage();
  const name = shopName === SHOP.name ? t("brand.name") : shopName;
  const trust = [
    { icon: Banknote, title: t("home.trustCod"), text: t("home.trustCodText") },
    {
      icon: Truck, title: t("home.trustDelivery"),
      text: t("home.trustDeliveryText", { dhaka: taka(SHOP.deliveryDhaka), outside: taka(SHOP.deliveryOutside) }),
    },
    { icon: Leaf, title: t("home.trustPure"), text: t("home.trustPureText") },
    { icon: MessageCircle, title: t("home.trustWhatsapp"), text: SHOP.phone },
  ];
  return (
    <>
      {showTrust && (<section className="max-w-7xl mx-auto px-3 sm:px-4 py-6" aria-label={t("home.trustPure")}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {trust.map((item) => (
            <div key={item.title} className="bg-mint rounded-2xl p-4 text-center">
              <item.icon className="w-9 h-9 mx-auto text-leaf" aria-hidden />
              <p className="font-bold text-deep mt-1">{item.title}</p>
              <p className="text-sm text-gray-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>)}

      {showReviews && (<section className="bg-cream py-10 mt-6" aria-label={t("home.reviewsHeading")}>
        <div className="max-w-7xl mx-auto px-3 sm:px-4">
          <h2 className="text-2xl font-extrabold text-deep mb-4 text-center flex items-center justify-center gap-2">
            <MessageSquareQuote className="w-6 h-6 text-leaf" aria-hidden />{t("home.reviewsHeading")}
          </h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {homeReviews.map((r) => (
              <blockquote key={r.name} className="bg-white rounded-2xl p-5 shadow-sm">
                <Stars rating={r.rating} />
                <p className="mt-2 text-gray-700">“{r.comment}”</p>
                <footer className="mt-3 font-bold text-deep text-sm">— {r.name}</footer>
              </blockquote>
            ))}
          </div>
          <div className="mt-10 max-w-3xl mx-auto">
            <Image src="/images/products-group.jpg" alt={t("brand.name")}
              width={1400} height={800} className="w-full h-auto rounded-3xl object-cover shadow-sm" />
          </div>
          <div className="text-center mt-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-extrabold text-deep">{t("common.about")}</h2>
            <p className="text-gray-700 mt-2">{t("home.aboutText", { name, manufacturer, address })}</p>
            <p className="font-bold text-leaf mt-1 flex items-center justify-center gap-1.5">
              <Tag className="w-4 h-4 shrink-0" aria-hidden />{t("brand.wholesale")}
            </p>
            <Link href="/about" className="btn-primary mt-4">{t("home.learnMore")}</Link>
          </div>
        </div>
      </section>)}
    </>
  );
}
