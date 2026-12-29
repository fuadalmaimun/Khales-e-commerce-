import type { Metadata } from "next";
import MyOrdersClient from "./MyOrdersClient";

export const metadata: Metadata = {
  title: "আমার অর্ডার | My Orders",
  description: "খালেস প্রোডাক্টে আপনার সব অর্ডার ও তাদের অবস্থা দেখুন।",
  alternates: { canonical: "/my-orders" },
  robots: { index: false, follow: false },
};

export default function MyOrdersPage() {
  return <MyOrdersClient />;
}
