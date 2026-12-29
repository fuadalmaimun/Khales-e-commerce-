"use client";
import Link from "next/link";
import { useState } from "react";
import { Stars } from "@/components/ProductCard";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type { Product, Review } from "@/lib/types";

export default function Reviews({ product }: { product: Product }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>(product.reviews || []);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      await apiFetch(`/products/${product._id}/reviews`, {
        method: "POST", body: JSON.stringify({ rating, comment }),
      });
      setReviews([{ name: user?.name, rating, comment }, ...reviews]);
      setComment("");
      setMsg("ধন্যবাদ! আপনার রিভিউ যোগ হয়েছে।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "রিভিউ দেওয়া যায়নি, আবার চেষ্টা করুন।");
    } finally { setBusy(false); }
  }

  return (
    <section aria-label="ক্রেতাদের রিভিউ" className="mt-10">
      <h2 className="text-2xl font-extrabold text-deep mb-4">ক্রেতাদের রিভিউ ({reviews.length})</h2>
      <div className="space-y-3">
        {reviews.length === 0 && <p className="text-gray-500">এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই দিন!</p>}
        {reviews.map((r, i) => (
          <article key={r._id || i} className="bg-cream border border-mint rounded-2xl p-4">
            <div className="flex items-center gap-2">
              <span className="font-bold text-deep">{r.name || "ক্রেতা"}</span>
              <Stars rating={r.rating} />
            </div>
            <p className="text-gray-700 mt-1">{r.comment}</p>
          </article>
        ))}
      </div>

      {user ? (
        <form onSubmit={submit} className="mt-6 bg-mint/50 rounded-2xl p-5">
          <h3 className="font-bold text-deep mb-3">আপনার রিভিউ দিন</h3>
          <div className="flex gap-1 mb-3" role="radiogroup" aria-label="রেটিং বেছে নিন">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} স্টার`}
                className={`text-3xl ${n <= rating ? "text-mustard" : "text-gray-300"}`}>★</button>
            ))}
          </div>
          <label className="label" htmlFor="review-comment">মন্তব্য</label>
          <textarea id="review-comment" required value={comment} onChange={(e) => setComment(e.target.value)}
            className="field" rows={3} placeholder="পণ্যটি কেমন লেগেছে লিখুন…" />
          {msg && <p className="mt-2 text-sm font-semibold text-deep">{msg}</p>}
          <button disabled={busy} className="btn-primary mt-3">{busy ? "পাঠানো হচ্ছে…" : "রিভিউ পাঠান"}</button>
        </form>
      ) : (
        <p className="mt-6 bg-mint/50 rounded-2xl p-5">
          রিভিউ দিতে <Link href="/login" className="text-leaf font-bold underline">লগইন করুন</Link>।
        </p>
      )}
    </section>
  );
}
