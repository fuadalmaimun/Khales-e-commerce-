"use client";
import { ArrowDown, ArrowUp } from "lucide-react";
import { taka } from "@/lib/data";
import type { Order } from "@/lib/types";

// Shared admin stats types + pure-SVG charts (no chart dependency).
// Data comes from GET /admin/stats?range=7|30|90|365.

export type RangeDays = 7 | 30 | 90 | 365;

export const RANGE_OPTIONS: { days: RangeDays; label: string; short: string }[] = [
  { days: 7, label: "Last 7 days", short: "7D" },
  { days: 30, label: "Last 30 days", short: "30D" },
  { days: 90, label: "Last 90 days", short: "90D" },
  { days: 365, label: "Last 1 year", short: "1Y" },
];

export interface SalesPoint {
  date: string;
  total: number;
  orders: number;
}

export interface TopSelling {
  productId: string;
  name: string;
  nameEn?: string;
  image?: string;
  qty: number;
  revenue: number;
}

export interface CategoryCount {
  slug: string;
  name: string;
  nameEn?: string;
  count: number;
}

export interface LowStockProduct {
  _id: string;
  name: string;
  nameEn?: string;
  category: string;
  stock: number;
  price: number;
  image?: string;
}

export interface RecentCustomer {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  createdAt?: string;
}

export interface AdminStats {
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
  salesByDay?: SalesPoint[];
  salesSeries?: SalesPoint[];
  topSelling?: TopSelling[];
  trends?: {
    orders?: { pct: number | null };
    sales?: { pct: number | null };
    products?: { pct: number | null };
  };
  totalUsers?: number;
  totalAdmins?: number;
  blockedUsers?: number;
}

export const num = (v?: number | null) =>
  v == null ? "—" : v.toLocaleString("en-IN");
export const money = (v?: number | null) => (v == null ? "—" : taka(v));

