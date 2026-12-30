"use client";
import { useEffect, useMemo, useState } from "react";
import { Check, ImagePlus, Loader2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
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
  type?: "text" | "number" | "textarea" | "select" | "checkbox" | "image" | "multicheck";
  defaultValue?: string[];
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  help?: string;
}


// Image upload field: file picker -> signed Cloudinary upload (signature
// from our admin-only backend) -> stored secure_url. No manual URL input.
function ImageField({
  id, value, onChange,
}: {
  id: string;
  value: string;
  onChange: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(""); setBusy(true); setProgress(0);
    try {
      const sign = await apiFetch<{
        cloudName: string; apiKey: string; timestamp: number;
        signature: string; folder: string;
      }>("/admin/upload/sign", { method: "POST", body: JSON.stringify({ folder: "khales" }) });
      const url = await new Promise<string>((resolve, reject) => {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("api_key", sign.apiKey);
        fd.append("timestamp", String(sign.timestamp));
        fd.append("signature", sign.signature);
        fd.append("folder", sign.folder);
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
          try {
            const d = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300 && d.secure_url) resolve(d.secure_url);
            else reject(new Error(d?.error?.message || "Upload failed. Please try again."));
          } catch { reject(new Error("Upload failed. Please try again.")); }
        };
        xhr.onerror = () => reject(new Error("Upload failed. Check your internet and try again."));
        xhr.send(fd);
      });
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-16 w-16 rounded-lg border border-slate-200 object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400">
            <ImagePlus className="h-6 w-6" aria-hidden />
          </span>
        )}
        <div>
          <label htmlFor={id} className={`${adminBtnGhost} cursor-pointer`}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
            {busy ? `Uploading ${progress}%` : value ? "Change image" : "Upload image"}
          </label>
          <input id={id} type="file" accept="image/*" className="hidden" disabled={busy}
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          {value && !busy && (
            <button type="button" onClick={() => onChange("")}
              className="ml-2 text-sm font-semibold text-red-600 hover:underline">Remove</button>
          )}
        </div>
      </div>
      {busy && (
        <div className="mt-2 h-2 w-full overflow-hidden rounded bg-slate-100">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {error && <p className="mt-1 text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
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
  // New items start ACTIVE by default (isActive ticked) so a newly added
  // banner/product shows on the site immediately without extra ticking.
  type FormVal = string | boolean | string[];
  const defaultForm = (): Record<string, FormVal> => {
    const f: Record<string, FormVal> = {};
    fields.forEach((field) => {
      if (field.key === "isActive") f[field.key] = true;
      if (field.type === "multicheck") f[field.key] = field.defaultValue ?? [];
    });
    return f;
  };
  const [form, setForm] = useState<Record<string, FormVal>>(defaultForm);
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
    // Arriving from global search: /admin/products?q=Name
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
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
    const f: Record<string, string | boolean | string[]> = {};
    fields.forEach((field) => {
      const v = row[field.key];
      if (field.type === "multicheck") {
        // New array, or migrate legacy single placement (+ showInPopup)
        const list = Array.isArray(v) && v.length ? v.map(String)
          : row.placement ? [String(row.placement)] : [];
        if (row.showInPopup && !list.includes("popup")) list.push("popup");
        f[field.key] = list;
      } else {
        f[field.key] = field.type === "checkbox" ? Boolean(v) : v == null || v === "" ? "" : String(v);
      }
    });
    setForm(f);
    setEditingId(row._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setForm(defaultForm());
    setEditingId(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const missingMulti = fields.find((f) => f.type === "multicheck" && f.required && !(form[f.key] as string[])?.length);
    if (missingMulti) {
      setMsgTone("error");
      setMsg(`Please tick at least one option for "${missingMulti.label}".`);
      return;
    }
    const missingImage = fields.find((f) => f.type === "image" && f.required && !form[f.key]);
    if (missingImage) {
      setMsgTone("error");
      setMsg(`Please upload a ${missingImage.label.toLowerCase()} first.`);
      return;
    }
    setSaving(true);
    const body: Record<string, unknown> = {};
    fields.forEach((field) => {
      const v = form[field.key];
      if (field.type === "number") body[field.key] = v === "" || v == null ? undefined : Number(v);
      else if (field.type === "checkbox") body[field.key] = Boolean(v);
      else if (field.type === "multicheck") body[field.key] = Array.isArray(v) ? v : [];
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
    if (Array.isArray(v)) {
      // Legacy fallback: show single placement if array empty
      const list = v.length ? v : row.placement ? [row.placement] : [];
      return list.length ? (
        <span className="flex flex-wrap gap-1">{list.map((x) => (
          <span key={String(x)} className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">{String(x)}</span>
        ))}</span>
      ) : <span className="text-slate-400">—</span>;
    }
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
              {field.type === "image" ? (
                <ImageField
                  id={`f-${field.key}`}
                  value={String(form[field.key] ?? "")}
                  onChange={(url) => setForm((f) => ({ ...f, [field.key]: url }))}
                />
              ) : field.type === "textarea" ? (
                <textarea
                  id={`f-${field.key}`}
                  required={field.required}
                  rows={3}
                  className={adminInput}
                  value={String(form[field.key] ?? "")}
                  placeholder={field.placeholder}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}
                />
              ) : field.type === "multicheck" ? (
                <div className="space-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {field.options?.map((o) => {
                    const list = (form[field.key] as string[]) ?? [];
                    const checked = list.includes(o.value);
                    return (
                      <label key={o.value} className="flex cursor-pointer items-center gap-2.5 py-1.5 font-semibold text-slate-700">
                        <input type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-700" checked={checked}
                          onChange={(e) => setForm((f) => ({
                            ...f,
                            [field.key]: e.target.checked ? [...list, o.value] : list.filter((x) => x !== o.value),
                          }))} />
                        {o.label}
                      </label>
                    );
                  })}
                  <p className="pt-1 text-xs font-semibold text-emerald-700">Tick one or many — same banner can show in many places.</p>
                </div>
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
