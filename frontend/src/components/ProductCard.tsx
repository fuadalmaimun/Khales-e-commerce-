"use client";
import { Heart, ShoppingCart, Star, Zap } from "lucide-react";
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

// Product card: image on top, red "Best Selling" badge (admin flag), red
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
  const [imgError, setImgError] = useState(false);
  const [wished, setWished] = useState(false);
  useEffect(() => { inWishlist(product._id).then(setWished).catch(() => {}); }, [product._id]);

  return (
    <article className="min-w-0 bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
      <div className="relative shrink-0">
        <button type="button" aria-label={wished ? t("product.wishlistRemove") : t("product.wishlistAdd")}
          aria-pressed={wished}
          onClick={() => toggleWishlist(product).then(setWished).catch(() => {})}
          className="absolute bottom-2 end-2 z-20 w-9 h-9 rounded-full bg-white/95 shadow flex items-center justify-center">
          <Heart aria-hidden className={`w-5 h-5 ${wished ? "text-red-600 fill-red-600" : "text-gray-500"}`} />
        </button>
      <Link href={`/product/${product.slug}`} className="block relative">
        {product.bestSelling && (
          <span className="absolute top-2 end-0 z-10 bg-red-600 text-white text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide px-2 py-1 rounded-s-full shadow">
            {t("common.bestSelling")}
          </span>
        )}
        {save > 0 && (
          <span
            aria-label={t("product.discountAria", { amount: save })}
            className="absolute top-2 start-2 z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-red-600 text-white shadow flex flex-col items-center justify-center leading-none"
          >
            <span className="text-[11px] sm:text-[13px] font-extrabold" dir="ltr">{save}tk</span>
            <span className="text-[7px] sm:text-[8px] font-bold tracking-wider mt-0.5">{t("common.discount")}</span>
          </span>
        )}
        {product.image && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image} alt={product.name} onError={() => setImgError(true)} className="w-full h-32 sm:h-48 object-cover bg-mint" loading="lazy" />
        ) : (
          <div className="w-full h-32 sm:h-48 bg-gradient-to-br from-mint to-cream flex items-center justify-center" role="img" aria-label={product.name}>
            <CategoryIcon slug={product.category} className="w-16 h-16 text-leaf/60" />
          </div>
        )}
      </Link>
      </div>

      <div className="p-2.5 sm:p-3.5 flex flex-col flex-1">
        <Link href={`/product/${product.slug}`}>
          <h3 className="font-semibold text-gray-800 leading-snug text-sm sm:text-base min-h-[2.6em] line-clamp-2">
            {product.name}
          </h3>
        </Link>

        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="text-leaf text-lg sm:text-xl font-extrabold">{taka(product.price)}</span>
          {save > 0 && (
            <span className="text-gray-400 line-through text-xs sm:text-sm">{taka(product.oldPrice!)}</span>
          )}
        </p>

        <div className="mt-1.5 min-h-[1.5rem]">
          {save > 0 ? (
            <span className="inline-block bg-mint text-leaf text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-full">
              {t("common.save", { amount: taka(save) })}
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
            className="py-2 sm:py-2.5 px-1 rounded-lg sm:rounded-xl border-2 border-leaf text-leaf bg-white text-[10px] min-[400px]:text-[11px] sm:text-sm font-extrabold leading-tight hover:bg-mint disabled:opacity-50 transition flex items-center justify-center gap-1"
          >
            <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden />
            <span>{t("common.addToCart")}</span>
          </button>
          <button
            onClick={() => { addToCart(product, 1, false); router.push("/checkout"); }}
            disabled={outOfStock}
            className="py-2 sm:py-2.5 px-1 rounded-lg sm:rounded-xl bg-leaf text-white text-[10px] min-[400px]:text-[11px] sm:text-sm font-extrabold leading-tight hover:bg-deep disabled:opacity-50 transition flex items-center justify-center gap-1"
          >
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden />
            <span>{t("common.buyNow")}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
