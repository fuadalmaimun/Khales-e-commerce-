"use client";
import { useCallback, useEffect, useState } from "react";
import { Bell, BellRing, Megaphone, RefreshCw, Send } from "lucide-react";
import { Notice, PageHeader, adminBtn, adminCard, adminInput, adminLabel } from "@/components/admin/ui";
import { apiFetch } from "@/lib/api";
import { fetchPushConfig, subscribePush, lastPushError } from "@/lib/push-client";

interface Log { _id: string; type: string; title: string; body: string; audience: string; sent: number; createdAt: string }
interface Msg { _id: string; name: string; phone: string; message: string; isRead: boolean; createdAt: string }
interface Status {
  configured: boolean;
  vapidConfigured?: boolean;
  fcmConfigured?: boolean;
  firebaseConfig?: Record<string, string>;
  subscribers: { total: number; admins: number; customers: number };
  types: string[];
  toggles: Record<string, boolean>;
  templates?: Record<string, { title?: string; body?: string }>;
  logs: Log[];
  messages: Msg[];
}

const TYPE_LABELS: Record<string, string> = {
  welcome: "Welcome (customer)", order_placed: "Order placed", order_confirmed: "Order confirmed",
  order_processing: "Order processing", order_shipped: "Order shipped",
  order_out_for_delivery: "Out for delivery", order_delivered: "Order delivered",
  order_cancelled: "Order cancelled (customer)", offer: "Offers / broadcast",
  new_product: "New product", back_in_stock: "Back in stock", price_drop: "Price drop",
  wishlist_offer: "Wishlist offer", cart_reminder: "Cart reminder", review_request: "Review request",
  admin_new_order: "New order (admin)", admin_order_cancelled: "Order cancelled (admin)",
  admin_new_customer: "New customer (admin)", admin_low_stock: "Low stock (admin)",
  admin_out_of_stock: "Out of stock (admin)", admin_new_review: "New review (admin)",
  admin_new_message: "New message (admin)", admin_payment: "Payment update (admin)",
  admin_daily_sales: "Daily sales (admin)", admin_system_error: "System error (admin)",
};


