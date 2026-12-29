"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { wishlistItems } from "@/lib/idb";
import type { Product } from "@/lib/types";

export default function WishlistPage() {
  const [items, setItems] = useState<Product[] | null>(null);
  useEffect(() => { wishlistItems().then(setItems).catch(() => setItems([])); }, []);
  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-4">❤️ আমার Wishlist</h1>
      {items === null ? (
        <p className="text-gray-500">লোড হচ্ছে…</p>
      ) : items.length === 0 ? (
        <div className="text-center py-14">
          <p className="text-gray-500 mb-4">Wishlist খালি। পণ্যের কার্ডে ❤️ চাপ দিয়ে পছন্দের পণ্য রাখুন — অফলাইনেও থাকবে।</p>
          <Link href="/search" className="btn-primary">পণ্য দেখুন</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          {items.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
