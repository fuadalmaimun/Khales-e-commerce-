import { API_URL, fallbackBanners, fallbackCategories, fallbackProducts, fallbackSettings } from "./data";
import type { Banner, Category, Product, Settings } from "./types";

// ---------- Server-side fetch with fallback (build/SSR safe) ----------
async function serverGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function getProducts(params: { category?: string; search?: string; sort?: string; limit?: number } = {}): Promise<Product[]> {
  const q = new URLSearchParams();
  if (params.category) q.set("category", params.category);
  if (params.search) q.set("search", params.search);
  if (params.sort) q.set("sort", params.sort);
  if (params.limit) q.set("limit", String(params.limit));
  const data = await serverGet<{ products: Product[] }>(`/products?${q.toString()}`);
  if (data?.products?.length) return data.products;
  // Fallback: filter/sort the seed data the same way
  let list = [...fallbackProducts];
  if (params.category) list = list.filter((p) => p.category === params.category);
  if (params.search) {
    const s = params.search.toLowerCase();
    list = list.filter((p) => p.name.toLowerCase().includes(s) || (p.nameEn || "").toLowerCase().includes(s));
  }
  if (params.sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (params.sort === "price-desc") list.sort((a, b) => b.price - a.price);
  if (params.sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
  if (params.limit) list = list.slice(0, params.limit);
  return list;
}

export async function getProduct(slug: string): Promise<{ product: Product; related: Product[] } | null> {
  const data = await serverGet<{ product: Product; related: Product[] }>(`/products/${slug}`);
  if (data?.product) return data;
  const product = fallbackProducts.find((p) => p.slug === slug);
  if (!product) return null;
  const related = fallbackProducts.filter((p) => p.category === product.category && p.slug !== slug).slice(0, 4);
  return { product, related };
}

export async function getCategories(): Promise<Category[]> {
  const data = await serverGet<{ categories: Category[] }>("/categories");
  return data?.categories?.length ? data.categories : fallbackCategories;
}

export async function getBanners(): Promise<Banner[]> {
  const data = await serverGet<{ banners: Banner[] }>("/banners");
  return data?.banners?.length ? data.banners : fallbackBanners;
}

export async function getSettings(): Promise<Settings> {
  const data = await serverGet<{ settings: Settings }>("/settings");
  return data?.settings ? { ...fallbackSettings, ...data.settings } : fallbackSettings;
}

// ---------- Client-side fetch (browser, with auth token) ----------
export async function apiFetch<T = Record<string, unknown>>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("khales_token") : null;
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { message?: string }).message || "কিছু একটা ভুল হয়েছে, আবার চেষ্টা করুন");
  return data as T;
}
