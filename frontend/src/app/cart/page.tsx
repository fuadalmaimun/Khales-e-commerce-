import type { Metadata } from "next";
import CartClient from "./CartClient";

export const metadata: Metadata = {
  title: "আপনার কার্ট | Shopping Cart",
  description: "খালেস প্রোডাক্টের কার্ট — পছন্দের খাঁটি পণ্য দেখুন ও অর্ডার করুন।",
  alternates: { canonical: "/cart" },
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return <CartClient />;
}
