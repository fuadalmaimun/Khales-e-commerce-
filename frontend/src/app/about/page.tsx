import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { SHOP } from "@/lib/data";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = {
  title: "আমাদের সম্পর্কে | About Khales Product",
  description:
    "খালেস প্রোডাক্ট (Khales Product) — Al-Hadi Group-এর প্রস্তুতকৃত কাঠের ঘানিতে ভাঙানো খাঁটি সরিষার তেল, মসলা গুঁড়া ও খাঁটি পণ্য, পূর্ব রশিদাবাদ, কিশোরগঞ্জ থেকে সারাদেশে।",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "আমাদের সম্পর্কে | About Khales Product",
    description: "খাঁটি সরিষার তেল ও মসলার বিশ্বস্ত নাম — খালেস প্রোডাক্ট।",
    images: [{ url: "/images/logo.jpg", alt: "খালেস প্রোডাক্ট লোগো" }],
  },
};

export default async function AboutPage() {
  const s = await getSettings();
  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-8">
      <h1 className="text-3xl font-extrabold text-deep mb-5">আমাদের সম্পর্কে</h1>
      <Image src="/images/products-group.jpg" alt="খালেস প্রোডাক্টের সব পণ্য একসাথে — সরিষার তেল, মসলা গুঁড়া, আটা ও স্পেশাল তেল" width={1400} height={800}
        className="w-full h-auto rounded-3xl object-cover" />
      <p className="text-center font-extrabold text-deep text-lg mt-5">{s.tagline || SHOP.tagline}</p>
      <p className="text-center font-bold text-leaf mt-1">🏷️ {SHOP.wholesale}</p>
      <div className="mt-6 space-y-4 text-gray-700 leading-relaxed text-lg">
        <p>
          <strong className="text-deep">{s.shopName || SHOP.name} ({s.shopNameEn || SHOP.nameEn})</strong> — নামের মতোই খাঁটি পণ্যের প্রতিশ্রুতি নিয়ে
          আমাদের যাত্রা। {s.address || SHOP.address} থেকে {s.manufacturer || SHOP.manufacturer}-এর তত্ত্বাবধানে প্রস্তুত প্রতিটি পণ্য
          সারাদেশের পরিবারের কাছে পৌঁছে দিচ্ছি।
        </p>
        <p>
          আমাদের সরিষার তেল কাঠের ঘানিতে ভাঙানো — কোনো কেমিক্যাল, কৃত্রিম রং বা ভেজাল ছাড়াই।
          হলুদ, মরিচ, ধনিয়া ও জিরা গুঁড়া বাছাই করা কাঁচামাল থেকে তৈরি, যাতে রান্নায় পান আসল স্বাদ ও ঘ্রাণ।
          এছাড়া রয়েছে লাল গমের আটা, চালের গুঁড়া, তিলের তেল ও কালোজিরার তেল।
        </p>
        <p>
          সারাদেশে ক্যাশ অন ডেলিভারি — পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।
          ঢাকার ভিতরে ডেলিভারি চার্জ ৳{s.deliveryDhaka ?? SHOP.deliveryDhaka}, ঢাকার বাইরে ৳{s.deliveryOutside ?? SHOP.deliveryOutside}।
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-8 text-center">
        {[
          { icon: "🌿", text: "১০০% খাঁটি" },
          { icon: "🪵", text: "কাঠের ঘানির তেল" },
          { icon: "🚚", text: "সারাদেশে ডেলিভারি" },
          { icon: "💵", text: "ক্যাশ অন ডেলিভারি" },
        ].map((b) => (
          <div key={b.text} className="bg-mint rounded-2xl p-4">
            <p className="text-3xl" aria-hidden>{b.icon}</p>
            <p className="font-bold text-deep mt-1">{b.text}</p>
          </div>
        ))}
      </div>
      <div className="text-center mt-8">
        <Link href="/category/mustard-oil" className="btn-primary">পণ্য দেখুন</Link>
      </div>
    </div>
  );
}
