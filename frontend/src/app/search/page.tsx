import type { Metadata } from "next";
import { T } from "@/components/T";
import { Suspense } from "react";
import SearchClient from "./SearchClient";

export const metadata: Metadata = {
  title: "পণ্য খুঁজুন | Search Products",
  description: "খালেস প্রোডাক্টে সরিষার তেল, মসলা গুঁড়া ও খাঁটি পণ্য খুঁজুন। Search pure mustard oil and spices at Khales Product.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense fallback={<p className="text-center py-16 text-gray-500"><T k="common.loading" /></p>}>
      <SearchClient />
    </Suspense>
  );
}
