"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CircleDollarSign,
  ClipboardList,
  Package,
  RefreshCw,
  ShoppingBag,
  Trophy,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeader,
  Panel,
  StatusBadge,
  adminCard,
  adminTd,
  adminTh,
  statusText,
} from "@/components/admin/ui";
import {
  RANGE_OPTIONS,
  RangeToggle,
  SalesChart,
  TrendBadge,
  money,
  num,
  type AdminStats,
  type RangeDays,
} from "@/components/admin/stats";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";

// Analytics & Reports: the same real /admin/stats data as the dashboard,
// laid out as a report (sales series, order status, categories, top sellers).

export default function AnalyticsClient() {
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
          err instanceof Error ? err.message : "Could not load analytics."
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
  const bestDay = series.reduce(
    (best, d) => (d.total > (best?.total || 0) ? d : best),
    series[0]
  );
  const statusEntries = Object.entries(stats?.ordersByStatus || {});
  const maxStatus = Math.max(1, ...statusEntries.map(([, c]) => c));
  const maxCategory = Math.max(1, ...(stats?.productsByCategory || []).map((c) => c.count));
  const rangeLabel =
    RANGE_OPTIONS.find((o) => o.days === range)?.label.toLowerCase() || "";

  const cards: {
    icon: LucideIcon;
    label: string;
    value: string;
    pct?: number | null;
    sub: string;
  }[] = [
    {
      icon: Wallet,
      label: `Sales (${rangeLabel})`,
      value: series.length ? taka(seriesSales) : "—",
      pct: stats?.trends?.sales?.pct,
      sub: `All time ${money(stats?.totalSales ?? stats?.totalRevenue)}`,
    },
    {
      icon: ShoppingBag,
      label: `Orders (${rangeLabel})`,
      value: series.length ? num(seriesOrders) : "—",
      pct: stats?.trends?.orders?.pct,
      sub: `All time ${num(stats?.totalOrders)} · ${num(stats?.pendingOrders)} pending`,
    },
    {
      icon: CircleDollarSign,
      label: "Average Order Value",
      value: money(stats?.avgOrderValue),
      sub: `Today ${money(stats?.salesToday)} · This month ${money(stats?.salesThisMonth)}`,
    },
    {
      icon: Users,
      label: "Customers",
      value: num(stats?.totalCustomers),
      sub:
        stats?.totalUsers != null
          ? `${num(stats.totalUsers)} users · ${num(stats.totalAdmins)} admins · ${num(stats.blockedUsers)} blocked`
          : "Registered customer accounts",
    },
  ];

  return (
    <div className={loading && stats ? "opacity-70 transition-opacity" : ""}>
      <PageHeader
        title="Analytics & Reports"
        subtitle="Real sales and order numbers from your shop. Pick a period to compare."
        action={
          <div className="flex items-center gap-2">
            <RangeToggle value={range} onChange={setRange} />
            <button
              type="button"
              onClick={() => load(range)}
              disabled={loading}
              aria-label="Refresh analytics"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[#cfe3d4] bg-white text-[#063d24] transition hover:bg-[#e7f4ec] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
            </button>
          </div>
        }
      />
      {error && (
        <Notice tone="error">
          {error}{" "}
          <button type="button" onClick={() => load(range)} className="underline">
            Try again
          </button>
        </Notice>
      )}
      {loading && !stats && <Notice>Loading analytics…</Notice>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={`${adminCard} p-4 sm:p-5`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e7f4ec] text-[#0a7a3d]">
              <c.icon className="h-6 w-6" aria-hidden />
            </span>
            <p className="mt-3 text-[13px] font-bold text-slate-500 sm:text-sm">{c.label}</p>
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                {c.value}
              </span>
              <TrendBadge pct={c.pct} />
            </p>
            <p className="mt-1 truncate text-xs font-medium text-slate-400" title={c.sub}>
              {c.sub}
            </p>
          </div>
        ))}
      </div>

      <Panel
        className="mt-4"
        title={
          <h2 className="flex items-center gap-2 font-extrabold text-[#063d24]">
            <BarChart3 className="h-5 w-5 text-[#0a7a3d]" aria-hidden /> Sales Overview
          </h2>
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
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#eef5f0] pt-3 text-center sm:grid-cols-4">
              {[
                { label: "Sales in period", value: taka(seriesSales) },
                { label: "Orders in period", value: num(seriesOrders) },
                {
                  label: "Avg. sales per day",
                  value: taka(Math.round(seriesSales / Math.max(1, series.length))),
                },
                {
                  label: "Best day",
                  value: bestDay ? taka(bestDay.total) : "—",
                },
              ].map((s) => (
                <div key={s.label}>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    {s.label}
                  </p>
                  <p className="font-extrabold text-[#063d24]">{s.value}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <EmptyState>
            {loading ? "Loading sales…" : "No sales data for this period yet."}
          </EmptyState>
        )}
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel
          title={
            <h2 className="flex items-center gap-2 font-extrabold text-[#063d24]">
              <ClipboardList className="h-5 w-5 text-[#0a7a3d]" aria-hidden /> Orders by
              Status
            </h2>
          }
          action={
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-sm font-extrabold text-[#0a7a3d] hover:underline"
            >
              See All <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          }
        >
          {statusEntries.length ? (
            <ul className="space-y-3">
              {statusEntries.map(([status, count]) => (
                <li key={status}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <StatusBadge status={status} />
                    <strong className="text-slate-900">
                      {count}
                      <span className="ml-1.5 font-semibold text-slate-400">
                        {stats?.totalOrders
                          ? `${Math.round((count / stats.totalOrders) * 100)}%`
                          : ""}
                      </span>
                    </strong>
                  </div>
                  <div
                    className="mt-1 h-2 overflow-hidden rounded-full bg-[#e7f4ec]"
                    role="img"
                    aria-label={`${statusText[status] || status}: ${count} orders`}
                  >
                    <div
                      className="h-full rounded-full bg-[#0a7a3d]"
                      style={{ width: `${(count / maxStatus) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState>No orders yet.</EmptyState>
          )}
        </Panel>

        <Panel
          title={
            <h2 className="flex items-center gap-2 font-extrabold text-[#063d24]">
              <Package className="h-5 w-5 text-[#0a7a3d]" aria-hidden /> Products by
              Category
            </h2>
          }
          action={
            <Link
              href="/admin/categories"
              className="inline-flex items-center gap-1 text-sm font-extrabold text-[#0a7a3d] hover:underline"
            >
              Manage <ArrowRight className="h-4 w-4" aria-hidden />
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
            {num(stats?.totalProducts)} products · {num(stats?.lowStockCount)} low stock ·{" "}
            {num(stats?.outOfStockCount)} out of stock.
          </p>
        </Panel>
      </div>

      <Panel
        className="mt-4"
        title={
          <h2 className="flex items-center gap-2 font-extrabold text-[#063d24]">
            <Trophy className="h-5 w-5 text-amber-500" aria-hidden /> Top Selling Products
            <span className="text-sm font-semibold text-slate-400">({rangeLabel})</span>
          </h2>
        }
        action={
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-sm font-extrabold text-[#0a7a3d] hover:underline"
          >
            See All <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      >
        {stats?.topSelling?.length ? (
          <div className="-m-5 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-[#eef5f0] bg-[#f7faf7]">
                  <th className={adminTh}>#</th>
                  <th className={adminTh}>Product</th>
                  <th className={adminTh}>Qty Sold</th>
                  <th className={adminTh}>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {stats.topSelling.map((p, i) => (
                  <tr key={p.productId || i} className="border-b border-[#f4f8f5] last:border-0">
                    <td className={`${adminTd} font-extrabold text-[#0a7a3d]`}>{i + 1}</td>
                    <td className={adminTd}>
                      <span className="flex items-center gap-3">
                        {p.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image}
                            alt=""
                            className="h-10 w-10 shrink-0 rounded-lg border border-[#eef5f0] object-cover"
                          />
                        ) : (
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e7f4ec] text-[#0a7a3d]">
                            <Package className="h-4 w-4" aria-hidden />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-slate-900">
                            {p.name}
                          </span>
                          {p.nameEn && p.nameEn !== p.name && (
                            <span className="block truncate text-xs text-slate-400">
                              {p.nameEn}
                            </span>
                          )}
                        </span>
                      </span>
                    </td>
                    <td className={`${adminTd} font-bold`}>{num(p.qty)}</td>
                    <td className={`${adminTd} font-extrabold`}>{taka(p.revenue || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>
            {loading
              ? "Loading…"
              : "No product sales in this period yet."}
          </EmptyState>
        )}
      </Panel>
    </div>
  );
}
