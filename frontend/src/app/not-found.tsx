import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "পেজ পাওয়া যায়নি | 404",
  description: "দুঃখিত, এই পেজটি খালেস প্রোডাক্টে পাওয়া যায়নি।",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <p className="text-7xl" aria-hidden>🔍</p>
      <h1 className="text-3xl font-extrabold text-deep mt-4">পেজটি পাওয়া যায়নি</h1>
      <p className="text-gray-600 mt-2">আপনি যে পেজটি খুঁজছেন সেটি নেই বা সরিয়ে ফেলা হয়েছে।</p>
      <Link href="/" className="btn-primary mt-6">হোমপেজে যান</Link>
    </div>
  );
}
