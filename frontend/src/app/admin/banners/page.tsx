import type { Metadata } from "next";
import BannersClient from "./BannersClient";

export const metadata: Metadata = {
  title: "ব্যানার ব্যবস্থাপনা | Admin Banners",
  description: "খালেস প্রোডাক্ট অ্যাডমিন প্যানেল।",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <BannersClient />;
}
