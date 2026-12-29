"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Ban,
  ClipboardList,
  FolderTree,
  Globe,
  Images,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  TicketPercent,
  Users,
  type LucideIcon,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

// Admin shell: dark slate sidebar + light gray workspace, clearly
// different from the green storefront. Guard logic is unchanged:
// guests go to login, customers are sent back home, only admins pass.

const links: { href: string; icon: LucideIcon; label: string }[] = [
  { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/admin/products", icon: Package, label: "Products" },
  { href: "/admin/categories", icon: FolderTree, label: "Categories" },
  { href: "/admin/banners", icon: Images, label: "Ads / Banners" },
  { href: "/admin/coupons", icon: TicketPercent, label: "Coupons" },
  { href: "/admin/orders", icon: ClipboardList, label: "Orders" },
  { href: "/admin/customers", icon: Users, label: "Customers" },
  { href: "/admin/settings", icon: Settings, label: "Settings" },
];

export default function AdminGuard({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [pendingOrders, setPendingOrders] = useState<number | null>(null);

  useEffect(() => {
    if (!loading && !user) router.push("/login?next=/admin");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && user.role !== "admin") {
      const t = setTimeout(() => router.push("/"), 2500);
      return () => clearTimeout(t);
    }
  }, [loading, user, router]);

  // Pending-order badge in the nav (silent if the API is unreachable).
  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let alive = true;
    apiFetch<{ pendingOrders?: number }>("/admin/stats")
      .then((d) => {
        if (alive && typeof d.pendingOrders === "number") setPendingOrders(d.pendingOrders);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-slate-100 px-4">
        <p className="font-semibold text-slate-500">Loading admin panel…</p>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="bg-slate-100 px-4 py-16">
        <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Ban className="mx-auto h-14 w-14 text-rose-500" aria-hidden />
          <h1 className="mt-3 text-2xl font-extrabold text-rose-600">No access</h1>
          <p className="mt-2 text-slate-600">
            This page is for the admin only. Taking you back to the home page…
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-lg bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700"
          >
            Go to home page
          </Link>
        </div>
      </div>
    );
  }

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const badge = (href: string) =>
    href === "/admin/orders" && pendingOrders ? (
      <span className="ml-auto rounded-full bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-slate-900">
        {pendingOrders}
      </span>
    ) : null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto flex w-full max-w-[1440px] items-stretch">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-slate-900 text-slate-300 md:flex">
          <div className="border-b border-white/10 px-5 py-5">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
              Khales Product
            </p>
            <p className="mt-0.5 text-xl font-extrabold text-white">Admin Panel</p>
          </div>
          <nav aria-label="Admin menu" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg border-l-4 px-3 py-2.5 font-semibold transition ${
                  isActive(l.href)
                    ? "border-amber-400 bg-white/10 text-white"
                    : "border-transparent hover:bg-white/5 hover:text-white"
                }`}
              >
                <l.icon className="h-5 w-5 shrink-0" aria-hidden />
                {l.label}
                {badge(l.href)}
              </Link>
            ))}
          </nav>
          <div className="border-t border-white/10 px-5 py-4 text-sm">
            <p className="truncate font-bold text-white">{user.name}</p>
            <p className="truncate text-slate-400">{user.email}</p>
            <div className="mt-3 flex gap-2">
              <Link
                href="/"
                className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-center font-semibold text-white hover:bg-white/20"
              >
                <Globe className="mr-1.5 inline h-4 w-4 align-[-2px]" aria-hidden />
                View website
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex-1 rounded-lg bg-white/10 px-3 py-2 font-semibold text-white hover:bg-rose-600"
              >
                <LogOut className="mr-1.5 inline h-4 w-4 align-[-2px]" aria-hidden />
                Log out
              </button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobile top bar + horizontal scroll nav */}
          <div className="sticky top-0 z-30 bg-slate-900 text-white md:hidden">
            <div className="flex items-center justify-between gap-3 px-4 pt-3">
              <p className="font-extrabold">
                <span className="text-amber-400">Khales</span> Admin Panel
              </p>
              <div className="flex shrink-0 gap-2 text-sm font-semibold">
                <Link href="/" className="rounded-lg bg-white/10 px-3 py-1.5">
                  <Globe className="mr-1 inline h-4 w-4 align-[-2px]" aria-hidden />
                  Website
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-lg bg-white/10 px-3 py-1.5"
                >
                  <LogOut className="mr-1 inline h-4 w-4 align-[-2px]" aria-hidden />
                  Log out
                </button>
              </div>
            </div>
            <nav
              aria-label="Admin menu"
              className="flex gap-1.5 overflow-x-auto whitespace-nowrap px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ${
                    isActive(l.href)
                      ? "bg-amber-400 text-slate-900"
                      : "bg-white/10 text-slate-200"
                  }`}
                >
                  <l.icon className="h-4 w-4 shrink-0" aria-hidden />
                  {l.label}
                  {l.href === "/admin/orders" && pendingOrders ? (
                    <span
                      className={`rounded-full px-1.5 text-xs font-extrabold ${
                        isActive(l.href)
                          ? "bg-slate-900 text-amber-400"
                          : "bg-amber-400 text-slate-900"
                      }`}
                    >
                      {pendingOrders}
                    </span>
                  ) : null}
                </Link>
              ))}
            </nav>
          </div>

          <section className="mx-auto w-full max-w-[1200px] px-4 py-5 sm:px-6 sm:py-7">
            {children}
          </section>
        </div>
      </div>
    </div>
  );
}
