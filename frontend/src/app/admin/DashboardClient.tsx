"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Banknote,
  CalendarDays,
  CircleDollarSign,
  ClipboardList,
  Clock,
  FolderTree,
  Images,
  Package,
  RefreshCw,
  Settings,
  TicketPercent,
  TriangleAlert,
  TrendingUp,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeader,
  Panel,
  StatusBadge,
  adminBtnGhost,
  adminTd,
  adminTh,
  formatDate,
} from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

interface CategoryCount {
  slug: string;
  name: string;
  nameEn?: string;
  count: number;
}

interface LowStockProduct {
  _id: string;
  name: string;
  nameEn?: string;
  category: string;
  stock: number;
  price: number;
  image?: string;
}

interface RecentCustomer {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  createdAt?: string;
}

interface Stats {
  totalSales?: number;
  totalRevenue?: number;
  salesToday?: number;
  salesThisMonth?: number;
  ordersToday?: number;
  ordersThisMonth?: number;
  avgOrderValue?: number;
  totalOrders?: number;
  pendingOrders?: number;
  ordersByStatus?: Record<string, number>;
  totalProducts?: number;
  totalCustomers?: number;
  totalCategories?: number;
  totalBanners?: number;
  totalCoupons?: number;
  activeCoupons?: number;
  productsByCategory?: CategoryCount[];
  lowStock?: LowStockProduct[];
  lowStockCount?: number;
  outOfStockCount?: number;
  lowStockThreshold?: number;
  recentOrders?: Order[];
  recentCustomers?: RecentCustomer[];
  salesByDay?: { date: string; total: number; orders: number }[];
}

const num = (v?: number) => (v == null ? "—" : v.toLocaleString("en-IN"));
const money = (v?: number) => (v == null ? "—" : taka(v));

