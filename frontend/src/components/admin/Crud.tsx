"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeader,
  adminBtn,
  adminBtnGhost,
  adminInput,
  adminLabel,
  adminTd,
  adminTh,
} from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";

// Simple reusable admin CRUD: list + add/edit form + delete.
// Each admin page just passes its API path, response key, columns and fields.

export interface Field {
  key: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select" | "checkbox";
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  help?: string;
}

type Row = Record<string, unknown> & { _id: string };

export default function Crud({
  title,
  subtitle,
  itemName = "item",
  itemNamePlural,
  apiPath,
  dataKey,
  columns,
  fields,
}: {
  title: string;
  subtitle?: string;
  itemName?: string; // e.g. "product" — used in messages
  itemNamePlural?: string; // e.g. "categories" (default: itemName + "s")
  apiPath: string; // e.g. "/admin/products"
  dataKey: string; // e.g. "products"
  columns: { key: string; label: string }[];
  fields: Field[];
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<"success" | "error">("success");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const plural = itemNamePlural || `${itemName}s`;

  async function load() {
    setLoading(true);
    try {
      const d = await apiFetch<Record<string, Row[]>>(apiPath);
      setRows(d[dataKey] || []);
    } catch (err) {
      setMsgTone("error");
      setMsg(
        err instanceof Error
          ? err.message
          : "Could not load. Please check the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      columns.some((c) => String(r[c.key] ?? "").toLowerCase().includes(q))
    );
  }, [rows, search, columns]);

  function startEdit(row: Row) {
    const f: Record<string, string | boolean> = {};
    fields.forEach((field) => {
      const v = row[field.key];
      f[field.key] = field.type === "checkbox" ? Boolean(v) : v == null ? "" : String(v);
    });
    setForm(f);
    setEditingId(row._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setForm({});
    setEditingId(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setSaving(true);
    const body: Record<string, unknown> = {};
    fields.forEach((field) => {
      const v = form[field.key];
      if (field.type === "number") body[field.key] = v === "" || v == null ? undefined : Number(v);
      else if (field.type === "checkbox") body[field.key] = Boolean(v);
      else body[field.key] = v ?? "";
    });
    try {
      if (editingId)
        await apiFetch(`${apiPath}/${editingId}`, { method: "PUT", body: JSON.stringify(body) });
      else await apiFetch(apiPath, { method: "POST", body: JSON.stringify(body) });
      setMsgTone("success");
      setMsg(editingId ? `Saved. The ${itemName} is updated.` : `Added. The new ${itemName} is live.`);
      reset();
      load();
    } catch (err) {
      setMsgTone("error");
      setMsg(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: Row) {
    if (!window.confirm(`Delete this ${itemName}? This cannot be undone.`)) return;
    try {
      await apiFetch(`${apiPath}/${row._id}`, { method: "DELETE" });
      setMsgTone("success");
      setMsg(`Deleted. The ${itemName} is removed.`);
      if (editingId === row._id) reset();
      load();
    } catch (err) {
      setMsgTone("error");
      setMsg(err instanceof Error ? err.message : "Could not delete. Please try again.");
    }
  }

  const cell = (row: Row, key: string) => {
    const v = row[key];
    if (typeof v === "boolean")
      return v ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
          <Check className="h-3.5 w-3.5" aria-hidden /> Yes
        </span>
      ) : (
        <span className="text-slate-400">No</span>
      );
    if (v == null || v === "") return <span className="text-slate-400">—</span>;
    if (key === "image" && typeof v === "string") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={v} alt="" className="h-12 w-12 rounded-lg object-cover" />;
    }
    return String(v);
  };

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        action={
          <span className="rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-extrabold text-white">
            {rows.length} total
          </span>
        }
      />
      {msg && <Notice tone={msgTone}>{msg}</Notice>}

      <form
        onSubmit={submit}
        className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-900">
          {editingId ? (
            <>
              <Pencil className="h-5 w-5 text-slate-500" aria-hidden /> Edit {itemName}
            </>
          ) : (
            <>
              <Plus className="h-5 w-5 text-slate-500" aria-hidden /> Add new {itemName}
            </>
          )}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
              <label className={adminLabel} htmlFor={`f-${field.key}`}>
                {field.label}
                {field.required ? " *" : ""}
              </label>
              {field.type === "textarea" ? (
                <textarea
                  id={`f-${field.key}`}
                  required={field.required}
                  rows={3}
                  className={adminInput}
                  value={String(form[field.key] ?? "")}
                  placeholder={field.placeholder}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                />
              ) : field.type === "select" ? (
                <select
                  id={`f-${field.key}`}
                  required={field.required}
                  className={adminInput}
                  value={String(form[field.key] ?? "")}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                >
                  <option value="">Select…</option>
                  {field.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <label className="flex cursor-pointer items-center gap-2.5 py-2.5 font-semibold text-slate-700">
                  <input
                    id={`f-${field.key}`}
                    type="checkbox"
                    className="h-5 w-5 accent-slate-900"
                    checked={Boolean(form[field.key])}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.checked }))}
                  />
                  Yes, turn this on
                </label>
              ) : (
                <input
                  id={`f-${field.key}`}
                  type={field.type || "text"}
                  required={field.required}
                  className={adminInput}
                  value={String(form[field.key] ?? "")}
                  placeholder={field.placeholder}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                />
              )}
              {field.help && <p className="mt-1 text-xs text-slate-400">{field.help}</p>}
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button disabled={saving} className={adminBtn}>
            {editingId ? (
              <>
                <Check className="h-4 w-4" aria-hidden /> {saving ? "Saving…" : "Save changes"}
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" aria-hidden /> {saving ? "Adding…" : `Add ${itemName}`}
              </>
            )}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className={adminBtnGhost}>
              <X className="h-4 w-4" aria-hidden /> Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="font-extrabold text-slate-900">
            All {plural}{" "}
            <span className="font-semibold text-slate-400">
              ({shown.length}
              {search ? ` of ${rows.length}` : ""})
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
              placeholder={`Search ${plural}…`}
              aria-label={`Search ${plural}`}
              className={`${adminInput} !w-56 !py-2 pl-9`}
            />
          </div>
        </div>
        {loading ? (
          <p className="px-5 py-8 text-center font-semibold text-slate-500">Loading…</p>
        ) : shown.length === 0 ? (
          <EmptyState>
            {search
              ? `Nothing matches “${search}”.`
              : `No ${plural} yet. Add the first one above.`}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  {columns.map((c) => (
                    <th key={c.key} className={adminTh}>
                      {c.label}
                    </th>
                  ))}
                  <th className={adminTh}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr
                    key={row._id}
                    className={`border-b border-slate-50 last:border-0 ${
                      editingId === row._id ? "bg-amber-50" : ""
                    }`}
                  >
                    {columns.map((c) => (
                      <td key={c.key} className={adminTd}>
                        {cell(row, c.key)}
                      </td>
                    ))}
                    <td className={`${adminTd} whitespace-nowrap`}>
                      <button
                        type="button"
                        onClick={() => startEdit(row)}
                        className="mr-2 inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 font-bold text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> Delete
                      </button>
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
