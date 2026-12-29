import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "অফলাইন — খালেস প্রোডাক্ট", robots: { index: false } };

export default function OfflinePage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo-transparent.png" alt="খালেস প্রোডাক্ট লোগো" className="w-56 mx-auto" />
      <h1 className="text-2xl font-extrabold text-deep mt-6">ইন্টারনেট নেই 📴</h1>
      <p className="text-gray-600 mt-2">
        আপনি অফলাইন আছেন। আগে দেখা পণ্য, কার্ট আর wishlist অ্যাপে সেভ আছে —
        ইন্টারনেট ফিরলেই সব নিজে নিজে আপডেট হয়ে যাবে।
      </p>
      <div className="flex gap-3 justify-center mt-6">
        <Link href="/" className="btn-primary">হোমে যান</Link>
        <Link href="/wishlist" className="btn-mustard">Wishlist</Link>
      </div>
    </div>
  );
}
