import type { Metadata } from "next";
import { Suspense } from "react";
import LoginClient from "./LoginClient";

export const metadata: Metadata = {
  title: "লগইন | Login",
  description: "খালেস প্রোডাক্ট অ্যাকাউন্টে লগইন করুন — অর্ডার দেখুন ও ঠিকানা সংরক্ষণ করুন।",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="text-center py-16 text-gray-500">লোড হচ্ছে…</p>}>
      <LoginClient />
    </Suspense>
  );
}
