"use client";
import { PartyPopper, ShoppingBag, Truck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { SHOP } from "@/lib/data";

export default function OrderSuccessClient() {
  const orderId = useSearchParams().get("orderId") || "";
  const { t } = useLanguage();
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <PartyPopper className="w-20 h-20 mx-auto text-leaf" aria-hidden />
      <h1 className="text-3xl font-extrabold text-deep mt-4">{t("success.title")}</h1>
      {orderId && (
        <p className="mt-3 text-lg">{t("success.orderNumber")} <strong className="text-leaf" dir="ltr">{orderId}</strong></p>
      )}
      <p className="text-gray-600 mt-3 leading-relaxed">{t("success.text", { phone: SHOP.phone })}</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
        <Link href="/track-order" className="btn-primary inline-flex items-center justify-center gap-2"><Truck className="w-5 h-5" aria-hidden />{t("footer.trackYourOrder")}</Link>
        <Link href="/" className="btn-mustard inline-flex items-center justify-center gap-2"><ShoppingBag className="w-5 h-5" aria-hidden />{t("common.continueShopping")}</Link>
      </div>
    </div>
  );
}
