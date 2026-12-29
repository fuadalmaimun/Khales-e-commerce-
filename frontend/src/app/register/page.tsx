import type { Metadata } from "next";
import RegisterClient from "./RegisterClient";

export const metadata: Metadata = {
  title: "নতুন অ্যাকাউন্ট | Register",
  description: "খালেস প্রোডাক্টে ফ্রি অ্যাকাউন্ট খুলুন — সহজে অর্ডার করুন, ঠিকানা সংরক্ষণ করুন।",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  return <RegisterClient />;
}