export default function NotificationsClient() {
  const [status, setStatus] = useState<Status | null>(null);
  const [msg, setMsg] = useState("");
  const [tone, setTone] = useState<"success" | "error">("success");
  const [busy, setBusy] = useState(false);
  const [templates, setTemplates] = useState<Record<string, { title: string; body: string }>>({});
  const [form, setForm] = useState({ title: "", body: "", url: "/", audience: "customers" });

  const load = useCallback(() => {
    apiFetch<Status>("/push/admin/status").then(setStatus).catch((e) => { setMsg(e.message); setTone("error"); });
  }, []);
  useEffect(load, [load]);

  function note(text: string, ok = true) { setMsg(text); setTone(ok ? "success" : "error"); }

  async function enableOnThisDevice() {
    setBusy(true);
    try {
      const cfg = await fetchPushConfig();
      if (!cfg.firebase && !cfg.vapidPublicKey) { note("Firebase/VAPID is not set yet — see setup steps below.", false); return; }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { note("Notification permission was not granted.", false); return; }
      const result = await subscribePush(cfg);
      note(result ? `Notifications enabled on this device as admin (${result.toUpperCase()}).` : `Could not subscribe: ${lastPushError || "unknown error"}`, Boolean(result));
      load();
    } catch (e) { note(e instanceof Error ? e.message : "Failed", false); }
    finally { setBusy(false); }
  }

  const [fb, setFb] = useState<Record<string, string>>({});
  useEffect(() => { if (status?.firebaseConfig) setFb(status.firebaseConfig); }, [status?.firebaseConfig]);
  useEffect(() => { if (status?.templates) setTemplates(Object.fromEntries(Object.entries(status.templates).map(([k,v]) => [k, { title: v.title || "", body: v.body || "" }]))); }, [status?.templates]);
  async function saveFirebase(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      await apiFetch("/push/admin/firebase-config", { method: "PUT", body: JSON.stringify(fb) });
      note("Firebase public config saved. Server key still goes in Vercel env (see steps).");
      load();
    } catch (err) { note(err instanceof Error ? err.message : "Failed", false); }
    finally { setBusy(false); }
  }

  async function broadcast(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      const r = await apiFetch<{ sent: number; subscribers: number; configured: boolean }>("/push/broadcast", {
        method: "POST", body: JSON.stringify(form),
      });
      note(r.configured ? `Sent to ${r.sent} device(s) of ${r.subscribers} subscriber(s).`
        : "Saved in history, but VAPID keys are not set — nobody received it yet. See setup steps.");
      setForm({ ...form, title: "", body: "" });
      load();
    } catch (err) { note(err instanceof Error ? err.message : "Failed", false); }
    finally { setBusy(false); }
  }

  async function toggle(type: string, value: boolean) {
    if (!status) return;
    setStatus({ ...status, toggles: { ...status.toggles, [type]: value } });
    try { await apiFetch("/push/admin/toggles", { method: "PUT", body: JSON.stringify({ [type]: value }) }); }
    catch (err) { note(err instanceof Error ? err.message : "Failed", false); load(); }
  }

  async function saveTemplates() {
    setBusy(true);
    try { await apiFetch("/push/admin/templates", { method: "PUT", body: JSON.stringify(templates) }); note("Templates saved. Empty = default text. {title} / {body} = original text."); load(); }
    catch (err) { note(err instanceof Error ? err.message : "Failed", false); }
    finally { setBusy(false); }
  }
  async function action(path: string, label: string) {
    setBusy(true);
    try {
      const r = await apiFetch<Record<string, unknown>>(path, { method: "POST", body: "{}" });
      note(`${label}: ${JSON.stringify(r.results ?? r)}`);
      load();
    } catch (err) { note(err instanceof Error ? err.message : "Failed", false); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <PageHeader title="Push Notifications" subtitle="Customer + admin notifications, broadcast offers and on/off switches." />
      {msg && <Notice tone={tone}>{msg}</Notice>}

      <div className={`${adminCard} p-5 mb-5`}>
        <h2 className="font-extrabold text-deep text-lg flex items-center gap-2"><BellRing className="w-5 h-5" aria-hidden />Status</h2>
        {!status ? <p className="text-sm text-slate-500 mt-2">Loading…</p> : (
          <>
            <p className="text-sm mt-2">
              {status.configured
                ? <span className="font-bold text-leaf">✅ Push is live ({status.fcmConfigured ? "Firebase FCM" : "Web Push VAPID"}).</span>
                : <span className="font-bold text-rose-600">⚠️ Firebase/VAPID not set — notifications are logged but not delivered yet.</span>}
              <span className="block text-slate-600 mt-1">
                FCM server: {status.fcmConfigured ? "✅ configured" : "❌ env missing"} ·
                Firebase web config: {status.firebaseConfig?.apiKey ? "✅ saved" : "❌ not saved"} ·
                VAPID fallback: {status.vapidConfigured ? "✅" : "❌"}
              </span>
            </p>
            <p className="text-sm text-slate-600 mt-1">
              Subscribers: <strong>{status.subscribers.total}</strong> total · {status.subscribers.customers} customer/guest · {status.subscribers.admins} admin
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <button className={adminBtn} disabled={busy} onClick={enableOnThisDevice}>
                <Bell className="w-4 h-4" aria-hidden /> Enable on this device (admin)
              </button>
              <button className={adminBtn} disabled={busy} onClick={() => action("/push/admin/test", "Test")}>
                <Send className="w-4 h-4" aria-hidden /> Send test to admins
              </button>
              <button className={adminBtn} disabled={busy} onClick={() => action("/push/admin/run-reminders", "Reminders")}>
                <RefreshCw className="w-4 h-4" aria-hidden /> Run cart/review/daily reminders
              </button>
            </div>
            {!status.configured && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-4 text-sm text-amber-900">
                <p className="font-extrabold">Firebase setup (one time, Fuad):</p>
                <ol className="list-decimal ms-5 mt-1 space-y-1">
                  <li>Go to <strong>console.firebase.google.com</strong> → Add project → name it <strong>Khales Product</strong> → create.</li>
                  <li>Project settings → Your apps → <strong>Web (&lt;/&gt;)</strong> → register app “Khales Web” → copy the <strong>firebaseConfig</strong> values into the form below and Save.</li>
                  <li>Project settings → <strong>Cloud Messaging</strong> tab → Web configuration → <strong>Generate key pair</strong> → copy that key into “Web Push certificate (vapidKey)” below.</li>
                  <li>Project settings → <strong>Service accounts</strong> → Generate new private key → a JSON file downloads. In Vercel → <strong>khales-server</strong> → Settings → Environment Variables, add <code className="bg-white px-1 rounded">FIREBASE_SERVICE_ACCOUNT_JSON</code> with the whole JSON as the value (Production), then redeploy khales-server.</li>
                  <li>Come back here → “Enable on this device (admin)” → Allow → “Send test to admins”.</li>
                </ol>
                <p className="mt-2 font-bold">Never paste the service-account JSON / private key in chat — only in Vercel env.</p>
                <p className="mt-1">Alternative without Firebase: set <code className="bg-white px-1 rounded">VAPID_PUBLIC_KEY</code> + <code className="bg-white px-1 rounded">VAPID_PRIVATE_KEY</code> in khales-server env (generate: <code className="bg-white px-1 rounded">npx web-push generate-vapid-keys</code>).</p>
              </div>
            )}
          </>
        )}
      </div>

      <form onSubmit={saveFirebase} className={`${adminCard} p-5 mb-5`}>
        <h2 className="font-extrabold text-deep text-lg">Firebase web config (public)</h2>
        <p className="text-sm text-slate-500 mt-1">From Firebase Console → Project settings → Your apps → Web app. These values are public, safe to save here. The private server key goes only in Vercel env.</p>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          {([
            ["apiKey", "apiKey"], ["authDomain", "authDomain"], ["projectId", "projectId"],
            ["storageBucket", "storageBucket"], ["messagingSenderId", "messagingSenderId"],
            ["appId", "appId"], ["vapidKey", "Web Push certificate (vapidKey)"],
          ] as [string, string][]).map(([key, label]) => (
            <div key={key}><label className={adminLabel}>{label}</label>
              <input className={adminInput} dir="ltr" value={fb[key] || ""}
                onChange={(e) => setFb({ ...fb, [key]: e.target.value })} placeholder={label} /></div>
          ))}
        </div>
        <button className={`${adminBtn} mt-4`} disabled={busy}>Save Firebase config</button>
      </form>

      <form onSubmit={broadcast} className={`${adminCard} p-5 mb-5`}>
        <h2 className="font-extrabold text-deep text-lg flex items-center gap-2"><Megaphone className="w-5 h-5" aria-hidden />Broadcast offer / announcement</h2>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div><label className={adminLabel}>Title</label>
            <input className={adminInput} required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="খালেস প্রোডাক্ট — ঈদ অফার 🎁" /></div>
          <div><label className={adminLabel}>Send to</label>
            <select className={adminInput} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
              <option value="customers">Customers</option><option value="admins">Admins</option><option value="all">Everyone</option>
            </select></div>
          <div className="sm:col-span-2"><label className={adminLabel}>Message</label>
            <textarea className={adminInput} required rows={2} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="সব পণ্যে ১০% ছাড় — কুপন KHALES10" /></div>
          <div><label className={adminLabel}>Open page (link)</label>
            <input className={adminInput} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="/" /></div>
        </div>
        <button className={`${adminBtn} mt-4`} disabled={busy}><Send className="w-4 h-4" aria-hidden /> Send broadcast</button>
      </form>

      {status && (
        <div className={`${adminCard} p-5 mb-5`}>
          <h2 className="font-extrabold text-deep text-lg">Notification switches</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-3">
            {status.types.map((t) => (
              <label key={t} className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl px-3 py-2 text-sm font-semibold">
                {TYPE_LABELS[t] || t}
                <input type="checkbox" className="w-5 h-5 accent-emerald-700"
                  checked={status.toggles[t] !== false}
                  onChange={(e) => toggle(t, e.target.checked)} />
              </label>
            ))}
          </div>
        </div>
      )}

      {status && (
        <div className={`${adminCard} p-5 mb-5`}>
          <h2 className="font-extrabold text-deep text-lg">Edit notification text (templates)</h2>
          <p className="text-sm text-slate-500 mt-1">Per type title/message. Empty = default. Use {"{title}"} / {"{body}"} for the original text.</p>
          <div className="space-y-3 mt-4">
            {status.types.map((t) => (
              <div key={t} className="grid sm:grid-cols-[180px_1fr_1fr] gap-2 items-center">
                <span className="text-sm font-bold">{TYPE_LABELS[t] || t}</span>
                <input className={adminInput} placeholder="Title (default)" value={templates[t]?.title || ""}
                  onChange={(e) => setTemplates({ ...templates, [t]: { title: e.target.value, body: templates[t]?.body || "" } })} />
                <input className={adminInput} placeholder="Message (default)" value={templates[t]?.body || ""}
                  onChange={(e) => setTemplates({ ...templates, [t]: { title: templates[t]?.title || "", body: e.target.value } })} />
              </div>
            ))}
          </div>
          <button className={`${adminBtn} mt-4`} disabled={busy} onClick={saveTemplates}>Save templates</button>
        </div>
      )}
      {status && status.messages.length > 0 && (
        <div className={`${adminCard} p-5 mb-5`}>
          <h2 className="font-extrabold text-deep text-lg">Customer messages</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {status.messages.map((m) => (
              <li key={m._id} className="bg-slate-50 rounded-xl px-3 py-2">
                <strong>{m.name}</strong> {m.phone && <span dir="ltr">({m.phone})</span>} — {m.message}
                <span className="text-slate-400"> · {new Date(m.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {status && (
        <div className={`${adminCard} p-5`}>
          <h2 className="font-extrabold text-deep text-lg">Recent notifications</h2>
          {status.logs.length === 0 ? <p className="text-sm text-slate-500 mt-2">None yet.</p> : (
            <ul className="mt-3 space-y-2 text-sm">
              {status.logs.map((l) => (
                <li key={l._id} className="bg-slate-50 rounded-xl px-3 py-2">
                  <strong>{l.title}</strong> — {l.body}
                  <span className="text-slate-400"> · {TYPE_LABELS[l.type] || l.type} · sent {l.sent} · {new Date(l.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
