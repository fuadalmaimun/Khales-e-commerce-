"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { apiFetch } from "@/lib/api";
import { fallbackProducts } from "@/lib/data";
import { cacheCatalog, offlineSearch } from "@/lib/idb";
import type { Product } from "@/lib/types";

export default function SearchClient() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const [input, setInput] = useState(q);
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setInput(q);
    setLoading(true);
    apiFetch<{ products: Product[] }>(`/products?search=${encodeURIComponent(q)}`)
      .then((d) => {
        setResults(d.products || []);
        if (!q && d.products?.length) cacheCatalog(d.products, []);
      })
      .catch(async () => {
        const cached = await offlineSearch(q).catch(() => []);
        if (cached.length) { setResults(cached); return; }
        const s = q.toLowerCase();
        setResults(fallbackProducts.filter((p) =>
          p.name.toLowerCase().includes(s) || (p.nameEn || "").toLowerCase().includes(s) || p.category.includes(s)));
      })
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-3xl font-extrabold text-deep mb-4">পণ্য খুঁজুন</h1>
      <form role="search" className="flex max-w-xl mb-6"
        onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(input)}`); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} aria-label="পণ্য খুঁজুন"
          placeholder="যেমন: সরিষার তেল, হলুদ, mustard oil…"
          className="flex-1 min-w-0 border-2 border-leaf rounded-l-full px-4 py-2.5 outline-none" />
        <button className="bg-leaf text-white px-6 rounded-r-full font-bold hover:bg-deep">খুঁজুন</button>
      </form>
      {loading ? (
        <p className="text-gray-500">খোঁজা হচ্ছে…</p>
      ) : (
        <>
          <p className="text-gray-600 mb-4">
            {q ? <>“<strong>{q}</strong>” — </> : null}{results.length}টি পণ্য পাওয়া গেছে
          </p>
          {results.length === 0 ? (
            <p className="text-center text-gray-500 py-14">দুঃখিত, কোনো পণ্য পাওয়া যায়নি। অন্য নামে খুঁজে দেখুন।</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
              {results.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
