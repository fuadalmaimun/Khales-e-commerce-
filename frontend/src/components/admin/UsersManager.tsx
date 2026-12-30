"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, Check, Search, ShieldCheck, User } from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeader,
  adminCard,
  adminInput,
  adminTd,
  adminTh,
  formatDate,
} from "@/components/admin/ui";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type { User as AdminUser } from "@/lib/types";

// User management backed by GET /admin/users and PATCH /admin/users/:id.
// mode "customers" shows customer accounts only (Customer Management);
// mode "all" shows everyone (Admin & Permissions). If the new endpoint is
// not live yet, the customers page falls back to the legacy read-only
// /admin/customers list and says so.

type ActionKind = "block" | "unblock" | "makeAdmin" | "makeCustomer";

const ACTION_TEXT: Record<
  ActionKind,
  { title: string; body: (name: string) => string; confirm: string; danger?: boolean }
> = {
  block: {
    title: "Block this user?",
    body: (name) =>
      `${name} will not be able to log in or place orders until you unblock them.`,
    confirm: "Yes, block",
    danger: true,
  },
  unblock: {
    title: "Unblock this user?",
    body: (name) => `${name} will be able to log in and order again.`,
    confirm: "Yes, unblock",
  },
  makeAdmin: {
    title: "Make this user an admin?",
    body: (name) =>
      `${name} will get full access to this admin panel, including products, orders and settings. Only do this for someone you trust.`,
    confirm: "Yes, make admin",
  },
  makeCustomer: {
    title: "Remove admin access?",
    body: (name) =>
      `${name} will become a normal customer and will no longer be able to open this admin panel.`,
    confirm: "Yes, make customer",
    danger: true,
  },
};

function userId(u: AdminUser): string {
  return u.id || u._id || "";
}

