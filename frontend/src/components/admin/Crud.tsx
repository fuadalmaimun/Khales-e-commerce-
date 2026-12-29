"use client";
import { useEffect, useState } from "react";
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
}

type Row = Record<string, unknown> & { _id: string };

export default function Crud({
  title, apiPath, dataKey, columns, fields,
}: {
  title: string;
  apiPath: string; // e.g. "/admin/products"
  dataKey: string; // e.g. "products"
  columns: { key: string; label: string }[];
  fields: Field[];
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [form, setForm] = useState<Record<string, string | boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const d = await apiFetch<Record<string, Row[]>>(apiPath);
      setRows(d[dataKey] || []);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "লোড করা যায়নি। ব্যাকএন্ড চালু আছে কিনা দেখুন।");
    } finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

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

  function reset() { setForm({}); setEditingId(null); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const body: Record<string, unknown> = {};
    fields.forEach((field) => {
      const v = form[field.key];
      if (field.type === "number") body[field.key] = v === "" || v == null ? undefined : Number(v);
      else if (field.type === "checkbox") body[field.key] = Boolean(v);
      else body[field.key] = v ?? "";
    });
    try {
      if (editingId) await apiFetch(`${apiPath}/${editingId}`, { method: "PUT", body: JSON.stringify(body) });
      else await apiFetch(apiPath, { method: "POST", body: JSON.stringify(body) });
      setMsg(editingId ? "✅ হালনাগাদ হয়েছে।" : "✅ যোগ হয়েছে।");
      reset();
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি।");
    }
  }

  async function remove(row: Row) {
    if (!window.confirm("নিশ্চিত? এটি মুছে যাবে।")) return;
    try {
      await apiFetch(`${apiPath}/${row._id}`, { method: "DELETE" });
      setMsg("🗑️ মুছে ফেলা হয়েছে।");
      load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "মোছা যায়নি।");
    }
  }

  const cell = (row: Row, key: string) => {
    const v = row[key];
    if (typeof v === "boolean") return v ? "✅ হ্যাঁ" : "—";
    if (v == null || v === "") return "—";
    if (key === "image" && typeof v === "string") {
      // eslint-disable-next-line @next/next/no-img-element
      return <img src={v} alt="" className="w-12 h-12 object-cover rounded-lg" />;
    }
    return String(v);
  };

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-4">{title}</h1>
      {msg && <p className="mb-4 bg-mint text-deep font-semibold rounded-xl px-4 py-2.5">{msg}</p>}

      <form onSubmit={submit} className="bg-white border border-mint rounded-2xl p-5 mb-6">
        <h2 className="font-extrabold text-deep text-lg mb-3">{editingId ? "✏️ সম্পাদনা করুন" : "➕ নতুন যোগ করুন"}</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {fields.map((field) => (
            <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
              <label className="label" htmlFor={`f-${field.key}`}>{field.label}{field.required ? " *" : ""}</label>
              {field.type === "textarea" ? (
                <textarea id={`f-${field.key}`} required={field.required} rows={3} className="field"
                  value={String(form[field.key] ?? "")} placeholder={field.placeholder}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))} />
              ) : field.type === "select" ? (
                <select id={`f-${field.key}`} required={field.required} className="field"
                  value={String(form[field.key] ?? "")}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))}>
                  <option value="">বেছে নিন</option>
                  {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : field.type === "checkbox" ? (
                <label className="flex items-center gap-2 py-2 font-semibold">
                  <input id={`f-${field.key}`} type="checkbox" className="w-5 h-5 accent-[#0a7a3d]"
                    checked={Boolean(form[field.key])}
                    onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.checked }))} />
                  হ্যাঁ
                </label>
              ) : (
                <input id={`f-${field.key}`} type={field.type || "text"} required={field.required} className="field"
                  value={String(form[field.key] ?? "")} placeholder={field.placeholder}
                  onChange={(e) => setForm((f) => ({ ...f, [field.key]: e.target.value }))} />
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-3 mt-4">
          <button className="btn-primary">{editingId ? "হালনাগাদ করুন" : "যোগ করুন"}</button>
          {editingId && (
            <button type="button" onClick={reset} className="py-3 px-6 rounded-full bg-mint text-deep font-bold">বাতিল</button>
          )}
        </div>
      </form>

      {loading ? <p className="text-gray-500">লোড হচ্ছে…</p> : (
        <div className="overflow-x-auto bg-white border border-mint rounded-2xl">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="bg-mint text-deep text-left">
                {columns.map((c) => <th key={c.key} className="px-4 py-3 font-bold">{c.label}</th>)}
                <th className="px-4 py-3 font-bold">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr><td colSpan={columns.length + 1} className="px-4 py-8 text-center text-gray-500">কোনো তথ্য নেই।</td></tr>
              )}
              {rows.map((row) => (
                <tr key={row._id} className="border-t border-mint">
                  {columns.map((c) => <td key={c.key} className="px-4 py-3">{cell(row, c.key)}</td>)}
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button onClick={() => startEdit(row)} className="text-leaf font-bold mr-3">সম্পাদনা</button>
                    <button onClick={() => remove(row)} className="text-red-600 font-bold">মুছুন</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
