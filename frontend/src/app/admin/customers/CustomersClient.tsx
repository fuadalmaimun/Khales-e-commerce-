"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { User } from "@/lib/types";

export default function CustomersClient() {
  const [customers, setCustomers] = useState<User[]>([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ customers: User[] }>("/admin/customers")
      .then((d) => setCustomers(d.customers || []))
      .catch((err) => setMsg(err instanceof Error ? err.message : "ক্রেতা তালিকা লোড করা যায়নি।"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-deep mb-4">👥 ক্রেতা তালিকা ({customers.length})</h1>
      {msg && <p className="mb-4 bg-mint text-deep font-semibold rounded-xl px-4 py-2.5">{msg}</p>}
      {loading ? <p className="text-gray-500">লোড হচ্ছে…</p> : (
        <div className="overflow-x-auto bg-white border border-mint rounded-2xl">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="bg-mint text-deep text-left">
                <th className="px-4 py-3">নাম</th><th className="px-4 py-3">ইমেইল</th>
                <th className="px-4 py-3">মোবাইল</th><th className="px-4 py-3">ঠিকানা</th><th className="px-4 py-3">ভূমিকা</th>
              </tr>
            </thead>
            <tbody>
              {customers.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-500">কোনো ক্রেতা নেই।</td></tr>
              )}
              {customers.map((c, i) => (
                <tr key={c._id || i} className="border-t border-mint">
                  <td className="px-4 py-3 font-semibold">{c.name}</td>
                  <td className="px-4 py-3">{c.email}</td>
                  <td className="px-4 py-3">{c.phone || "—"}</td>
                  <td className="px-4 py-3">{c.address?.address ? `${c.address.address}, ${c.address.thana || ""}, ${c.address.district || ""}` : "—"}</td>
                  <td className="px-4 py-3">{c.role === "admin" ? "অ্যাডমিন" : "ক্রেতা"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
