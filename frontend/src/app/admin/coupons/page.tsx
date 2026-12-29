import type { Metadata } from "next";
import CouponsClient from "./CouponsClient";

export const metadata: Metadata = {
  title: "কুপন ব্যবস্থাপনা | Admin Coupons",
  description: "খালেস প্রোডাক্ট অ্যাডমিন প্যানেল।",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CouponsClient />;
}
