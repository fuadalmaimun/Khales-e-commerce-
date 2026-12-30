"use client";
import { useEffect, useState } from "react";
import {
  Globe,
  LayoutGrid,
  KeyRound,
  Save,
  Megaphone,
  Smartphone,
  Store,
  Truck,
  type LucideIcon,
} from "lucide-react";
import {
  Notice,
  PageHeader,
  adminBtn,
  adminInput,
  adminLabel,
} from "@/components/admin/ui";
import PasswordField from "@/components/PasswordField";
import { apiFetch } from "@/lib/api";
import { fallbackSettings } from "@/lib/data";
import type { Settings } from "@/lib/types";

// Same field keys and save payload as before — only grouped and
// relabelled in easy English.
interface SettingField {
  options?: { value: string; label: string }[];
  key: string;
  label: string;
  type?: string;
  placeholder?: string;
  help?: string;
}

const groups: { title: string; icon: LucideIcon; note?: string; fields: SettingField[] }[] = [
  {
    title: "Shop Info",
    icon: Store,
    fields: [
      { key: "shopName", label: "Shop name (Bangla)", placeholder: "খালেস প্রোডাক্ট" },
      { key: "shopNameEn", label: "Shop name (English)", placeholder: "Khales Product" },
      { key: "manufacturer", label: "Manufacturer", placeholder: "Al-Hadi Group" },
      {
        key: "tagline",
        label: "Tagline",
        placeholder: "১০০% খালেস ও হালাল পণ্যের বিশ্বস্ত ঠিকানা",
      },
    ],
  },
  {
    title: "Contact & Social Links",
    icon: Globe,
    note: "Changing the WhatsApp number also updates the floating WhatsApp button on the website.",
    fields: [
      { key: "phone", label: "Phone number", placeholder: "01324-197067" },
      {
        key: "whatsapp",
        label: "WhatsApp number (with country code)",
        placeholder: "8801324197067",
      },
      { key: "email", label: "Email", placeholder: "khalesproduct@gmail.com" },
      { key: "address", label: "Address", placeholder: "পূর্ব রশিদাবাদ, কিশোরগঞ্জ" },
      { key: "facebook", label: "Facebook Page link", placeholder: "https://www.facebook.com/..." },
      { key: "instagram", label: "Instagram link", placeholder: "https://www.instagram.com/..." },
      { key: "youtube", label: "YouTube link", placeholder: "https://www.youtube.com/..." },
    ],
  },
  {
    title: "Ads / Banners Control",
    icon: Megaphone,
    note: "Turn each ad place on or off. Banner images, order and links are managed from the Ads / Banners page.",
    fields: [
      { key: "topOfferEnabled", label: "Top offer bar", type: "checkbox" },
      { key: "topOfferText", label: "Top offer bar text", placeholder: "সারাদেশে ক্যাশ অন ডেলিভারি — অর্ডার করুন" },
      { key: "topOfferLink", label: "Top offer bar link", placeholder: "/category/combo" },
      { key: "heroEnabled", label: "Hero slider (home top banners)", type: "checkbox" },
      { key: "wideBannerEnabled", label: "Wide offer banner (home middle)", type: "checkbox" },
      { key: "appOfferEnabled", label: "App checkout coupon (inside app only)", type: "checkbox" },
    ],
  },
  {
    title: "App Checkout Coupon",
    icon: Smartphone,
    note: "Shows only in the installed app checkout, above the coupon field. Website checkout does not show it, but the code still works if typed.",
    fields: [
      { key: "appOfferTitle", label: "App coupon title (not shown on homepage)", placeholder: "অ্যাপ ব্যবহারকারীদের জন্য বিশেষ অফার" },
      { key: "appOfferText", label: "App coupon text (checkout)", placeholder: "অ্যাপ থেকে অর্ডারে কুপন কোড ব্যবহার করুন" },
      { key: "appOfferCoupon", label: "App coupon code", placeholder: "KHALES10" },
    ],
  },
  {
    title: "Homepage Sections & Language",
    icon: LayoutGrid,
    note: "Turn homepage sections on or off. Top Selling shows Best Selling products (tick Best Selling on the product). Default language is for new visitors.",
    fields: [
      { key: "defaultLanguage", label: "Default language (new visitors)", type: "select", options: [{ value: "bn", label: "Bangla" }, { value: "en", label: "English" }, { value: "ar", label: "Arabic" }] },
      { key: "featuredCategoriesEnabled", label: "Featured Categories section", type: "checkbox" },
      { key: "topSellingEnabled", label: "Top Selling section", type: "checkbox" },
      { key: "topSellingCount", label: "Top Selling products count", type: "number" },
      { key: "allProductsEnabled", label: "All Products section", type: "checkbox" },
      { key: "recentlyViewedEnabled", label: "Recently Viewed section", type: "checkbox" },
      { key: "trustEnabled", label: "Trust cards (COD / delivery)", type: "checkbox" },
      { key: "reviewsEnabled", label: "Reviews & About section", type: "checkbox" },
      { key: "whatsappEnabled", label: "Floating WhatsApp button", type: "checkbox" },
    ],
  },
  {
    title: "Delivery",
    icon: Truck,
    note: "Delivery charges shown at checkout.",
    fields: [
      { key: "deliveryDhaka", label: "Delivery charge — inside Dhaka (৳)", type: "number" },
      { key: "deliveryOutside", label: "Delivery charge — outside Dhaka (৳)", type: "number" },
      {
        key: "freeDeliveryAbove",
        label: "Free delivery on orders above (৳)",
        type: "number",
      },
      { key: "popupEnabled", label: "Promo popup", type: "checkbox" },
    ],
  },
];