export function timeAgo(iso?: string): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const mins = Math.floor((Date.now() - t) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

export function shortDate(dateStr: string): string {
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** Trend pill, e.g. "↑ 12%". Renders nothing when pct is null/undefined. */
export function TrendBadge({ pct }: { pct?: number | null }) {
  if (pct == null || Number.isNaN(pct)) return null;
  const up = pct >= 0;
  const label = `${Math.abs(pct) % 1 === 0 ? Math.abs(pct) : Math.abs(pct).toFixed(1)}%`;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-sm font-extrabold ${
        up ? "text-[#0a7a3d]" : "text-rose-600"
      }`}
      title="Compared with the previous period"
    >
      {up ? (
        <ArrowUp className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <ArrowDown className="h-3.5 w-3.5" aria-hidden />
      )}
      {label}
    </span>
  );
}

export function RangeToggle({
  value,
  onChange,
}: {
  value: RangeDays;
  onChange: (r: RangeDays) => void;
}) {
  return (
    <div
      className="inline-flex rounded-full bg-[#e7f4ec] p-1"
      role="group"
      aria-label="Date range"
    >
      {RANGE_OPTIONS.map((o) => (
        <button
          key={o.days}
          type="button"
          onClick={() => onChange(o.days)}
          aria-pressed={value === o.days}
          className={`rounded-full px-3 py-1 text-sm font-extrabold transition ${
            value === o.days
              ? "bg-[#0a7a3d] text-white shadow-sm"
              : "text-[#3d6b4f] hover:text-[#063d24]"
          }`}
        >
          {o.short}
        </button>
      ))}
    </div>
  );
}

// Smooth polyline path (Catmull-Rom -> cubic Bezier).
function smoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function pointsFor(
  values: number[],
  w: number,
  h: number,
  padX: number,
  padTop: number,
  padBottom: number
) {
  const max = Math.max(1, ...values);
  const innerW = w - padX * 2;
  const innerH = h - padTop - padBottom;
  return values.map((v, i) => ({
    x: padX + (values.length === 1 ? innerW / 2 : (i / (values.length - 1)) * innerW),
    y: padTop + innerH - (v / max) * innerH,
  }));
}

/** Tiny trend line for stat cards. */
export function Sparkline({
  values,
  color = "#0a7a3d",
  className = "h-10 w-24",
}: {
  values: number[];
  color?: string;
  className?: string;
}) {
  if (values.length < 2) return null;
  const w = 100;
  const h = 36;
  const pts = pointsFor(values, w, h, 2, 4, 4);
  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1].x} ${h} L ${pts[0].x} ${h} Z`;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={className}
      aria-hidden
    >
      <path d={area} fill={color} opacity="0.12" />
      <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const compactMoney = (v: number) =>
  v >= 100000
    ? `৳${(v / 100000).toFixed(v % 100000 === 0 ? 0 : 1)}L`
    : v >= 1000
      ? `৳${Math.round(v / 1000)}k`
      : `৳${Math.round(v)}`;

/**
 * Sales Overview chart: sales (dark green, area) + orders (light green,
 * scaled to its own max), with y-axis labels and date ticks.
 */
export function SalesChart({ series }: { series: SalesPoint[] }) {
  const w = 720;
  const h = 260;
  const padL = 52;
  const padR = 14;
  const padT = 16;
  const padB = 30;
  const maxSales = Math.max(1, ...series.map((d) => d.total));
  const plotW = w - padL - padR;
  const xFor = (i: number) =>
    padL + (series.length === 1 ? plotW / 2 : (i / (series.length - 1)) * plotW);
  const plotH = h - padT - padB;
  const ySales = (v: number) => padT + plotH - (v / maxSales) * plotH;
  const maxOrders = Math.max(1, ...series.map((d) => d.orders));
  const yOrders = (v: number) => padT + plotH - (v / maxOrders) * plotH;
  const sPts = series.map((d, i) => ({ x: xFor(i), y: ySales(d.total) }));
  const oPts = series.map((d, i) => ({ x: xFor(i), y: yOrders(d.orders) }));
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const labelIdx = Array.from(
    new Set(
      [0, 0.25, 0.5, 0.75, 1].map((f) =>
        Math.min(series.length - 1, Math.round(f * (series.length - 1)))
      )
    )
  );

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Sales chart, ${series.length} days, highest day ${taka(maxSales)}`}
    >
      <defs>
        <linearGradient id="khales-sales-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0a7a3d" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0a7a3d" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {ticks.map((f) => {
        const y = padT + plotH - f * plotH;
        return (
          <g key={f}>
            <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="#e2efe5" strokeWidth="1" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="12" fill="#7a8b7f" fontWeight="600">
              {compactMoney(maxSales * f)}
            </text>
          </g>
        );
      })}
      <path
        d={`${smoothPath(sPts)} L ${sPts[sPts.length - 1].x} ${padT + plotH} L ${sPts[0].x} ${padT + plotH} Z`}
        fill="url(#khales-sales-fill)"
      />
      <path d={smoothPath(oPts)} fill="none" stroke="#8fcea6" strokeWidth="2.5" strokeLinecap="round" />
      <path d={smoothPath(sPts)} fill="none" stroke="#0a7a3d" strokeWidth="3" strokeLinecap="round" />
      {series.map((d, i) =>
        series.length <= 31 || i === series.length - 1 ? (
          <circle key={d.date + i} cx={xFor(i)} cy={ySales(d.total)} r="3.5" fill="#fff" stroke="#0a7a3d" strokeWidth="2">
            <title>{`${shortDate(d.date)} · ${taka(d.total)} · ${d.orders} order(s)`}</title>
          </circle>
        ) : null
      )}
      {labelIdx.map((i) => (
        <text
          key={i}
          x={xFor(i)}
          y={h - 8}
          textAnchor={i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"}
          fontSize="12"
          fill="#7a8b7f"
          fontWeight="600"
        >
          {shortDate(series[i].date)}
        </text>
      ))}
    </svg>
  );
}
