"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { markViewed } from "@/lib/idb";
import { useCart } from "@/context/CartContext";
import { SHOP } from "@/lib/data";
import type { Product } from "@/lib/types";

export default function ProductActions({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  useEffect(() => { markViewed(product); }, [product]);

  return (
    <div className="mt-5">
      <div className="flex items-center gap-3">
        <span className="font-semibold">পরিমাণ:</span>
        <button aria-label="কমান" onClick={() => setQty(Math.max(1, qty - 1))} className="w-10 h-10 rounded-full bg-mint font-bold text-lg">−</button>
        <span className="font-extrabold text-lg w-8 text-center">{qty}</span>
        <button aria-label="বাড়ান" onClick={() => setQty(Math.min(product.stock || 99, qty + 1))} className="w-10 h-10 rounded-full bg-mint font-bold text-lg">+</button>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mt-4">
        <button onClick={() => addToCart(product, qty)} disabled={product.stock < 1} className="btn-primary flex-1">
          🛒 কার্টে যোগ করুন
        </button>
        <button onClick={() => { addToCart(product, qty, false); router.push("/checkout"); }} disabled={product.stock < 1} className="btn-mustard flex-1">
          ⚡ এখনই কিনুন
        </button>
      </div>
      <a href={`https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(`আসসালামু আলাইকুম, আমি "${product.name}" অর্ডার করতে চাই।`)}`}
        target="_blank" rel="noreferrer"
        className="block text-center mt-3 py-3 rounded-full border-2 border-[#25D366] text-deep font-bold hover:bg-mint">
        💬 WhatsApp-এ অর্ডার করুন
      </a>
    </div>
  );
}