export default function DashboardClient() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    apiFetch<Stats & { stats?: Stats }>("/admin/stats")
      .then((d) => setStats(d.stats || d))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : "Could not load the dashboard. Please check the backend is running."
        )
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });

  const kpis: {
    icon: LucideIcon;
    label: string;
    value: string;
    sub: string;
    href?: string;
    highlight?: boolean;
  }[] = [
    {
      icon: Banknote,
      label: "Total Sales",
      value: money(stats?.totalRevenue ?? stats?.totalSales),
      sub: `Today ${money(stats?.salesToday)} · This month ${money(stats?.salesThisMonth)}`,
    },
    {
      icon: ClipboardList,
      label: "Total Orders",
      value: num(stats?.totalOrders),
      sub: `Today ${num(stats?.ordersToday)} · This month ${num(stats?.ordersThisMonth)}`,
      href: "/admin/orders",
    },
    {
      icon: Clock,
      label: "Pending Orders",
      value: num(stats?.pendingOrders),
      sub: stats?.pendingOrders ? "Needs your attention" : "Nothing waiting",
      href: "/admin/orders",
      highlight: Boolean(stats?.pendingOrders),
    },
    {
      icon: Package,
      label: "Total Products",
      value: num(stats?.totalProducts),
      sub: `${num(stats?.totalCategories)} categories · ${num(stats?.lowStockCount)} low stock`,
      href: "/admin/products",
    },
    {
      icon: Users,
      label: "Total Customers",
      value: num(stats?.totalCustomers),
      sub: "Registered customer accounts",
      href: "/admin/customers",
    },
  ];

  const quickLinks: {
    icon: LucideIcon;
    label: string;
    href: string;
    count: string;
    sub: string;
  }[] = [
    { icon: Package, label: "Products", href: "/admin/products", count: num(stats?.totalProducts), sub: "Add, edit, stock" },
    { icon: FolderTree, label: "Categories", href: "/admin/categories", count: num(stats?.totalCategories), sub: "Product groups" },
    { icon: Images, label: "Ads / Banners", href: "/admin/banners", count: num(stats?.totalBanners), sub: "Hero, popup & wide ads" },
    { icon: TicketPercent, label: "Coupons", href: "/admin/coupons", count: num(stats?.totalCoupons), sub: `${num(stats?.activeCoupons)} active now` },
    { icon: ClipboardList, label: "Orders", href: "/admin/orders", count: num(stats?.totalOrders), sub: `${num(stats?.pendingOrders)} pending` },
    { icon: Users, label: "Customers", href: "/admin/customers", count: num(stats?.totalCustomers), sub: "Customer list" },
    { icon: Settings, label: "Settings", href: "/admin/settings", count: "", sub: "Shop info, app offer, admin account" },
  ];

  const maxDaySales = Math.max(1, ...(stats?.salesByDay || []).map((d) => d.total));
  const maxCategory = Math.max(1, ...(stats?.productsByCategory || []).map((c) => c.count));

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle={`Shop overview · ${today} (Dhaka)`}
        action={
          <button type="button" onClick={load} disabled={loading} className={adminBtnGhost}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </button>
        }
      />

      {error && (
        <Notice tone="error">
          {error}{" "}
          <button type="button" onClick={load} className="underline">
            Try again
          </button>
        </Notice>
      )}
      {loading && !stats && <Notice>Loading dashboard…</Notice>}

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map((k) => {
          const card = (
            <>
              <div className="flex items-center justify-between">
                <span
                  className={`rounded-lg p-2 ${
                    k.highlight ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-700"
                  }`}
                >
                  <k.icon className="h-5 w-5" aria-hidden />
                </span>
                {k.href && <ArrowRight className="h-4 w-4 text-slate-300" aria-hidden />}
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">{k.value}</p>
              <p className="text-sm font-bold text-slate-600">{k.label}</p>
              <p className="mt-0.5 text-xs text-slate-400">{k.sub}</p>
            </>
          );
          const cls = `block rounded-xl border bg-white p-4 shadow-sm ${
            k.highlight ? "border-amber-300 ring-1 ring-amber-200" : "border-slate-200"
          } ${k.href ? "transition hover:border-slate-400" : ""}`;
          return k.href ? (
            <Link key={k.label} href={k.href} className={cls}>
              {card}
            </Link>
          ) : (
            <div key={k.label} className={cls}>
              {card}
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {/* Sales summary + 7-day chart */}
        <Panel
          title="Sales Summary"
          className="xl:col-span-2"
          action={<TrendingUp className="h-5 w-5 text-slate-400" aria-hidden />}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: CalendarDays, label: "Today", value: money(stats?.salesToday) },
              { icon: CalendarDays, label: "This Month", value: money(stats?.salesThisMonth) },
              { icon: Banknote, label: "All Time", value: money(stats?.totalRevenue ?? stats?.totalSales) },
              { icon: CircleDollarSign, label: "Avg. Order", value: money(stats?.avgOrderValue) },
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <s.icon className="h-3.5 w-3.5" aria-hidden /> {s.label}
                </p>
                <p className="mt-1 text-lg font-extrabold text-slate-900">{s.value}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Revenue counts every order except cancelled ones.
          </p>

          <h3 className="mb-2 mt-5 text-sm font-extrabold text-slate-700">
            Sales — last 7 days
          </h3>
          {stats?.salesByDay?.length ? (
            <div className="flex h-36 items-end gap-2 sm:gap-3">
              {stats.salesByDay.map((d) => (
                <div key={d.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-600">
                    {d.total ? taka(d.total) : ""}
                  </span>
                  <div
                    title={`${formatDate(d.date)} · ${taka(d.total)} · ${d.orders} order(s)`}
                    className={`w-full max-w-12 rounded-t-md ${
                      d.total ? "bg-slate-800" : "bg-slate-200"
                    }`}
                    style={{ height: `${Math.max(4, (d.total / maxDaySales) * 96)}px` }}
                  />
                  <span className="text-[11px] font-semibold text-slate-400">
                    {new Date(`${d.date}T12:00:00`).toLocaleDateString("en-GB", {
                      weekday: "short",
                    })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState>No sales data yet.</EmptyState>
          )}

          {stats?.ordersByStatus && (
            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              {Object.entries(stats.ordersByStatus).map(([status, count]) => (
                <span key={status} className="flex items-center gap-1.5 text-sm">
                  <StatusBadge status={status} />
                  <strong className="text-slate-800">{count}</strong>
                </span>
              ))}
            </div>
          )}
        </Panel>

        {/* Products by category */}
        <Panel
          title="Products by Category"
          action={
            <Link href="/admin/categories" className="text-sm font-bold text-slate-600 hover:underline">
              Manage
            </Link>
          }
        >
          {stats?.productsByCategory?.length ? (
            <ul className="space-y-3">
              {stats.productsByCategory.map((c) => (
                <li key={c.slug}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate font-semibold text-slate-800">
                      {c.nameEn || c.name}
                      {c.nameEn && c.name ? (
                        <span className="ml-1.5 font-normal text-slate-400">{c.name}</span>
                      ) : null}
                    </span>
                    <strong className="text-slate-900">{c.count}</strong>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${(c.count / maxCategory) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No categories yet.</EmptyState>
          )}
          <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">
            Total <strong className="text-slate-900">{num(stats?.totalProducts)}</strong> products
            in <strong className="text-slate-900">{num(stats?.totalCategories)}</strong> categories.
          </p>
        </Panel>
      </div>

      {/* Quick links */}
      <h2 className="mb-3 mt-7 text-lg font-extrabold text-slate-900">Quick Links</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {quickLinks.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-400"
          >
            <div className="flex items-start justify-between">
              <span className="rounded-lg bg-slate-900 p-2 text-amber-400">
                <q.icon className="h-5 w-5" aria-hidden />
              </span>
              {q.count && (
                <span className="text-2xl font-extrabold text-slate-900">{q.count}</span>
              )}
            </div>
            <p className="mt-3 flex items-center gap-1 font-extrabold text-slate-900">
              {q.label}
              <ArrowRight
                className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600"
                aria-hidden
              />
            </p>
            <p className="text-xs text-slate-400">{q.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {/* Recent orders */}
        <Panel
          title="Recent Orders"
          className="xl:col-span-2"
          action={
            <Link href="/admin/orders" className="text-sm font-bold text-slate-600 hover:underline">
              View all orders
            </Link>
          }
        >
          {stats?.recentOrders?.length ? (
            <div className="-m-5 overflow-x-auto">
              <table className="w-full min-w-[540px] text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    <th className={adminTh}>Order</th>
                    <th className={adminTh}>Customer</th>
                    <th className={adminTh}>Date</th>
                    <th className={adminTh}>Total</th>
                    <th className={adminTh}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id} className="border-b border-slate-50 last:border-0">
                      <td className={`${adminTd} font-bold`}>#{o.orderId || o._id}</td>
                      <td className={adminTd}>
                        {o.customer?.name || "—"}
                        <span className="block text-xs text-slate-400">{o.customer?.phone}</span>
                      </td>
                      <td className={adminTd}>{formatDate(o.createdAt)}</td>
                      <td className={`${adminTd} font-extrabold`}>{taka(o.total || 0)}</td>
                      <td className={adminTd}>
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState>
              No orders yet.{" "}
              <Link href="/admin/orders" className="font-bold text-slate-700 underline">
                Open Orders
              </Link>
            </EmptyState>
          )}
        </Panel>

        <div className="space-y-5">
          {/* Low stock */}
          <Panel
            title="Low Stock"
            action={
              <span className="flex items-center gap-1 text-sm font-bold text-amber-600">
                <TriangleAlert className="h-4 w-4" aria-hidden />
                {num(stats?.lowStockCount)}
              </span>
            }
          >
            {stats?.lowStock?.length ? (
              <ul className="divide-y divide-slate-50">
                {stats.lowStock.map((p) => (
                  <li key={p._id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                        <Package className="h-5 w-5" aria-hidden />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {p.nameEn || p.name}
                      </p>
                      <p className="text-xs text-slate-400">
                        {p.category} · {taka(p.price || 0)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                        p.stock <= 0
                          ? "bg-rose-100 text-rose-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState>All products have enough stock.</EmptyState>
            )}
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-400">
              Showing products with {stats?.lowStockThreshold ?? 5} or fewer in stock
              {stats?.outOfStockCount ? ` · ${stats.outOfStockCount} out of stock` : ""}.{" "}
              <Link href="/admin/products" className="font-bold text-slate-600 underline">
                Update stock
              </Link>
            </p>
          </Panel>

          {/* Recent customers */}
          <Panel
            title="New Customers"
            action={
              <Link href="/admin/customers" className="text-sm font-bold text-slate-600 hover:underline">
                View all
              </Link>
            }
          >
            {stats?.recentCustomers?.length ? (
              <ul className="divide-y divide-slate-50">
                {stats.recentCustomers.map((c) => (
                  <li key={c.id || c._id || c.email} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                      <UserPlus className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{c.name}</p>
                      <p className="truncate text-xs text-slate-400">
                        {c.phone || c.email}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-slate-400">
                      {formatDate(c.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState>No customers yet.</EmptyState>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
