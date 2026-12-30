"use client";
import { PackageSearch, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import { fallbackProducts } from "@/lib/data";
import { cacheCatalog, offlineSearch } from "@/lib/idb";
import type { Product } from "@/lib/types";

export default function SearchClient() {
  const { t } = useLanguage();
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
          p.name.toLowerCase().includes(s) || (p.nameEn || "").toLowerCase().includes(s) || (p.nameAr || "").includes(s) || p.category.includes(s)));
      })
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
      <h1 className="text-3xl font-extrabold text-deep mb-4 flex items-center gap-2.5"><Search className="w-8 h-8 text-leaf" aria-hidden />{t("search.title")}</h1>
      <form role="search" className="flex max-w-xl mb-6"
        onSubmit={(e) => { e.preventDefault(); router.push(`/search?q=${encodeURIComponent(input)}`); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} aria-label={t("search.title")}
          placeholder={t("search.placeholder")}
          className="flex-1 min-w-0 border-2 border-leaf rounded-s-full px-4 py-2.5 outline-none" />
        <button className="bg-leaf text-white px-5 sm:px-6 rounded-e-full font-bold hover:bg-deep inline-flex items-center gap-1.5"><Search className="w-4 h-4" aria-hidden />{t("search.btn")}</button>
      </form>
      {loading ? (
        <p className="text-gray-500">{t("search.searching")}</p>
      ) : (
        <>
          <p className="text-gray-600 mb-4">
            {q ? <>“<strong>{q}</strong>” — </> : null}{t("search.results", { count: results.length })}
          </p>
          {results.length === 0 ? (
            <div className="text-center text-gray-500 py-14">
              <PackageSearch className="w-16 h-16 mx-auto text-gray-300" aria-hidden />
              <p className="mt-3">{t("search.noResults")}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
              {results.map((p) => <ProductCard key={p._id} product={p} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
