"use client";
import { useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, User } from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeader,
  adminInput,
  adminTd,
  adminTh,
} from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import type { User as Customer } from "@/lib/types";

export default function CustomersClient() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    apiFetch<{ customers: Customer[] }>("/admin/customers")
      .then((d) => setCustomers(d.customers || []))
      .catch((err) =>
        setMsg(err instanceof Error ? err.message : "Could not load the customer list.")
      )
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.email, c.phone, c.address?.district, c.address?.thana]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [customers, search]);

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle="Everyone who created a customer account in the shop."
        action={
          <span className="rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-extrabold text-white">
            {customers.length} total
          </span>
        }
      />
      {msg && <Notice tone="error">{msg}</Notice>}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="font-extrabold text-slate-900">
            All customers{" "}
            <span className="font-semibold text-slate-400">
              ({shown.length}
              {search ? ` of ${customers.length}` : ""})
            </span>
          </h2>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone…"
              aria-label="Search customers"
              className={`${adminInput} !w-60 !py-2 pl-9`}
            />
          </div>
        </div>
        {loading ? (
          <p className="px-5 py-8 text-center font-semibold text-slate-500">Loading…</p>
        ) : shown.length === 0 ? (
          <EmptyState>
            {search ? `No customer matches “${search}”.` : "No customers yet."}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className={adminTh}>Name</th>
                  <th className={adminTh}>Email</th>
                  <th className={adminTh}>Phone</th>
                  <th className={adminTh}>Address</th>
                  <th className={adminTh}>Role</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c, i) => (
                  <tr key={c._id || c.id || i} className="border-b border-slate-50 last:border-0">
                    <td className={`${adminTd} font-bold text-slate-900`}>{c.name}</td>
                    <td className={adminTd}>{c.email}</td>
                    <td className={adminTd}>{c.phone || "—"}</td>
                    <td className={adminTd}>
                      {c.address?.address
                        ? [c.address.address, c.address.thana, c.address.district]
                            .filter(Boolean)
                            .join(", ")
                        : "—"}
                    </td>
                    <td className={adminTd}>
                      {c.role === "admin" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-400">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                          <User className="h-3.5 w-3.5" aria-hidden /> Customer
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
