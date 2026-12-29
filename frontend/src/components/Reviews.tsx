"use client";
import { MessageSquareText, Send, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Stars } from "@/components/ProductCard";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { apiFetch } from "@/lib/api";
import type { Product, Review } from "@/lib/types";

export default function Reviews({ product }: { product: Product }) {
  const { user } = useAuth();
  const { t } = useLanguage();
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
      setMsg(t("reviews.thanks"));
    } catch (err) {
      setMsg(err instanceof Error ? err.message : t("reviews.failed"));
    } finally { setBusy(false); }
  }

  return (
    <section aria-label={t("reviews.heading", { count: reviews.length })} className="mt-10">
      <h2 className="text-2xl font-extrabold text-deep mb-4 flex items-center gap-2"><MessageSquareText className="w-6 h-6 text-leaf" aria-hidden />{t("reviews.heading", { count: reviews.length })}</h2>
      <div className="space-y-3">
        {reviews.length === 0 && <p className="text-gray-500">{t("reviews.empty")}</p>}
        {reviews.map((r, i) => (
          <article key={r._id || i} className="bg-cream border border-mint rounded-2xl p-4">
            <div className="flex items-center gap-2">
              <span className="font-bold text-deep">{r.name || t("reviews.customer")}</span>
              <Stars rating={r.rating} />
            </div>
            <p className="text-gray-700 mt-1">{r.comment}</p>
          </article>
        ))}
      </div>

      {user ? (
        <form onSubmit={submit} className="mt-6 bg-mint/50 rounded-2xl p-5">
          <h3 className="font-bold text-deep mb-3">{t("reviews.yourReview")}</h3>
          <div className="flex gap-1 mb-3" role="radiogroup" aria-label={t("reviews.chooseRating")} dir="ltr">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} aria-label={t("reviews.star", { n })}
                aria-checked={rating === n} role="radio" className="p-0.5">
                <Star aria-hidden className={`w-8 h-8 ${n <= rating ? "text-mustard fill-mustard" : "text-gray-300 fill-gray-200"}`} />
              </button>
            ))}
          </div>
          <label className="label" htmlFor="review-comment">{t("reviews.comment")}</label>
          <textarea id="review-comment" required value={comment} onChange={(e) => setComment(e.target.value)}
            className="field" rows={3} placeholder={t("reviews.commentPlaceholder")} />
          {msg && <p className="mt-2 text-sm font-semibold text-deep">{msg}</p>}
          <button disabled={busy} className="btn-primary mt-3 inline-flex items-center gap-2"><Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden />{busy ? t("reviews.sending") : t("reviews.submit")}</button>
        </form>
      ) : (
        <p className="mt-6 bg-mint/50 rounded-2xl p-5">
          {t("reviews.loginBefore")}<Link href="/login" className="text-leaf font-bold underline">{t("reviews.loginLink")}</Link>{t("reviews.loginAfter")}
        </p>
      )}
    </section>
  );
}
