import type { Metadata } from "next";
import CouponsClient from "./CouponsClient";

export const metadata: Metadata = {
  title: "Coupons | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CouponsClient />;
}
