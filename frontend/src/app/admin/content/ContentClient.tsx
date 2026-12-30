"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  FolderTree,
  Globe,
  Images,
  LayoutGrid,
  MessageCircle,
  Package,
  Settings,
  Star,
  TicketPercent,
  type LucideIcon,
} from "lucide-react";
import { Notice, PageHeader, adminCard } from "@/components/admin/ui";
import { num, type AdminStats } from "@/components/admin/stats";
import { apiFetch } from "@/lib/api";

// Website Content: one place that links to every part of the site the
// admin can change. Counts are real, from /admin/stats.

export default function ContentClient() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<AdminStats & { stats?: AdminStats }>("/admin/stats")
      .then((d) => setStats(d.stats || d))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load shop counts.")
      );
  }, []);

  const sections: {
    icon: LucideIcon;
    title: string;
    desc: string;
    href: string;
    count?: string;
  }[] = [
    {
      icon: Images,
      title: "Banners & Ads",
      desc: "Hero slider, popup and wide offer banners on the home page.",
      href: "/admin/banners",
      count: stats ? `${num(stats.totalBanners)} banners` : undefined,
    },
    {
      icon: LayoutGrid,
      title: "Homepage Sections",
      desc: "Turn home sections on/off: top offer bar, hero, app offer, reviews and more (in Website Settings).",
      href: "/admin/settings",
    },
    {
      icon: Package,
      title: "Products",
      desc: "Product names, prices, photos, descriptions and stock shown on the site.",
      href: "/admin/products",
      count: stats ? `${num(stats.totalProducts)} products` : undefined,
    },
    {
      icon: FolderTree,
      title: "Categories",
      desc: "Product groups shown in the menu and on the home page.",
      href: "/admin/categories",
      count: stats ? `${num(stats.totalCategories)} categories` : undefined,
    },
    {
      icon: TicketPercent,
      title: "Coupons & Offers",
      desc: "Discount codes customers can use at checkout.",
      href: "/admin/coupons",
      count: stats
        ? `${num(stats.activeCoupons)} active of ${num(stats.totalCoupons)}`
        : undefined,
    },
    {
      icon: Star,
      title: "Customer Reviews",
      desc: "Reviews customers wrote on product pages.",
      href: "/admin/reviews",
    },
    {
      icon: MessageCircle,
      title: "WhatsApp & Contact",
      desc: "Phone, WhatsApp number, email and address shown on the site.",
      href: "/admin/whatsapp",
    },
    {
      icon: Settings,
      title: "Shop Info & Delivery",
      desc: "Shop name, tagline, social links, delivery charges and app offer.",
      href: "/admin/settings",
    },
    {
      icon: Globe,
      title: "View Website",
      desc: "Open the live shop the way customers see it.",
      href: "/",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Website Content"
        subtitle="Everything on the website you can change, in one place."
      />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sections.map((s) => (
          <Link
            key={s.title}
            href={s.href}
            className={`${adminCard} group block p-5 transition hover:border-[#0a7a3d]/50`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e7f4ec] text-[#0a7a3d]">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              {s.count && (
                <span className="rounded-full bg-[#e7f4ec] px-2.5 py-1 text-xs font-extrabold text-[#063d24]">
                  {s.count}
                </span>
              )}
            </div>
            <p className="mt-3 flex items-center gap-1 font-extrabold text-[#063d24]">
              {s.title}
              <ArrowRight
                className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#0a7a3d]"
                aria-hidden
              />
            </p>
            <p className="mt-1 text-sm text-slate-500">{s.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
