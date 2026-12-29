import type { Metadata } from "next";
import BannersClient from "./BannersClient";

export const metadata: Metadata = {
  title: "Ads / Banners | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <BannersClient />;
}
