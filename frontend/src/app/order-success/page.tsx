import type { Metadata } from "next";
import { T } from "@/components/T";
import { Suspense } from "react";
import OrderSuccessClient from "./OrderSuccessClient";

export const metadata: Metadata = {
  title: "অর্ডার সফল | Order Success",
  description: "আপনার অর্ডারটি খালেস প্রোডাক্টে সফলভাবে গৃহীত হয়েছে।",
  alternates: { canonical: "/order-success" },
  robots: { index: false, follow: false },
};

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<p className="text-center py-16 text-gray-500"><T k="common.loading" /></p>}>
      <OrderSuccessClient />
    </Suspense>
  );
}