function initials(name?: string): string {
  return (
    (name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "?"
  );
}

export default function UsersManager({
  mode,
  title,
  subtitle,
}: {
  mode: "customers" | "all";
  title: string;
  subtitle: string;
}) {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [legacy, setLegacy] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<{ user: AdminUser; kind: ActionKind } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await apiFetch<{ users: AdminUser[] }>("/admin/users");
      setUsers(d.users || []);
      setLegacy(false);
      setError("");
    } catch (err) {
      if (mode === "customers") {
        try {
          const d = await apiFetch<{ customers: AdminUser[] }>("/admin/customers");
          setUsers(d.customers || []);
          setLegacy(true);
          setError("");
          return;
        } catch {
          /* fall through to the error below */
        }
      }
      setError(
        err instanceof Error ? err.message : "Could not load the user list."
      );
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    // Arriving from global search: /admin/customers?q=Name
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
    load();
  }, [load]);

  const scoped = useMemo(
    () => (mode === "customers" ? users.filter((u) => u.role !== "admin") : users),
    [users, mode]
  );

  const counts = useMemo(
    () => ({
      total: scoped.length,
      admins: users.filter((u) => u.role === "admin").length,
      customers: users.filter((u) => u.role !== "admin").length,
      blocked: scoped.filter((u) => u.isBlocked).length,
    }),
    [users, scoped]
  );

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return scoped;
    return scoped.filter((u) =>
      [
        u.name,
        u.email,
        u.phone,
        u.role,
        u.isBlocked ? "blocked" : "",
        u.address?.district,
        u.address?.thana,
        u.address?.address,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [scoped, search]);

  const isSelf = (u: AdminUser) =>
    Boolean(me && userId(u) && (userId(u) === me.id || userId(u) === me._id));

  async function runAction() {
    if (!pending) return;
    const { user: target, kind } = pending;
    const body =
      kind === "block"
        ? { isBlocked: true }
        : kind === "unblock"
          ? { isBlocked: false }
          : kind === "makeAdmin"
            ? { role: "admin" }
            : { role: "customer" };
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await apiFetch(`/admin/users/${encodeURIComponent(userId(target))}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setPending(null);
      setSuccess(
        kind === "block"
          ? `${target.name} is now blocked.`
          : kind === "unblock"
            ? `${target.name} is unblocked and can log in again.`
            : kind === "makeAdmin"
              ? `${target.name} is now an admin.`
              : `${target.name} is now a customer.`
      );
      await load();
    } catch (err) {
      setPending(null);
      setError(
        err instanceof Error
          ? err.message
          : "Could not update this user. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  const roleBadge = (u: AdminUser) => (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {u.role === "admin" ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#063d24] px-2.5 py-1 text-xs font-bold text-[#cdeed6]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Admin
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#e7f4ec] px-2.5 py-1 text-xs font-bold text-[#063d24]">
          <User className="h-3.5 w-3.5" aria-hidden /> Customer
        </span>
      )}
      {u.isBlocked && (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
          <Ban className="h-3.5 w-3.5" aria-hidden /> Blocked
        </span>
      )}
      {isSelf(u) && (
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
          You
        </span>
      )}
    </span>
  );

  const actionButtons = (u: AdminUser) => {
    const self = isSelf(u);
    const disabled = self || legacy || busy;
    const btn =
      "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[13px] font-bold transition disabled:cursor-not-allowed disabled:opacity-40";
    return (
      <div className="flex flex-wrap gap-1.5">
        {u.role === "admin" ? (
          <button
            type="button"
            disabled={disabled}
            title={self ? "You cannot change your own account" : undefined}
            onClick={() => setPending({ user: u, kind: "makeCustomer" })}
            className={`${btn} border-[#cfe3d4] text-[#063d24] hover:bg-[#e7f4ec]`}
          >
            <User className="h-3.5 w-3.5" aria-hidden /> Make Customer
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            title={self ? "You cannot change your own account" : undefined}
            onClick={() => setPending({ user: u, kind: "makeAdmin" })}
            className={`${btn} border-[#cfe3d4] text-[#063d24] hover:bg-[#e7f4ec]`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Make Admin
          </button>
        )}
        {u.isBlocked ? (
          <button
            type="button"
            disabled={disabled}
            title={self ? "You cannot change your own account" : undefined}
            onClick={() => setPending({ user: u, kind: "unblock" })}
            className={`${btn} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}
          >
            <Check className="h-3.5 w-3.5" aria-hidden /> Unblock
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            title={self ? "You cannot change your own account" : undefined}
            onClick={() => setPending({ user: u, kind: "block" })}
            className={`${btn} border-rose-200 text-rose-700 hover:bg-rose-50`}
          >
            <Ban className="h-3.5 w-3.5" aria-hidden /> Block
          </button>
        )}
      </div>
    );
  };

  const addressText = (u: AdminUser) =>
    u.address?.address || u.address?.thana || u.address?.district
      ? [u.address?.address, u.address?.thana, u.address?.district]
          .filter(Boolean)
          .join(", ")
      : "—";

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          <span className="rounded-full bg-[#063d24] px-3.5 py-1.5 text-sm font-extrabold text-white">
            {counts.total} total
          </span>
        }
      />
      {success && <Notice tone="success">{success}</Notice>}
      {error && (
        <Notice tone="error">
          {error}{" "}
          <button type="button" onClick={load} className="underline">
            Try again
          </button>
        </Notice>
      )}
      {legacy && (
        <Notice>
          Showing the customer list in read-only mode — block and role actions
          will work once the user-management API is live.
        </Notice>
      )}

      {/* Summary chips */}
      <div className="mb-4 flex flex-wrap gap-2">
        {[
          { label: mode === "customers" ? "Customers" : "All users", value: counts.total },
          ...(mode === "all" ? [{ label: "Admins", value: counts.admins }] : []),
          ...(mode === "all" ? [{ label: "Customers", value: counts.customers }] : []),
          { label: "Blocked", value: counts.blocked },
        ].map((c) => (
          <span
            key={c.label}
            className="rounded-full border border-[#cfe3d4] bg-white px-3.5 py-1.5 text-sm font-bold text-slate-600"
          >
            {c.label}: <strong className="text-[#063d24]">{c.value}</strong>
          </span>
        ))}
      </div>

      <div className={`${adminCard} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef5f0] px-5 py-3.5">
          <h2 className="font-extrabold text-[#063d24]">
            {mode === "customers" ? "All customers" : "All users"}{" "}
            <span className="font-semibold text-slate-400">
              ({shown.length}
              {search ? ` of ${scoped.length}` : ""})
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
              aria-label="Search users"
              className={`${adminInput} !w-60 !rounded-full !py-2 pl-9`}
            />
          </div>
        </div>

        {loading ? (
          <p className="px-5 py-8 text-center font-semibold text-slate-500">Loading…</p>
        ) : shown.length === 0 ? (
          <EmptyState>
            {search
              ? `No user matches “${search}”.`
              : mode === "customers"
                ? "No customers yet."
                : "No users yet."}
          </EmptyState>
        ) : (
          <>
            {/* Mobile cards */}
            <ul className="divide-y divide-[#eef5f0] md:hidden">
              {shown.map((u) => (
                <li key={userId(u) || u.email} className="px-4 py-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e7f4ec] font-extrabold text-[#0a7a3d]">
                      {initials(u.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-extrabold text-slate-900">{u.name}</p>
                      <p className="truncate text-sm text-slate-500">{u.email}</p>
                      <p className="text-sm text-slate-500">
                        {u.phone || "No phone"} · Joined {formatDate(u.createdAt)}
                      </p>
                      <div className="mt-1.5">{roleBadge(u)}</div>
                    </div>
                  </div>
                  <div className="mt-3">{actionButtons(u)}</div>
                </li>
              ))}
            </ul>
            {/* Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-[#eef5f0] bg-[#f7faf7]">
                    <th className={adminTh}>User</th>
                    <th className={adminTh}>Phone</th>
                    <th className={adminTh}>Address</th>
                    <th className={adminTh}>Joined</th>
                    <th className={adminTh}>Role</th>
                    <th className={adminTh}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((u) => (
                    <tr
                      key={userId(u) || u.email}
                      className={`border-b border-[#f4f8f5] last:border-0 ${
                        u.isBlocked ? "bg-rose-50/40" : ""
                      }`}
                    >
                      <td className={adminTd}>
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e7f4ec] font-extrabold text-[#0a7a3d]">
                            {initials(u.name)}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-bold text-slate-900">
                              {u.name}
                            </span>
                            <span className="block truncate text-xs text-slate-400">
                              {u.email}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className={`${adminTd} whitespace-nowrap`}>{u.phone || "—"}</td>
                      <td className={`${adminTd} max-w-[220px]`}>
                        <span className="line-clamp-2">{addressText(u)}</span>
                      </td>
                      <td className={`${adminTd} whitespace-nowrap`}>
                        {formatDate(u.createdAt)}
                      </td>
                      <td className={adminTd}>{roleBadge(u)}</td>
                      <td className={adminTd}>{actionButtons(u)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Confirm dialog */}
      {pending && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label={ACTION_TEXT[pending.kind].title}
        >
          <button
            type="button"
            aria-label="Cancel"
            className="absolute inset-0 bg-[#042e1b]/60"
            onClick={() => !busy && setPending(null)}
          />
          <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-extrabold text-[#063d24]">
              {ACTION_TEXT[pending.kind].title}
            </h2>
            <p className="mt-2 text-slate-600">
              {ACTION_TEXT[pending.kind].body(pending.user.name)}
            </p>
            <p className="mt-2 truncate text-sm font-semibold text-slate-400">
              {pending.user.email}
              {pending.user.phone ? ` · ${pending.user.phone}` : ""}
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => setPending(null)}
                className="flex-1 rounded-xl border border-[#cfe3d4] px-4 py-3 font-bold text-[#063d24] transition hover:bg-[#e7f4ec] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={runAction}
                className={`flex-1 rounded-xl px-4 py-3 font-bold text-white transition disabled:opacity-50 ${
                  ACTION_TEXT[pending.kind].danger
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-[#0a7a3d] hover:bg-[#063d24]"
                }`}
              >
                {busy ? "Working…" : ACTION_TEXT[pending.kind].confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
