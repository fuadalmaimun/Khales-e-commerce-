import type { Metadata } from "next";
import ForgotPasswordClient from "./ForgotPasswordClient";

export const metadata: Metadata = {
  title: "পাসওয়ার্ড ভুলে গেছেন | Forgot Password",
  description: "খালেস প্রোডাক্ট অ্যাকাউন্টের পাসওয়ার্ড রিসেটের লিংক ইমেইলে পাঠান।",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: true },
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
