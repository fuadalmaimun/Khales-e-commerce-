"use client";
import { ShoppingCart } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { taka } from "@/lib/data";

// Floating cart tab stuck to the inline-end edge (mirrors in RTL):
// item count on top, cart total below. Tap opens the cart drawer.
export default function FloatingCartTab() {
  const { count, subtotal, drawerOpen, setDrawerOpen } = useCart();
  const pathname = usePathname();
  const { t } = useLanguage();

  if (drawerOpen || pathname.startsWith("/admin") || pathname === "/checkout") return null;

  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      aria-label={t("floatingCart.aria", { count, total: taka(subtotal) })}
      className="hidden md:flex fixed end-0 top-1/3 z-40 bg-leaf text-white rounded-s-2xl shadow-lg px-2 py-3 flex-col items-center gap-1 hover:bg-deep transition"
    >
      <span className="relative leading-none" aria-hidden>
        <ShoppingCart className="w-7 h-7" />
        {count > 0 && (
          <span className="absolute -top-2 -end-3 bg-red-600 text-white text-[10px] font-extrabold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
            {count}
          </span>
        )}
      </span>
      <span className="text-[11px] font-bold leading-none">{t("common.items", { count })}</span>
      <span className="text-xs font-extrabold leading-none bg-white text-leaf rounded-md px-1.5 py-1">
        {taka(subtotal)}
      </span>
    </button>
  );
}
