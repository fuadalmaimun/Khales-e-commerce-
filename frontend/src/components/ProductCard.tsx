"use client";
import { Heart, ShoppingCart, Star, Tag, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CategoryIcon } from "@/components/icons";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { taka } from "@/lib/data";
import { inWishlist, toggleWishlist } from "@/lib/idb";
import type { Product } from "@/lib/types";

export function Stars({ rating = 0 }: { rating?: number }) {
  const { t } = useLanguage();
  const full = Math.round(rating);
  return (
    <span aria-label={t("common.rating", { rating })} className="inline-flex items-center gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`w-4 h-4 ${n <= full ? "text-mustard fill-mustard" : "text-gray-300 fill-gray-200"}`}
        />
      ))}
    </span>
  );
}

// Product card (reference design): yellow "Best Selling" badge, green
// circle discount badge with the amount saved, green price + struck old
// price, green "Save ৳X" pill, Add To Cart + Buy Now side by side.
// Product names stay exactly as in the catalogue in every language.
export default function ProductCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const router = useRouter();
  const save = product.oldPrice && product.oldPrice > product.price
    ? product.oldPrice - product.price : 0;
  const outOfStock = product.stock < 1;
  const reviewCount = product.numReviews ?? product.reviews?.length ?? 0;
  const rating = reviewCount > 0 && product.rating ? product.rating : 0;
  const [imgError, setImgError] = useState(false);
  const [wished, setWished] = useState(false);
  useEffect(() => { inWishlist(product._id).then(setWished).catch(() => {}); }, [product._id]);

  return (
    <article className="min-w-0 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
      <div className="relative shrink-0">
        <button type="button" aria-label={wished ? t("product.wishlistRemove") : t("product.wishlistAdd")}
          aria-pressed={wished}
          onClick={() => toggleWishlist(product).then(setWished).catch(() => {})}
          className="absolute top-12 sm:top-14 end-2 z-20 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center">
          <Heart aria-hidden className={`w-5 h-5 ${wished ? "text-red-600 fill-red-600" : "text-leaf"}`} />
        </button>
      <Link href={`/product/${product.slug}`} className="block relative">
        {product.bestSelling && (
          <span className="absolute top-2.5 end-2 z-10 bg-yellow-400 text-gray-900 text-[10px] sm:text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow inline-flex items-center gap-1">
            <Star className="w-3 h-3 fill-gray-900" aria-hidden />{t("common.bestSelling")}
          </span>
        )}
        {save > 0 && (
          <span
            aria-label={t("product.discountAria", { amount: save })}
            className="absolute -top-1 start-2 z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-deep text-white shadow-md ring-2 ring-white flex flex-col items-center justify-center leading-none"
          >
            <span className="text-[13px] sm:text-[15px] font-extrabold" dir="ltr">{save}৳</span>
            <span className="text-[8px] sm:text-[9px] font-bold mt-0.5">Discount</span>
          </span>
        )}
        {product.image && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image} alt={product.name} onError={() => setImgError(true)} className="w-full h-40 min-[400px]:h-44 sm:h-60 object-cover bg-mint" loading="lazy" />
        ) : (
          <div className="w-full h-40 min-[400px]:h-44 sm:h-60 bg-gradient-to-br from-mint to-cream flex items-center justify-center" role="img" aria-label={product.name}>
            <CategoryIcon slug={product.category} className="w-16 h-16 text-leaf/60" />
          </div>
        )}
      </Link>
      </div>

      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-extrabold text-gray-900 leading-snug text-sm sm:text-lg min-h-[2.6em] line-clamp-2">
            {product.name}
          </h3>
        </Link>

        {rating > 0 && (
          <p className="mt-1 flex items-center gap-1 text-xs sm:text-sm font-bold text-gray-700" dir="ltr">
            <Star className="w-4 h-4 text-leaf fill-leaf" aria-hidden />
            {rating.toFixed(1)}
            <span className="font-medium text-gray-500">({reviewCount} reviews)</span>
          </p>
        )}

        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-leaf text-xl sm:text-2xl font-extrabold">{taka(product.price)}</span>
          {save > 0 && (
            <span className="text-gray-400 line-through text-xs sm:text-sm">{taka(product.oldPrice!)}</span>
          )}
        </p>

        <div className="mt-1.5 min-h-[1.5rem]">
          {save > 0 ? (
            <span className="inline-flex items-center gap-1 bg-mint text-leaf text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full">
              <Tag className="w-3.5 h-3.5" aria-hidden />{t("common.save", { amount: taka(save) })}
            </span>
          ) : outOfStock ? (
            <span className="inline-block bg-red-50 text-red-600 text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-full">
              {t("common.outOfStock")}
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-2.5 grid grid-cols-2 gap-1.5 sm:gap-2">
          <button
            onClick={() => addToCart(product)}
            disabled={outOfStock}
            className="h-11 sm:h-12 px-1 rounded-xl border-2 border-leaf text-leaf bg-white text-[11px] min-[400px]:text-xs sm:text-sm font-extrabold leading-tight hover:bg-mint disabled:opacity-50 transition flex items-center justify-center gap-1"
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden />
            <span>{t("common.addToCart")}</span>
          </button>
          <button
            onClick={() => { addToCart(product, 1, false); router.push("/checkout"); }}
            disabled={outOfStock}
            className="h-11 sm:h-12 px-1 rounded-xl bg-deep text-white text-[11px] min-[400px]:text-xs sm:text-sm font-extrabold leading-tight hover:bg-leaf disabled:opacity-50 transition flex items-center justify-center gap-1"
          >
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden />
            <span>{t("common.buyNow")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

// Top Selling wide horizontal card (GhorerBazar reference): image left,
// name/price/save/buttons right, red discount circle, Best Selling tag.
export function TopSellingCard({ product }: { product: Product }) {
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const router = useRouter();
  const save = product.oldPrice && product.oldPrice > product.price ? product.oldPrice - product.price : 0;
  const outOfStock = product.stock < 1;
  const [imgError, setImgError] = useState(false);
  return (
    <article className="relative min-w-0 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex">
      {product.bestSelling && (
        <span className="absolute top-0 end-0 z-10 bg-red-600 text-white text-[10px] sm:text-[11px] font-extrabold px-2.5 py-1 rounded-bl-xl inline-flex items-center gap-1">
          <Star className="w-3 h-3 fill-white" aria-hidden />{t("common.bestSelling")}
        </span>
      )}
      <Link href={`/product/${product.slug}`} className="relative shrink-0 w-[38%] sm:w-[42%] block">
        {save > 0 && (
          <span aria-label={t("product.discountAria", { amount: save })}
            className="absolute top-2 end-2 z-10 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-600 text-white shadow-md ring-2 ring-white flex flex-col items-center justify-center leading-none">
            <span className="text-[13px] sm:text-[15px] font-extrabold" dir="ltr">{save}tk</span>
            <span className="text-[8px] sm:text-[9px] font-bold mt-0.5">DISCOUNT</span>
          </span>
        )}
        {product.image && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image} alt={product.name} onError={() => setImgError(true)} loading="lazy" decoding="async"
            className="w-full h-full min-h-[170px] sm:min-h-[210px] object-cover bg-mint" />
        ) : (
          <div className="w-full h-full min-h-[170px] sm:min-h-[210px] bg-gradient-to-br from-mint to-cream flex items-center justify-center" role="img" aria-label={product.name}>
            <CategoryIcon slug={product.category} className="w-16 h-16 text-leaf/60" />
          </div>
        )}
      </Link>
      <div className="flex-1 min-w-0 p-3 sm:p-5 flex flex-col justify-center">
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-extrabold text-gray-900 leading-snug text-base sm:text-xl line-clamp-2">{product.name}</h3>
        </Link>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-leaf text-xl sm:text-2xl font-extrabold">{taka(product.price)}</span>
          {save > 0 && <span className="text-gray-400 line-through text-sm">{taka(product.oldPrice!)}</span>}
        </p>
        <div className="mt-1.5 min-h-[1.5rem]">
          {save > 0 ? (
            <span className="inline-flex items-center gap-1 bg-mint text-leaf text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full">
              <Tag className="w-3.5 h-3.5" aria-hidden />{t("common.save", { amount: taka(save) })}
            </span>
          ) : outOfStock ? (
            <span className="inline-block bg-red-50 text-red-600 text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-full">{t("common.outOfStock")}</span>
          ) : null}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:gap-2 max-w-sm">
          <button onClick={() => addToCart(product)} disabled={outOfStock}
            className="h-11 px-1 rounded-xl border-2 border-leaf text-leaf bg-white text-[11px] sm:text-sm font-extrabold hover:bg-mint disabled:opacity-50 transition flex items-center justify-center gap-1">
            <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden /><span>{t("common.addToCart")}</span>
          </button>
          <button onClick={() => { addToCart(product, 1, false); router.push("/checkout"); }} disabled={outOfStock}
            className="h-11 px-1 rounded-xl bg-deep text-white text-[11px] sm:text-sm font-extrabold hover:bg-leaf disabled:opacity-50 transition flex items-center justify-center gap-1">
            <ShoppingCart className="w-4 h-4 shrink-0" aria-hidden /><span>{t("common.buyNow")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
