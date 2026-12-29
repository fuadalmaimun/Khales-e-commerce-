"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";

const links = [
  { href: "/admin", label: "📊 ড্যাশবোর্ড" },
  { href: "/admin/products", label: "🛍️ পণ্য" },
  { href: "/admin/categories", label: "🗂️ ক্যাটাগরি" },
  { href: "/admin/banners", label: "🖼️ ব্যানার" },
  { href: "/admin/coupons", label: "🎟️ কুপন" },
  { href: "/admin/orders", label: "📦 অর্ডার" },
  { href: "/admin/customers", label: "👥 ক্রেতা" },
  { href: "/admin/settings", label: "⚙️ সেটিংস" },
];

export default function AdminGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.push("/login?next=/admin");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && user.role !== "admin") {
      const t = setTimeout(() => router.push("/"), 2500);
      return () => clearTimeout(t);
    }
  }, [loading, user, router]);

  if (loading || !user) return <p className="text-center py-16 text-gray-500">লোড হচ্ছে…</p>;

  if (user.role !== "admin") {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <p className="text-6xl" aria-hidden>🚫</p>
        <h1 className="text-2xl font-extrabold text-red-600 mt-3">অ্যাক্সেস নেই</h1>
        <p className="text-gray-600 mt-2">এই পেজটি শুধু অ্যাডমিনের জন্য। হোমপেজে ফিরিয়ে নেওয়া হচ্ছে…</p>
        <Link href="/" className="btn-primary mt-5">হোমে যান</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-4 sm:gap-6">
      <aside className="bg-deep text-white rounded-2xl p-3 sm:p-4 h-fit min-w-0 overflow-hidden">
        <h2 className="font-extrabold text-lg mb-3">🛠️ অ্যাডমিন প্যানেল</h2>
        <nav aria-label="অ্যাডমিন মেনু" className="flex md:flex-col gap-1 overflow-x-auto whitespace-nowrap pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`px-3 py-2 rounded-xl font-semibold ${pathname === l.href ? "bg-leaf" : "hover:bg-white/10"}`}>
              {l.label}
            </Link>
          ))}
          <Link href="/" className="px-3 py-2 rounded-xl font-semibold hover:bg-white/10">🌐 সাইট দেখুন</Link>
        </nav>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
