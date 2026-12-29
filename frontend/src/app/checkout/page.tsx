import type { Metadata } from "next";
import CheckoutClient from "./CheckoutClient";

export const metadata: Metadata = {
  title: "চেকআউট | Checkout — ক্যাশ অন ডেলিভারি",
  description: "খালেস প্রোডাক্টে অর্ডার সম্পন্ন করুন — ক্যাশ অন ডেলিভারি, বিকাশ ও নগদ পেমেন্ট। সারাদেশে ডেলিভারি।",
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: true },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
