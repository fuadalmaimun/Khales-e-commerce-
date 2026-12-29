import type { Metadata } from "next";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে | About Khales Product",
  description:
    "খালেস প্রোডাক্ট (Khales Product) — Al-Hadi Group-এর প্রস্তুতকৃত কাঠের ঘানিতে ভাঙানো খাঁটি সরিষার তেল, মসলা গুঁড়া ও খাঁটি পণ্য, পূর্ব রশিদাবাদ, কিশোরগঞ্জ থেকে সারাদেশে।",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "আমাদের সম্পর্কে | About Khales Product",
    description: "খাঁটি সরিষার তেল ও মসলার বিশ্বস্ত নাম — খালেস প্রোডাক্ট।",
    images: [{ url: "/images/logo.jpg", alt: "খালেস প্রোডাক্ট লোগো" }],
  },
};

import AboutClient from "./AboutClient";

export default async function AboutPage() {
  const s = await getSettings();
  return <AboutClient settings={s} />;
}