const fields = groups.flatMap((g) => g.fields);

export default function SettingsClient() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [msgTone, setMsgTone] = useState<"success" | "error">("success");
  const [busy, setBusy] = useState(false);
  const [acc, setAcc] = useState({ currentPassword: "", newEmail: "", newPassword: "" });
  const [accMsg, setAccMsg] = useState("");
  const [accMsgTone, setAccMsgTone] = useState<"success" | "error">("success");
  const [accBusy, setAccBusy] = useState(false);

  useEffect(() => {
    const apply = (s: Settings) => {
      const f: Record<string, string> = {};
      fields.forEach(({ key, type }) => {
        f[key] = type === "checkbox" ? String(s[key] !== false) : s[key] == null ? "" : String(s[key]);
      });
      setForm(f);
    };
    apply(fallbackSettings);
    apiFetch<{ settings: Settings }>("/settings")
      .then((d) => {
        if (d.settings) apply({ ...fallbackSettings, ...d.settings });
      })
      .catch(() => {
        /* keep fallback values */
      });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      await apiFetch("/admin/settings", {
        method: "PUT",
        body: JSON.stringify({
          ...form,
          deliveryDhaka: Number(form.deliveryDhaka) || 0,
          deliveryOutside: Number(form.deliveryOutside) || 0,
          freeDeliveryAbove: Number(form.freeDeliveryAbove) || 0,
          popupEnabled: form.popupEnabled !== "false",
          heroEnabled: form.heroEnabled !== "false",
          wideBannerEnabled: form.wideBannerEnabled !== "false",
          appOfferEnabled: form.appOfferEnabled !== "false",
          topOfferEnabled: form.topOfferEnabled !== "false",
          topSellingCount: Number(form.topSellingCount) || 4,
          featuredCategoriesEnabled: form.featuredCategoriesEnabled !== "false",
          topSellingEnabled: form.topSellingEnabled !== "false",
          allProductsEnabled: form.allProductsEnabled !== "false",
          recentlyViewedEnabled: form.recentlyViewedEnabled !== "false",
          trustEnabled: form.trustEnabled !== "false",
          reviewsEnabled: form.reviewsEnabled !== "false",
          whatsappEnabled: form.whatsappEnabled !== "false",
        }),
      });
      setMsgTone("success");
      setMsg("Settings saved. The whole website now shows the new information.");
    } catch (err) {
      setMsgTone("error");
      setMsg(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAccount(e: React.FormEvent) {
    e.preventDefault();
    setAccMsg("");
    setAccBusy(true);
    try {
      await apiFetch("/admin/account", { method: "PUT", body: JSON.stringify(acc) });
      setAcc({ currentPassword: "", newEmail: "", newPassword: "" });
      setAccMsgTone("success");
      setAccMsg("Admin account updated. Log in again with the new email / password.");
    } catch (err) {
      setAccMsgTone("error");
      setAccMsg(err instanceof Error ? err.message : "Could not update the admin account.");
    } finally {
      setAccBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Shop information, delivery charges, app offer and your admin account."
      />
      {msg && <Notice tone={msgTone}>{msg}</Notice>}

      <form onSubmit={submit} className="space-y-5">
        {groups.map((group) => (
          <section
            key={group.title}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <span className="rounded-lg bg-slate-100 p-1.5 text-slate-600">
                <group.icon className="h-5 w-5" aria-hidden />
              </span>
              {group.title}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {group.fields.map((f) => (
                <div key={f.key}>
                  <label className={adminLabel} htmlFor={`s-${f.key}`}>
                    {f.label}
                  </label>
                  {f.type === "checkbox" ? (
                    <label className="flex cursor-pointer items-center gap-2.5 py-2.5 font-semibold text-slate-700">
                      <input
                        id={`s-${f.key}`}
                        type="checkbox"
                        className="h-5 w-5 accent-slate-900"
                        checked={form[f.key] !== "false"}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, [f.key]: String(e.target.checked) }))
                        }
                      />
                      {form[f.key] !== "false" ? "On — showing" : "Off — hidden"}
                    </label>
                  ) : f.type === "select" ? (
                    <select id={`s-${f.key}`} className={adminInput} value={form[f.key] ?? "bn"}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}>
                      {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input
                      id={`s-${f.key}`}
                      type={f.type || "text"}
                      className={adminInput}
                      placeholder={f.placeholder}
                      value={form[f.key] ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, [f.key]: e.target.value }))
                      }
                    />
                  )}
                  {f.help && <p className="mt-1 text-xs text-slate-400">{f.help}</p>}
                </div>
              ))}
            </div>
            {group.note && <p className="mt-3 text-sm text-slate-500">{group.note}</p>}
          </section>
        ))}
        <button disabled={busy} className={adminBtn}>
          <Save className="h-4 w-4" aria-hidden />
          {busy ? "Saving…" : "Save settings"}
        </button>
      </form>

      <form
        onSubmit={submitAccount}
        className="mt-6 rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
      >
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span className="rounded-lg bg-slate-900 p-1.5 text-amber-400">
            <KeyRound className="h-5 w-5" aria-hidden />
          </span>
          Admin Account — Change Email / Password
        </h2>
        <p className="mb-4 mt-2 text-sm text-slate-500">
          Enter your current password. Fill only the new email or new password you want to
          change.
        </p>
        {accMsg && <Notice tone={accMsgTone}>{accMsg}</Notice>}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={adminLabel} htmlFor="acc-current-password">
              Current password *
            </label>
            <PasswordField
              id="acc-current-password"
              required
              autoComplete="current-password"
              value={acc.currentPassword}
              onChange={(v) => setAcc({ ...acc, currentPassword: v })}
            />
          </div>
          <div>
            <label className={adminLabel} htmlFor="acc-new-email">
              New email
            </label>
            <input
              id="acc-new-email"
              type="email"
              autoComplete="email"
              className={adminInput}
              placeholder="khales12@gmail.com"
              value={acc.newEmail}
              onChange={(e) => setAcc({ ...acc, newEmail: e.target.value })}
            />
          </div>
          <div>
            <label className={adminLabel} htmlFor="acc-new-password">
              New password
            </label>
            <PasswordField
              id="acc-new-password"
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={acc.newPassword}
              onChange={(v) => setAcc({ ...acc, newPassword: v })}
            />
          </div>
        </div>
        <button disabled={accBusy} className={`${adminBtn} mt-5`}>
          <KeyRound className="h-4 w-4" aria-hidden />
          {accBusy ? "Updating…" : "Update admin account"}
        </button>
      </form>
    </div>
  );
}
