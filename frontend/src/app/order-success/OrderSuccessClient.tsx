"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SHOP } from "@/lib/data";

export default function OrderSuccessClient() {
  const orderId = useSearchParams().get("orderId") || "";
  return (
    <div className="max-w-2xl mx-auto px-4 py-16 text-center">
      <p className="text-7xl" aria-hidden>🎉</p>
      <h1 className="text-3xl font-extrabold text-deep mt-4">আলহামদুলিল্লাহ! অর্ডার সফল হয়েছে</h1>
      {orderId && (
        <p className="mt-3 text-lg">আপনার অর্ডার নম্বর: <strong className="text-leaf">{orderId}</strong></p>
      )}
      <p className="text-gray-600 mt-3 leading-relaxed">
        আমাদের টিম শীঘ্রই ফোনে অর্ডারটি নিশ্চিত করবে। পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন (ক্যাশ অন ডেলিভারি)।
        যেকোনো প্রয়োজনে কল/WhatsApp করুন: <strong>{SHOP.phone}</strong>
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
        <Link href="/track-order" className="btn-primary">অর্ডার ট্র্যাক করুন</Link>
        <Link href="/" className="btn-mustard">আরও কেনাকাটা করুন</Link>
      </div>
    </div>
  );
}
