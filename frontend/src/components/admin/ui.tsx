import type { ReactNode } from "react";

// Shared admin look: deep Khales green (#063d24 / #0a7a3d) + white cards
// on a pale green workspace, matching the admin reference design.
// Easy English labels.

export const adminInput =
  "w-full min-w-0 rounded-xl border border-[#cfe3d4] bg-white px-3.5 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0a7a3d] focus:ring-2 focus:ring-[#e7f4ec]";
export const adminLabel = "mb-1 block text-sm font-semibold text-slate-700";
export const adminBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#0a7a3d] px-5 py-2.5 font-bold text-white transition hover:bg-[#063d24] disabled:opacity-50";
export const adminBtnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#cfe3d4] bg-white px-5 py-2.5 font-bold text-[#063d24] transition hover:bg-[#e7f4ec] disabled:opacity-50";
export const adminTh =
  "px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500";
export const adminTd = "px-4 py-3 align-middle text-slate-800";
export const adminCard =
  "rounded-2xl border border-[#e2efe5] bg-white shadow-[0_1px_3px_rgba(6,61,36,0.06)]";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold text-[#063d24] sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${adminCard} ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef5f0] px-5 py-3.5">
          {title &&
            (typeof title === "string" ? (
              <h2 className="font-extrabold text-[#063d24]">{title}</h2>
            ) : (
              title
            ))}
          {action}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Notice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "success" | "error";
}) {
  const styles = {
    info: "border-[#cfe3d4] bg-white text-slate-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-rose-200 bg-rose-50 text-rose-800",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : undefined}
      className={`mb-4 rounded-xl border px-4 py-3 font-semibold ${styles}`}>
      {children}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

// English order-status labels + badge colours for the admin panel.
export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export const statusText: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const statusStyles: Record<string, string> = {
  pending: "bg-orange-100 text-orange-700",
  confirmed: "bg-lime-100 text-lime-800",
  processing: "bg-slate-200 text-slate-700",
  shipped: "bg-sky-100 text-sky-700",
  out_for_delivery: "bg-indigo-100 text-indigo-700",
  delivered: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-rose-100 text-rose-800",
};

export function StatusBadge({ status }: { status?: string }) {
  const key = status || "pending";
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${
        statusStyles[key] || "bg-slate-200 text-slate-700"
      }`}
    >
      {statusText[key] || key}
    </span>
  );
}

export function formatDate(iso?: string | Date | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}
