import type { Metadata } from "next";
import ProfileClient from "./ProfileClient";

export const metadata: Metadata = {
  title: "আমার প্রোফাইল | My Profile",
  description: "খালেস প্রোডাক্ট প্রোফাইল — নাম, মোবাইল ও সংরক্ষিত ডেলিভারি ঠিকানা হালনাগাদ করুন।",
  alternates: { canonical: "/profile" },
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return <ProfileClient />;
}
