import type { Metadata } from "next";
import { Heart, Home, WifiOff } from "lucide-react";
import Link from "next/link";
import { T } from "@/components/T";

export const metadata: Metadata = { title: "অফলাইন — খালেস প্রোডাক্ট", robots: { index: false } };

export default function OfflinePage() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo-transparent.png" alt="খালেস প্রোডাক্ট লোগো" className="w-56 mx-auto" />
      <WifiOff className="w-14 h-14 mx-auto mt-6 text-leaf" aria-hidden />
      <h1 className="text-2xl font-extrabold text-deep mt-3"><T k="offline.title" /></h1>
      <p className="text-gray-600 mt-2"><T k="offline.text" /></p>
      <div className="flex gap-3 justify-center mt-6">
        <Link href="/" className="btn-primary inline-flex items-center gap-2"><Home className="w-5 h-5" aria-hidden /><T k="offline.goHome" /></Link>
        <Link href="/wishlist" className="btn-mustard inline-flex items-center gap-2"><Heart className="w-5 h-5" aria-hidden /><T k="common.wishlist" /></Link>
      </div>
    </div>
  );
}
