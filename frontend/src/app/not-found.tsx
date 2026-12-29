import type { Metadata } from "next";
import { Compass, Home } from "lucide-react";
import Link from "next/link";
import { T } from "@/components/T";

export const metadata: Metadata = {
  title: "পেজ পাওয়া যায়নি | 404",
  description: "দুঃখিত, এই পেজটি খালেস প্রোডাক্টে পাওয়া যায়নি।",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <Compass className="w-20 h-20 mx-auto text-leaf/60" aria-hidden />
      <h1 className="text-3xl font-extrabold text-deep mt-4"><T k="notFound.title" /></h1>
      <p className="text-gray-600 mt-2"><T k="notFound.text" /></p>
      <Link href="/" className="btn-primary mt-6 inline-flex items-center gap-2"><Home className="w-5 h-5" aria-hidden /><T k="notFound.goHome" /></Link>
    </div>
  );
}
