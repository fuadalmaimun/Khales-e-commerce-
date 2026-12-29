import type { Metadata } from "next";
import { Suspense } from "react";
import ResetPasswordClient from "./ResetPasswordClient";

export const metadata: Metadata = {
  title: "নতুন পাসওয়ার্ড | Reset Password",
  description: "খালেস প্রোডাক্ট অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড সেট করুন।",
  alternates: { canonical: "/reset-password" },
  robots: { index: false, follow: true },
};

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="text-center py-16 text-gray-500">লোড হচ্ছে…</p>}>
      <ResetPasswordClient />
    </Suspense>
  );
}
