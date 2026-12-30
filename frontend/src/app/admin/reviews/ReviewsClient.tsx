"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Package, Search, Star } from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeader,
  adminCard,
  adminInput,
  formatDate,
} from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import type { Product } from "@/lib/types";

// Reviews Management. There is no admin reviews endpoint in the API spec,
// so this first tries GET /admin/reviews and otherwise lists the reviews
// embedded in the public products endpoint, read-only, and says so.

interface AdminReview {
  key: string;
  name: string;
  rating: number;
  comment: string;
  createdAt?: string;
  productName?: string;
  productSlug?: string;
  productImage?: string;
}

type RawReview = {
  _id?: string;
  name?: string;
  rating?: number;
  comment?: string;
  createdAt?: string;
  productName?: string;
  product?: string | { name?: string; slug?: string; image?: string };
};

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`h-4 w-4 ${
            n <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "fill-slate-200 text-slate-200"
          }`}
        />
      ))}
    </span>
  );
}

export default function ReviewsClient() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readOnly, setReadOnly] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const d = await apiFetch<{ reviews: RawReview[] }>("/admin/reviews");
        if (!alive) return;
        setReviews(
          (d.reviews || []).map((r, i) => ({
            key: r._id || `r-${i}`,
            name: r.name || "Customer",
            rating: r.rating || 0,
            comment: r.comment || "",
            createdAt: r.createdAt,
            productName:
              r.productName ||
              (typeof r.product === "object" ? r.product?.name : undefined),
            productSlug: typeof r.product === "object" ? r.product?.slug : undefined,
            productImage: typeof r.product === "object" ? r.product?.image : undefined,
          }))
        );
      } catch {
        // No admin endpoint: fall back to reviews on the public products list.
        try {
          const d = await apiFetch<{ products: Product[] }>("/products");
          if (!alive) return;
          const flat: AdminReview[] = [];
          (d.products || []).forEach((p) => {
            (p.reviews || []).forEach((r, i) => {
              flat.push({
                key: r._id || `${p._id}-${i}`,
                name: r.name || "Customer",
                rating: r.rating || 0,
                comment: r.comment || "",
                createdAt: r.createdAt,
                productName: p.name,
                productSlug: p.slug,
                productImage: p.image,
              });
            });
          });
          flat.sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
          );
          setReviews(flat);
          setReadOnly(true);
        } catch (err) {
          if (alive) {
            setError(
              err instanceof Error ? err.message : "Could not load reviews."
            );
          }
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reviews;
    return reviews.filter((r) =>
      `${r.name} ${r.comment} ${r.productName || ""}`.toLowerCase().includes(q)
    );
  }, [reviews, search]);

  const avg = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : null;

  return (
    <div>
      <PageHeader
        title="Reviews Management"
        subtitle="What customers wrote about your products."
        action={
          <span className="rounded-full bg-[#063d24] px-3.5 py-1.5 text-sm font-extrabold text-white">
            {reviews.length} total
            {avg != null ? ` · ${avg.toFixed(1)}★ average` : ""}
          </span>
        }
      />
      {error && <Notice tone="error">{error}</Notice>}
      {readOnly && !error && (
        <Notice>
          Read-only for now: reviews come from the public product pages. There
          is no admin option to hide or delete a review yet.
        </Notice>
      )}

      <div className={`${adminCard} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef5f0] px-5 py-3.5">
          <h2 className="font-extrabold text-[#063d24]">
            All reviews{" "}
            <span className="font-semibold text-slate-400">
              ({shown.length}
              {search ? ` of ${reviews.length}` : ""})
            </span>
          </h2>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search reviews…"
              aria-label="Search reviews"
              className={`${adminInput} !w-60 !rounded-full !py-2 pl-9`}
            />
          </div>
        </div>
        {loading ? (
          <p className="px-5 py-8 text-center font-semibold text-slate-500">Loading…</p>
        ) : shown.length === 0 ? (
          <EmptyState>
            {search
              ? `No review matches “${search}”.`
              : "No reviews yet. When customers review a product, it will show here."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-[#eef5f0]">
            {shown.map((r) => (
              <li key={r.key} className="flex gap-3 px-5 py-4">
                {r.productImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.productImage}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl border border-[#eef5f0] object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e7f4ec] text-[#0a7a3d]">
                    <Package className="h-5 w-5" aria-hidden />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-extrabold text-slate-900">{r.name}</span>
                    <Stars rating={r.rating} />
                    <span className="text-xs font-semibold text-slate-400">
                      {formatDate(r.createdAt)}
                    </span>
                  </div>
                  {r.productName && (
                    <p className="mt-0.5 text-sm font-semibold text-[#0a7a3d]">
                      {r.productSlug ? (
                        <Link href={`/product/${r.productSlug}`} className="hover:underline">
                          {r.productName}
                        </Link>
                      ) : (
                        r.productName
                      )}
                    </p>
                  )}
                  <p className="mt-1 whitespace-pre-wrap text-slate-700">
                    {r.comment || <span className="text-slate-400">No comment written.</span>}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
