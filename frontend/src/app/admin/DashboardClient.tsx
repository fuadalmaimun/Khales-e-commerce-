"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  ChevronDown,
  Clock,
  FolderTree,
  Images,
  Package,
  Plus,
  RefreshCw,
  Settings,
  ShoppingBag,
  ShoppingCart,
  TicketPercent,
  TriangleAlert,
  Trophy,
  UserPlus,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  EmptyState,
  Notice,
  Panel,
  StatusBadge,
  adminCard,
  adminTd,
  adminTh,
  formatDate,
} from "@/components/admin/ui";
import {
  RANGE_OPTIONS,
  RangeToggle,
  SalesChart,
  Sparkline,
  TrendBadge,
  money,
  num,
  timeAgo,
  type AdminStats,
  type RangeDays,
} from "@/components/admin/stats";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";

function SeeAll({ href, label = "See All" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-1 text-sm font-extrabold text-[#0a7a3d] hover:underline"
    >
      {label} <ArrowRight className="h-4 w-4" aria-hidden />
    </Link>
  );
}

function PanelTitle({ icon: Icon, children, tone = "text-[#0a7a3d]" }: {
  icon: LucideIcon;
  children: React.ReactNode;
  tone?: string;
}) {
  return (
    <h2 className="flex items-center gap-2 font-extrabold text-[#063d24]">
      <Icon className={`h-5 w-5 ${tone}`} aria-hidden />
      {children}
    </h2>
  );
}

export default function DashboardClient() {
  const { user } = useAuth();
  const [range, setRange] = useState<RangeDays>(30);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback((r: RangeDays) => {
    setLoading(true);
    setError("");
    apiFetch<AdminStats & { stats?: AdminStats }>(`/admin/stats?range=${r}`)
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
    load(range);
  }, [load, range]);

  const series = useMemo(
    () => stats?.salesSeries || stats?.salesByDay || [],
    [stats]
  );
  const seriesSales = series.reduce((s, d) => s + (d.total || 0), 0);
  const seriesOrders = series.reduce((s, d) => s + (d.orders || 0), 0);
  const topSelling = stats?.topSelling || [];
  const topQtyTotal = topSelling.reduce((s, p) => s + (p.qty || 0), 0);
  const maxCategory = Math.max(1, ...(stats?.productsByCategory || []).map((c) => c.count));

  const statCards: {
    icon: LucideIcon;
    label: string;
    value: string;
    pct?: number | null;
    sub: string;
    href: string;
    iconCls: string;
    spark?: number[];
    sparkColor?: string;
  }[] = [
    {
      icon: ShoppingBag,
      label: "Total Orders",
      value: num(stats?.totalOrders),
      pct: stats?.trends?.orders?.pct,
      sub: `Today ${num(stats?.ordersToday)} · This month ${num(stats?.ordersThisMonth)}`,
      href: "/admin/orders",
      iconCls: "bg-[#0a7a3d] text-white",
      spark: series.map((d) => d.orders),
      sparkColor: "#0a7a3d",
    },
    {
      icon: Wallet,
      label: "Total Sales",
      value: money(stats?.totalSales ?? stats?.totalRevenue),
      pct: stats?.trends?.sales?.pct,
      sub: `Today ${money(stats?.salesToday)} · This month ${money(stats?.salesThisMonth)}`,
      href: "/admin/analytics",
      iconCls: "bg-[#e7f4ec] text-[#0a7a3d]",
      spark: series.map((d) => d.total),
      sparkColor: "#0a7a3d",
    },
    {
      icon: Clock,
      label: "Pending Orders",
      value: num(stats?.pendingOrders),
      sub: stats?.pendingOrders ? "Needs your attention" : "Nothing waiting",
      href: "/admin/orders",
      iconCls: "bg-orange-100 text-orange-600",
      // No pending-orders time series in the API, so no sparkline here
      // rather than showing the orders line as if it were pending.
    },
    {
      icon: Package,
      label: "Total Products",
      value: num(stats?.totalProducts),
      pct: stats?.trends?.products?.pct,
      sub: `${num(stats?.totalCategories)} categories · ${num(stats?.lowStockCount)} low stock`,
      href: "/admin/products",
      iconCls: "bg-[#e7f4ec] text-[#0a7a3d]",
    },
  ];

  const quickActions: { icon: LucideIcon; label: string; href: string }[] = [
    { icon: Plus, label: "Add Product", href: "/admin/products" },
    { icon: Images, label: "Add Banner", href: "/admin/banners" },
    { icon: TicketPercent, label: "Create Offer", href: "/admin/coupons" },
    { icon: Settings, label: "Settings", href: "/admin/settings" },
  ];

  const quickLinks: { icon: LucideIcon; label: string; href: string; count: string; sub: string }[] = [
    { icon: Package, label: "Products", href: "/admin/products", count: num(stats?.totalProducts), sub: "Add, edit, stock" },
    { icon: FolderTree, label: "Categories", href: "/admin/categories", count: num(stats?.totalCategories), sub: "Product groups" },
    { icon: Images, label: "Ads / Banners", href: "/admin/banners", count: num(stats?.totalBanners), sub: "Hero, popup & wide ads" },
    { icon: TicketPercent, label: "Coupons", href: "/admin/coupons", count: num(stats?.totalCoupons), sub: `${num(stats?.activeCoupons)} active now` },
    { icon: ShoppingCart, label: "Orders", href: "/admin/orders", count: num(stats?.totalOrders), sub: `${num(stats?.pendingOrders)} pending` },
    { icon: Users, label: "Customers", href: "/admin/customers", count: num(stats?.totalCustomers), sub: "Customer list" },
    { icon: BarChart3, label: "Analytics", href: "/admin/analytics", count: "", sub: "Sales & reports" },
    { icon: Settings, label: "Settings", href: "/admin/settings", count: "", sub: "Shop info, app offer, admin account" },
  ];

  const summaryRows: { label: string; value: string; href?: string }[] = [
    { label: "Sales today", value: money(stats?.salesToday) },
    { label: "Sales this month", value: money(stats?.salesThisMonth) },
    { label: "Average order value", value: money(stats?.avgOrderValue) },
    { label: "Total customers", value: num(stats?.totalCustomers), href: "/admin/customers" },
    ...(stats?.totalUsers != null
      ? [{ label: "Total users", value: num(stats.totalUsers), href: "/admin/users" }]
      : []),
    ...(stats?.totalAdmins != null
      ? [{ label: "Admins", value: num(stats.totalAdmins), href: "/admin/users" }]
      : []),
    ...(stats?.blockedUsers != null
      ? [{ label: "Blocked users", value: num(stats.blockedUsers), href: "/admin/users" }]
      : []),
    { label: "Categories", value: num(stats?.totalCategories), href: "/admin/categories" },
    { label: "Banners", value: num(stats?.totalBanners), href: "/admin/banners" },
    {
      label: "Coupons (active / total)",
      value: `${num(stats?.activeCoupons)} / ${num(stats?.totalCoupons)}`,
      href: "/admin/coupons",
    },
    { label: "Low stock products", value: num(stats?.lowStockCount), href: "/admin/products" },
    { label: "Out of stock", value: num(stats?.outOfStockCount), href: "/admin/products" },
  ];

  return (
    <div className={loading && stats ? "opacity-70 transition-opacity" : ""}>
      {/* Welcome header + range selector */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-[#063d24] sm:text-[28px]">
            Welcome back, {user?.name || "Admin"}!
          </h1>
          <p className="mt-0.5 text-sm font-medium text-slate-500">
            Here&apos;s what&apos;s happening with your Khales store today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="relative">
            <CalendarDays
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0a7a3d]"
              aria-hidden
            />
            <select
              value={range}
              onChange={(e) => setRange(Number(e.target.value) as RangeDays)}
              aria-label="Date range"
              className="cursor-pointer appearance-none rounded-xl border border-[#cfe3d4] bg-white py-2.5 pl-9 pr-8 font-bold text-[#063d24] shadow-sm outline-none focus:border-[#0a7a3d] focus:ring-2 focus:ring-[#e7f4ec]"
            >
              {RANGE_OPTIONS.map((o) => (
                <option key={o.days} value={o.days}>
                  {o.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden
            />
          </label>
          <button
            type="button"
            onClick={() => load(range)}
            disabled={loading}
            aria-label="Refresh dashboard"
            className="flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-[#cfe3d4] bg-white text-[#063d24] shadow-sm transition hover:bg-[#e7f4ec] disabled:opacity-50"
          >
            <RefreshCw className={`h-5 w-5 ${loading ? "animate-spin" : ""}`} aria-hidden />
          </button>
        </div>
      </div>

      {error && (
        <Notice tone="error">
          {error}{" "}
          <button type="button" onClick={() => load(range)} className="underline">
            Try again
          </button>
        </Notice>
      )}
      {loading && !stats && <Notice>Loading dashboard…</Notice>}

      {/* Stat cards (2x2 on mobile) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {statCards.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className={`${adminCard} block p-4 transition hover:border-[#0a7a3d]/50 sm:p-5`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full sm:h-12 sm:w-12 ${k.iconCls}`}
              >
                <k.icon className="h-6 w-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-slate-500 sm:text-sm">
                  {k.label}
                </p>
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-xl font-extrabold text-slate-900 sm:text-[26px]">
                    {k.value}
                  </span>
                  <TrendBadge pct={k.pct} />
                </p>
              </div>
              {k.spark && (
                <Sparkline
                  values={k.spark}
                  color={k.sparkColor}
                  className="hidden h-10 w-20 shrink-0 self-end min-[480px]:block xl:w-24"
                />
              )}
            </div>
            <p className="mt-2 truncate text-xs font-medium text-slate-400" title={k.sub}>
              {k.sub}
            </p>
          </Link>
        ))}
      </div>

      {/* Sales overview + top selling */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={
            <PanelTitle icon={BarChart3}>Sales Overview</PanelTitle>
          }
          action={<RangeToggle value={range} onChange={setRange} />}
        >
          <div className="mb-1 flex items-center justify-center gap-5 text-sm font-bold text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0a7a3d]" /> Sales
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#8fcea6]" /> Orders
            </span>
          </div>
          {series.length ? (
            <>
              <SalesChart series={series} />
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#eef5f0] pt-3 text-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Sales in period
                  </p>
                  <p className="font-extrabold text-[#063d24]">{taka(seriesSales)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Orders in period
                  </p>
                  <p className="font-extrabold text-[#063d24]">{num(seriesOrders)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Avg. per day
                  </p>
                  <p className="font-extrabold text-[#063d24]">
                    {taka(Math.round(seriesSales / Math.max(1, series.length)))}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <EmptyState>
              {loading ? "Loading sales…" : "No sales data for this period yet."}
            </EmptyState>
          )}
        </Panel>

        <Panel
          title={
            <PanelTitle icon={Trophy} tone="text-amber-500">
              Top Selling Products
            </PanelTitle>
          }
          action={<SeeAll href="/admin/products" />}
        >
          {topSelling.length ? (
            <ol className="space-y-3">
              {topSelling.slice(0, 5).map((p, i) => {
                const share =
                  topQtyTotal > 0 ? Math.round((p.qty / topQtyTotal) * 100) : null;
                return (
                  <li key={p.productId || i} className="flex items-center gap-3">
                    <span className="w-4 shrink-0 text-center font-extrabold text-[#0a7a3d]">
                      {i + 1}
                    </span>
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image}
                        alt=""
                        className="h-12 w-12 shrink-0 rounded-xl border border-[#eef5f0] object-cover"
                      />
                    ) : (
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e7f4ec] text-[#0a7a3d]">
                        <Package className="h-5 w-5" aria-hidden />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-slate-900">{p.name}</p>
                      <p className="truncate text-sm text-slate-500">
                        {num(p.qty)} sales
                        {p.revenue != null ? ` · ${taka(p.revenue)}` : ""}
                      </p>
                    </div>
                    {share != null && (
                      <span
                        className="shrink-0 rounded-full bg-[#e7f4ec] px-2.5 py-1 text-sm font-extrabold text-[#0a7a3d]"
                        title="Share of quantity sold by the top products in this period"
                      >
                        {share}%
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : (
            <EmptyState>
              {loading
                ? "Loading…"
                : "No product sales in this period yet. Top sellers will appear here after orders come in."}
            </EmptyState>
          )}
        </Panel>
      </div>

      {/* Recent orders + low stock */}
      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title={
            <PanelTitle icon={ShoppingCart}>Recent Orders</PanelTitle>
          }
          action={<SeeAll href="/admin/orders" />}
        >
          {stats?.recentOrders?.length ? (
            <>
              {/* Mobile cards */}
              <ul className="divide-y divide-[#eef5f0] sm:hidden">
                {stats.recentOrders.map((o) => (
                  <li key={o._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#e7f4ec] text-[#0a7a3d]">
                      <ShoppingBag className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-extrabold text-slate-900">
                        #{o.orderId || o._id}
                      </p>
                      <p className="truncate text-sm text-slate-500">
                        {o.customer?.name || "—"}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-extrabold text-slate-900">{taka(o.total || 0)}</p>
                      <p className="text-xs font-semibold text-slate-400">
                        {timeAgo(o.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                  </li>
                ))}
              </ul>
              {/* Table */}
              <div className="-m-5 hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[540px] text-sm">
                  <thead>
                    <tr className="border-b border-[#eef5f0] bg-[#f7faf7]">
                      <th className={adminTh}>Order ID</th>
                      <th className={adminTh}>Customer</th>
                      <th className={adminTh}>Amount</th>
                      <th className={adminTh}>Status</th>
                      <th className={adminTh}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentOrders.map((o) => (
                      <tr key={o._id} className="border-b border-[#f4f8f5] last:border-0">
                        <td className={`${adminTd} font-extrabold text-[#063d24]`}>
                          #{o.orderId || o._id}
                        </td>
                        <td className={adminTd}>
                          {o.customer?.name || "—"}
                          {o.customer?.phone && (
                            <span className="block text-xs text-slate-400">
                              {o.customer.phone}
                            </span>
                          )}
                        </td>
                        <td className={`${adminTd} font-extrabold`}>{taka(o.total || 0)}</td>
                        <td className={adminTd}>
                          <StatusBadge status={o.status} />
                        </td>
                        <td
                          className={`${adminTd} whitespace-nowrap text-slate-500`}
                          title={formatDate(o.createdAt)}
                        >
                          {timeAgo(o.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <EmptyState>
              {loading ? "Loading orders…" : "No orders yet. New orders will appear here."}
            </EmptyState>
          )}
        </Panel>

        <Panel
          title={
            <PanelTitle icon={TriangleAlert} tone="text-amber-500">
              Low Stock Alert
            </PanelTitle>
          }
          action={<SeeAll href="/admin/products" />}
        >
          {stats?.lowStock?.length ? (
            <ul className="divide-y divide-[#eef5f0]">
              {stats.lowStock.map((p) => (
                <li key={p._id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-xl border border-[#eef5f0] object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e7f4ec] text-[#0a7a3d]">
                      <Package className="h-5 w-5" aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900">{p.name}</p>
                    <p className="text-sm font-semibold text-rose-600">
                      {p.stock <= 0 ? "Out of stock" : `Only ${p.stock} left`}
                    </p>
                  </div>
                  <span className="shrink-0 text-center">
                    <span className="block font-extrabold text-slate-900">{p.stock}</span>
                    <span
                      className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        p.stock <= 0
                          ? "bg-rose-600 text-white"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {p.stock <= 0 ? "Out of Stock" : "Low Stock"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>
              {loading ? "Loading stock…" : "All products have enough stock."}
            </EmptyState>
          )}
          <p className="mt-3 border-t border-[#eef5f0] pt-3 text-xs text-slate-400">
            Showing products with {stats?.lowStockThreshold ?? 5} or fewer in stock
            {stats?.outOfStockCount ? ` · ${stats.outOfStockCount} out of stock` : ""}.{" "}
            <Link href="/admin/products" className="font-bold text-[#0a7a3d] underline">
              Update stock
            </Link>
          </p>
        </Panel>
      </div>

      {/* Mobile quick actions */}
      <section className={`${adminCard} mt-4 p-5 lg:hidden`}>
        <h2 className="mb-3 flex items-center gap-2 font-extrabold text-[#063d24]">
          <Zap className="h-5 w-5 text-[#0a7a3d]" aria-hidden /> Quick Actions
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {quickActions.map((a) => (
            <Link
              key={a.label}
              href={a.href}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#e7f4ec] px-3 py-3.5 font-extrabold text-[#063d24] transition hover:bg-[#cdeed6]"
            >
              <a.icon className="h-5 w-5 text-[#0a7a3d]" aria-hidden />
              {a.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Everything else the old dashboard showed, kept below */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Shop Summary">
          <dl className="divide-y divide-[#eef5f0]">
            {summaryRows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <dt className="text-sm font-semibold text-slate-500">{r.label}</dt>
                <dd className="font-extrabold text-slate-900">
                  {r.href ? (
                    <Link href={r.href} className="hover:text-[#0a7a3d] hover:underline">
                      {r.value}
                    </Link>
                  ) : (
                    r.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 border-t border-[#eef5f0] pt-3 text-xs text-slate-400">
            Revenue counts every order except cancelled ones.
          </p>
          {stats?.ordersByStatus && (
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(stats.ordersByStatus).map(([status, count]) => (
                <span key={status} className="flex items-center gap-1.5 text-sm">
                  <StatusBadge status={status} />
                  <strong className="text-slate-800">{count}</strong>
                </span>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Products by Category"
          action={<SeeAll href="/admin/categories" label="Manage" />}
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
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#e7f4ec]">
                    <div
                      className="h-full rounded-full bg-[#0a7a3d]"
                      style={{ width: `${(c.count / maxCategory) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No categories yet.</EmptyState>
          )}
          <p className="mt-4 border-t border-[#eef5f0] pt-3 text-sm text-slate-500">
            Total <strong className="text-slate-900">{num(stats?.totalProducts)}</strong>{" "}
            products in{" "}
            <strong className="text-slate-900">{num(stats?.totalCategories)}</strong>{" "}
            categories.
          </p>
        </Panel>

        <Panel
          title="New Customers"
          action={<SeeAll href="/admin/customers" label="View all" />}
        >
          {stats?.recentCustomers?.length ? (
            <ul className="divide-y divide-[#eef5f0]">
              {stats.recentCustomers.map((c) => (
                <li
                  key={c.id || c._id || c.email}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e7f4ec] text-[#0a7a3d]">
                    <UserPlus className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">{c.name}</p>
                    <p className="truncate text-xs text-slate-400">{c.phone || c.email}</p>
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

      {/* Quick links (desktop; mobile has Quick Actions + bottom nav) */}
      <h2 className="mb-3 mt-7 hidden text-lg font-extrabold text-[#063d24] lg:block">
        Quick Links
      </h2>
      <div className="hidden gap-3 sm:grid-cols-3 lg:grid xl:grid-cols-4">
        {quickLinks.map((q) => (
          <Link
            key={q.label}
            href={q.href}
            className={`${adminCard} group block p-4 transition hover:border-[#0a7a3d]/50`}
          >
            <div className="flex items-start justify-between">
              <span className="rounded-xl bg-[#063d24] p-2 text-[#cdeed6]">
                <q.icon className="h-5 w-5" aria-hidden />
              </span>
              {q.count && (
                <span className="text-2xl font-extrabold text-slate-900">{q.count}</span>
              )}
            </div>
            <p className="mt-3 flex items-center gap-1 font-extrabold text-slate-900">
              {q.label}
              <ArrowRight
                className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0a7a3d]"
                aria-hidden
              />
            </p>
            <p className="text-xs text-slate-400">{q.sub}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
