"use client";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { taka } from "@/lib/data";

// GhorerBazar-style floating cart tab stuck to the right edge:
// item count on top, cart total below. Tap opens the cart drawer.
export default function FloatingCartTab() {
  const { count, subtotal, drawerOpen, setDrawerOpen } = useCart();
  const pathname = usePathname();

  if (drawerOpen || pathname.startsWith("/admin") || pathname === "/checkout") return null;

  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      aria-label={`কার্ট খুলুন — ${count}টি পণ্য, মোট ${taka(subtotal)}`}
      className="hidden md:flex fixed right-0 top-1/3 z-40 bg-leaf text-white rounded-l-2xl shadow-lg px-2 py-3 flex-col items-center gap-1 hover:bg-deep transition"
    >
      <span className="relative text-2xl leading-none" aria-hidden>
        🛒
        {count > 0 && (
          <span className="absolute -top-2 -right-3 bg-red-600 text-white text-[10px] font-extrabold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
            {count}
          </span>
        )}
      </span>
      <span className="text-[11px] font-bold leading-none">{count} Items</span>
      <span className="text-xs font-extrabold leading-none bg-white text-leaf rounded-md px-1.5 py-1">
        {taka(subtotal)}
      </span>
    </button>
  );
}
