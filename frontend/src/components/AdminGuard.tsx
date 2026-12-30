"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Ban,
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ClipboardList,
  Ellipsis,
  FileText,
  FolderTree,
  Globe,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  TicketPercent,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AdminLanguageSwitcher from "@/components/admin/AdminLanguageSwitcher";
import { apiFetch } from "@/lib/api";
import { taka } from "@/lib/data";

// Admin shell matching the reference design: dark-green (#063d24) sidebar
// with the Khales logo, white top bar (global search, pending-order bell,
// admin avatar menu), and on mobile a logo top bar + bottom navigation
// (Dashboard / Products / Orders / More). Guard logic is unchanged:
// guests go to login, customers are sent back home, only admins pass.

interface NavLink {
  href: string;
  icon: LucideIcon;
  label: string;
  /** Path prefix that marks this item active; null = never active. */
  match?: string | null;
}

const links: NavLink[] = [
  { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/admin/products", icon: Package, label: "Product Management" },
  { href: "/admin/categories", icon: FolderTree, label: "Category Management" },
  { href: "/admin/orders", icon: ShoppingCart, label: "Order Management" },
  { href: "/admin/customers", icon: Users, label: "Customer Management" },
  // Stock is edited on the Products page, so this jumps there too.
  { href: "/admin/products", icon: Boxes, label: "Inventory / Stock", match: null },
  { href: "/admin/coupons", icon: TicketPercent, label: "Coupons & Offers" },
  { href: "/admin/banners", icon: Images, label: "Banner Management" },
  { href: "/admin/reviews", icon: Star, label: "Reviews Management" },
  { href: "/admin/content", icon: FileText, label: "Website Content" },
  { href: "/admin/analytics", icon: BarChart3, label: "Analytics & Reports" },
  { href: "/admin/whatsapp", icon: MessageCircle, label: "WhatsApp & Contact" },
  { href: "/admin/notifications", icon: Bell, label: "Push Notifications" },
  { href: "/admin/settings", icon: Settings, label: "Website Settings" },
  { href: "/admin/users", icon: ShieldCheck, label: "Admin & Permissions" },
];

function initials(name?: string): string {
  const parts = (name || "Admin").trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "A";
}

// ---------- Global search (products / orders / customers) ----------

interface SearchData {
  products: { _id: string; name: string; nameEn?: string; stock?: number; price?: number }[];
  orders: {
    _id: string;
    orderId?: string;
    total?: number;
    status?: string;
    customer?: { name?: string; phone?: string };
  }[];
  users: { id?: string; _id?: string; name: string; email: string; phone?: string; role?: string }[];
}

interface SearchHit {
  key: string;
  group: string;
  title: string;
  sub: string;
  href: string;
  icon: LucideIcon;
}

function useGlobalSearch() {
  const cache = useRef<SearchData | null>(null);
  const loadingRef = useRef<Promise<SearchData> | null>(null);
  const [data, setData] = useState<SearchData | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    if (cache.current) return;
    if (!loadingRef.current) {
      setLoading(true);
      loadingRef.current = (async () => {
        const [products, orders, users] = await Promise.allSettled([
          apiFetch<{ products: SearchData["products"] }>("/admin/products"),
          apiFetch<{ orders: SearchData["orders"] }>("/admin/orders"),
          apiFetch<{ users: SearchData["users"] }>("/admin/users").catch(() =>
            apiFetch<{ customers: SearchData["users"] }>("/admin/customers").then(
              (d) => ({ users: d.customers || [] })
            )
          ),
        ]);
        const result: SearchData = {
          products: products.status === "fulfilled" ? products.value.products || [] : [],
          orders: orders.status === "fulfilled" ? orders.value.orders || [] : [],
          users: users.status === "fulfilled" ? users.value.users || [] : [],
        };
        cache.current = result;
        return result;
      })();
    }
    loadingRef.current
      .then((d) => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const search = useCallback(
    (raw: string): SearchHit[] => {
      const q = raw.trim().toLowerCase();
      if (!q || !data) return [];
      const hits: SearchHit[] = [];
      for (const p of data.products) {
        if (`${p.name} ${p.nameEn || ""}`.toLowerCase().includes(q)) {
          hits.push({
            key: `p-${p._id}`,
            group: "Products",
            title: p.nameEn || p.name,
            sub: `${p.nameEn ? `${p.name} · ` : ""}${p.price != null ? taka(p.price) : ""}${
              p.stock != null ? ` · Stock ${p.stock}` : ""
            }`,
            href: `/admin/products?q=${encodeURIComponent(p.nameEn || p.name)}`,
            icon: Package,
          });
        }
        if (hits.filter((h) => h.group === "Products").length >= 5) break;
      }
      let orderCount = 0;
      for (const o of data.orders) {
        const hay = `${o.orderId || o._id} ${o.customer?.name || ""} ${o.customer?.phone || ""} ${o.status || ""}`.toLowerCase();
        if (hay.includes(q)) {
          hits.push({
            key: `o-${o._id}`,
            group: "Orders",
            title: `Order #${o.orderId || o._id}`,
            sub: `${o.customer?.name || "Customer"} · ${o.total != null ? taka(o.total) : ""} · ${o.status || ""}`,
            href: `/admin/orders?q=${encodeURIComponent(o.orderId || o._id)}`,
            icon: ClipboardList,
          });
          if (++orderCount >= 5) break;
        }
      }
      let userCount = 0;
      for (const u of data.users) {
        const hay = `${u.name} ${u.email} ${u.phone || ""}`.toLowerCase();
        if (hay.includes(q)) {
          hits.push({
            key: `u-${u.id || u._id || u.email}`,
            group: "Customers",
            title: u.name,
            sub: `${u.email}${u.phone ? ` · ${u.phone}` : ""}${u.role === "admin" ? " · Admin" : ""}`,
            href: `/admin/customers?q=${encodeURIComponent(u.name)}`,
            icon: Users,
          });
          if (++userCount >= 5) break;
        }
      }
      return hits;
    },
    [data]
  );

  return { load, search, loading, ready: data !== null };
}

function SearchBox({
  searchState,
  inputRef,
  className = "",
}: {
  searchState: ReturnType<typeof useGlobalSearch>;
  inputRef: (el: HTMLInputElement | null) => void;
  className?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const id = useId();
  const hits = useMemo(() => searchState.search(q), [searchState, q]);
  const groups = useMemo(() => {
    const map = new Map<string, SearchHit[]>();
    hits.forEach((h) => map.set(h.group, [...(map.get(h.group) || []), h]));
    return [...map.entries()];
  }, [hits]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <div
      className={`relative ${className}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (hits[0]) go(hits[0].href);
          else if (q.trim()) go(`/admin/products?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            searchState.load();
            if (q.trim()) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder="Search anything... (Ctrl + K)"
          aria-label="Search products, orders and customers"
          className="w-full rounded-full border border-[#dbe9de] bg-[#f7faf7] py-2.5 pl-11 pr-4 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0a7a3d] focus:bg-white focus:ring-2 focus:ring-[#e7f4ec]"
        />
      </form>
      {open && q.trim() && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-2xl border border-[#e2efe5] bg-white shadow-xl">
          {searchState.loading && !searchState.ready ? (
            <p className="px-4 py-4 text-sm font-semibold text-slate-500">Searching…</p>
          ) : hits.length === 0 ? (
            <p className="px-4 py-4 text-sm font-semibold text-slate-500">
              Nothing matches “{q.trim()}”. Press Enter to search products.
            </p>
          ) : (
            groups.map(([group, items]) => (
              <div key={group} className="py-1.5">
                <p className="px-4 pb-1 pt-2 text-xs font-extrabold uppercase tracking-wide text-slate-400">
                  {group}
                </p>
                {items.map((h) => (
                  <button
                    key={h.key}
                    type="button"
                    onClick={() => go(h.href)}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#e7f4ec]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e7f4ec] text-[#0a7a3d]">
                      <h.icon className="h-[18px] w-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold text-slate-900">{h.title}</span>
                      <span className="block truncate text-sm text-slate-500">{h.sub}</span>
                    </span>
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Shell ----------

export default function AdminGuard({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [pendingOrders, setPendingOrders] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchState = useGlobalSearch();
  const searchInputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!loading && !user) router.push("/login?next=/admin");
  }, [loading, user, router]);

  useEffect(() => {
    if (!loading && user && user.role !== "admin") {
      const t = setTimeout(() => router.push("/"), 2500);
      return () => clearTimeout(t);
    }
  }, [loading, user, router]);

  // Pending-order badge (silent if the API is unreachable).
  useEffect(() => {
    if (!user || user.role !== "admin") return;
    let alive = true;
    apiFetch<{ pendingOrders?: number }>("/admin/stats")
      .then((d) => {
        if (alive && typeof d.pendingOrders === "number") setPendingOrders(d.pendingOrders);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, pathname]);

  // Close popovers on navigation; lock scroll while the mobile sheet is open.
  useEffect(() => {
    setSheetOpen(false);
    setMenuOpen(false);
  }, [pathname]);
  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheetOpen]);

  // Ctrl/Cmd + K focuses the visible search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const visible = searchInputs.current.find((el) => el && el.offsetParent !== null);
        visible?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#f4f8f5] px-4">
        <p className="font-semibold text-[#3d6b4f]">Loading admin panel…</p>
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="bg-[#f4f8f5] px-4 py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#e2efe5] bg-white p-8 text-center shadow-sm">
          <Ban className="mx-auto h-14 w-14 text-rose-500" aria-hidden />
          <h1 className="mt-3 text-2xl font-extrabold text-rose-600">No access</h1>
          <p className="mt-2 text-slate-600">
            This page is for the admin only. Taking you back to the home page…
          </p>
          <Link
            href="/"
            className="mt-5 inline-block rounded-xl bg-[#0a7a3d] px-6 py-3 font-bold text-white hover:bg-[#063d24]"
          >
            Go to home page
          </Link>
        </div>
      </div>
    );
  }

  const isActive = (l: NavLink) => {
    const match = l.match === undefined ? l.href : l.match;
    if (!match) return false;
    return match === "/admin" ? pathname === "/admin" : pathname.startsWith(match);
  };

  const pendingBadge = pendingOrders ? (
    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-extrabold text-white">
      {pendingOrders}
    </span>
  ) : null;

  const doLogout = () => {
    setMenuOpen(false);
    setSheetOpen(false);
    router.push("/");
    logout();
  };

  const avatarMenu = (
    <div
      className="relative"
      onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setMenuOpen(true); }}
      onMouseLeave={() => { if (window.matchMedia("(hover: hover)").matches) setMenuOpen(false); }}
    >
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition hover:bg-[#e7f4ec]"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0a7a3d] font-extrabold text-white ring-2 ring-[#cdeed6]">
          {initials(user.name)}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-[160px] truncate font-extrabold text-slate-900">
            {user.name || "Admin"}
          </span>
          <span className="block text-xs font-semibold text-slate-500">Admin</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" aria-hidden />
      </button>
      {menuOpen && (
        <>
          <div
            role="menu"
            className="absolute right-0 top-full z-50 w-56 overflow-hidden rounded-2xl border border-[#e2efe5] bg-white py-1.5 shadow-xl"
          >
            <div className="border-b border-[#eef5f0] px-4 py-2.5">
              <p className="truncate font-extrabold text-slate-900">{user.name}</p>
              <p className="truncate text-sm text-slate-500">{user.email}</p>
            </div>
            <Link
              href="/"
              role="menuitem"
              className="flex items-center gap-2.5 px-4 py-2.5 font-semibold text-slate-700 hover:bg-[#e7f4ec]"
            >
              <Globe className="h-4 w-4 text-[#0a7a3d]" aria-hidden /> View website
            </Link>
            <Link
              href="/admin/settings"
              role="menuitem"
              className="flex items-center gap-2.5 px-4 py-2.5 font-semibold text-slate-700 hover:bg-[#e7f4ec]"
            >
              <Settings className="h-4 w-4 text-[#0a7a3d]" aria-hidden /> Settings
            </Link>
            <button
              type="button"
              role="menuitem"
              onClick={doLogout}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left font-semibold text-rose-600 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" aria-hidden /> Log out
            </button>
          </div>
        </>
      )}
    </div>
  );

  const bell = (
    <Link
      href="/admin/orders"
      aria-label={
        pendingOrders ? `Orders, ${pendingOrders} pending` : "Orders"
      }
      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-[#e7f4ec] hover:text-[#063d24]"
    >
      <Bell className="h-6 w-6" aria-hidden />
      {pendingOrders ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
          {pendingOrders}
        </span>
      ) : null}
    </Link>
  );

  const bottomNav: (NavLink & { onClick?: () => void })[] = [
    { href: "/admin", icon: LayoutDashboard, label: "Dashboard" },
    { href: "/admin/products", icon: Package, label: "Products" },
    { href: "/admin/orders", icon: ShoppingCart, label: "Orders" },
    { href: "#more", icon: Ellipsis, label: "More", match: null, onClick: () => setSheetOpen(true) },
  ];

  return (
    <div className="min-h-dvh bg-[#f4f8f5] text-slate-900">
      <div className="flex items-stretch">
        {/* Desktop sidebar */}
        <aside
          className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-gradient-to-b from-[#07452a] via-[#063d24] to-[#042e1b] text-emerald-50 transition-[width] duration-200 lg:flex ${
            collapsed ? "w-[76px]" : "w-[252px]"
          }`}
        >
          <div className="px-4 pb-2 pt-5 text-center">
            <Link href="/admin" aria-label="Khales Admin Panel" className="inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-transparent.png"
                alt="Khales"
                className={`mx-auto w-auto object-contain brightness-0 invert ${
                  collapsed ? "h-9" : "h-16"
                }`}
              />
            </Link>
            {!collapsed && (
              <p className="mt-1 text-sm font-semibold text-emerald-100/80">Admin Panel</p>
            )}
          </div>
          <nav
            aria-label="Admin menu"
            className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3 [scrollbar-width:thin]"
          >
            {links.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                title={collapsed ? l.label : undefined}
                aria-current={isActive(l) ? "page" : undefined}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition ${
                  collapsed ? "justify-center px-0" : ""
                } ${
                  isActive(l)
                    ? "bg-[#cdeed6] text-[#063d24] shadow-sm"
                    : "text-emerald-50/90 hover:bg-white/10 hover:text-white"
                }`}
              >
                <l.icon className="h-5 w-5 shrink-0" aria-hidden />
                {!collapsed && <span className="truncate">{l.label}</span>}
                {!collapsed && l.href === "/admin/orders" ? pendingBadge : null}
                {collapsed && l.href === "/admin/orders" && pendingOrders ? (
                  <span className="absolute ml-7 mt-[-18px] flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white">
                    {pendingOrders}
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>
          {!collapsed && (
            <div className="m-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-transparent.png"
                alt=""
                className="mx-auto h-10 w-auto object-contain brightness-0 invert"
              />
              <p className="mt-1 text-xs font-semibold text-emerald-100/70">
                Khales Product · Admin Panel
              </p>
            </div>
          )}
        </aside>

        <div className="min-w-0 flex-1">
          {/* Top bar */}
          <header className="sticky top-0 z-30 border-b border-[#e2efe5] bg-white/95 backdrop-blur">
            <div className="mx-auto flex w-full max-w-[1280px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
              <button
                type="button"
                aria-label={collapsed ? "Expand menu" : "Collapse menu"}
                onClick={() => setCollapsed((v) => !v)}
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-[#e7f4ec] hover:text-[#063d24] lg:flex"
              >
                <Menu className="h-6 w-6" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setSheetOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#063d24] transition hover:bg-[#e7f4ec] lg:hidden"
              >
                <Menu className="h-6 w-6" aria-hidden />
              </button>
              {/* Mobile logo (center) */}
              <Link href="/admin" className="mx-auto shrink-0 lg:hidden" aria-label="Khales Admin">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/logo-transparent.png"
                  alt="Khales"
                  className="h-11 w-auto object-contain"
                />
              </Link>
              <SearchBox
                searchState={searchState}
                inputRef={(el) => {
                  searchInputs.current[0] = el;
                }}
                className="hidden max-w-xl flex-1 lg:block"
              />
              <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
                <AdminLanguageSwitcher />
                {bell}
                {avatarMenu}
              </div>
            </div>
            {/* Mobile search row */}
            <div className="px-3 pb-3 lg:hidden">
              <SearchBox
                searchState={searchState}
                inputRef={(el) => {
                  searchInputs.current[1] = el;
                }}
              />
            </div>
          </header>

          <section className="mx-auto w-full max-w-[1280px] px-3 pb-10 pt-4 sm:px-6 sm:pt-6 md:pb-24 lg:pb-10">
            {children}
          </section>
        </div>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Admin quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e2efe5] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_12px_rgba(6,61,36,0.08)] lg:hidden"
      >
        <div className="grid grid-cols-4">
          {bottomNav.map((l) => {
            const active = isActive(l);
            const inner = (
              <>
                <span className="relative">
                  <l.icon className="h-6 w-6" aria-hidden />
                  {l.href === "/admin/orders" && pendingOrders ? (
                    <span className="absolute -right-3 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-extrabold text-white ring-2 ring-white">
                      {pendingOrders}
                    </span>
                  ) : null}
                </span>
                <span className="text-xs font-extrabold">{l.label}</span>
              </>
            );
            const cls = `flex flex-col items-center gap-0.5 py-2.5 ${
              active ? "text-[#0a7a3d]" : "text-slate-500"
            }`;
            return l.onClick ? (
              <button key={l.label} type="button" onClick={l.onClick} className={cls}>
                {inner}
              </button>
            ) : (
              <Link
                key={l.label}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cls}
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile "More" sheet with every admin link */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-[#042e1b]/60"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-[#eef5f0] bg-white px-5 py-3.5">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/logo-transparent.png" alt="Khales" className="h-10 w-auto object-contain" />
                <div className="leading-tight">
                  <p className="font-extrabold text-[#063d24]">Admin Panel</p>
                  <p className="max-w-[180px] truncate text-xs font-semibold text-slate-500">
                    {user.name} · Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setSheetOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e7f4ec] text-[#063d24]"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <nav aria-label="All admin pages" className="grid grid-cols-2 gap-2 p-4">
              {links.map((l) => (
                <Link
                  key={l.label}
                  href={l.href}
                  aria-current={isActive(l) ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 font-bold ${
                    isActive(l)
                      ? "border-[#0a7a3d] bg-[#e7f4ec] text-[#063d24]"
                      : "border-[#e2efe5] bg-white text-slate-700"
                  }`}
                >
                  <l.icon className="h-5 w-5 shrink-0 text-[#0a7a3d]" aria-hidden />
                  <span className="min-w-0 flex-1 leading-snug">{l.label}</span>
                  {l.href === "/admin/orders" ? pendingBadge : null}
                </Link>
              ))}
            </nav>
            <div className="flex gap-2 px-4 pb-5">
              <Link
                href="/"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#cfe3d4] px-4 py-3 font-bold text-[#063d24]"
              >
                <Globe className="h-4 w-4" aria-hidden /> View website
              </Link>
              <button
                type="button"
                onClick={doLogout}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 font-bold text-white"
              >
                <LogOut className="h-4 w-4" aria-hidden /> Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
