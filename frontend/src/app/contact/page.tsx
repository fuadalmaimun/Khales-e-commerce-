import type { Metadata } from "next";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = {
  title: "যোগাযোগ | Contact Khales Product",
  description:
    "খালেস প্রোডাক্টে যোগাযোগ করুন — ফোন/WhatsApp 01324-197067, ইমেইল khalesproduct@gmail.com, ঠিকানা পূর্ব রশিদাবাদ, কিশোরগঞ্জ।",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "যোগাযোগ | Contact — খালেস প্রোডাক্ট",
    description: "ফোন/WhatsApp: 01324-197067 — অর্ডার ও যেকোনো জিজ্ঞাসায় যোগাযোগ করুন।",
    images: [{ url: "/images/logo.jpg", alt: "খালেস প্রোডাক্ট লোগো" }],
  },
};

import ContactClient from "./ContactClient";

export default async function ContactPage() {
  const s = await getSettings();
  return <ContactClient settings={s} />;
}
