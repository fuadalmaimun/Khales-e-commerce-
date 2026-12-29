"use client";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { recentlyViewed } from "@/lib/idb";
import type { Product } from "@/lib/types";

export default function RecentlyViewed() {
  const [items, setItems] = useState<Product[]>([]);
  useEffect(() => { recentlyViewed().then(setItems).catch(() => {}); }, []);
  if (!items.length) return null;
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-4 py-5" aria-label="সম্প্রতি দেখা পণ্য">
      <h2 className="text-xl sm:text-2xl font-extrabold text-deep mb-4">
        সম্প্রতি দেখেছেন <span className="text-sm font-bold text-leaf">Recently Viewed</span>
      </h2>
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
        {items.map((p) => (
          <div key={p._id} className="w-40 sm:w-52 shrink-0 snap-start">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
