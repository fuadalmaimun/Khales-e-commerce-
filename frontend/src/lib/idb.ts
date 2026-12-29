"use client";
// IndexedDB offline store (idb): catalog cache, wishlist, recently
// viewed, cart mirror — so the shop works offline like an app.
import { openDB, type IDBPDatabase } from "idb";
import type { Category, Product } from "./types";

let dbPromise: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbPromise) {
    dbPromise = openDB("khales-db", 1, {
      upgrade(d) {
        d.createObjectStore("products", { keyPath: "_id" });
        d.createObjectStore("categories", { keyPath: "slug" });
        d.createObjectStore("wishlist", { keyPath: "_id" });
        d.createObjectStore("recent", { keyPath: "_id" });
        d.createObjectStore("kv");
      },
    });
  }
  return dbPromise;
}

export async function cacheCatalog(products: Product[], categories: Category[]) {
  try {
    const d = await db();
    const tx = d.transaction(["products", "categories", "kv"], "readwrite");
    await tx.objectStore("products").clear();
    for (const p of products) await tx.objectStore("products").put(p);
    for (const c of categories) await tx.objectStore("categories").put(c);
    await tx.objectStore("kv").put(Date.now(), "catalogAt");
    await tx.done;
  } catch { /* offline store is best-effort */ }
}

export async function cachedProducts(): Promise<Product[]> {
  try { return (await (await db()).getAll("products")) as Product[]; } catch { return []; }
}
export async function cachedCategories(): Promise<Category[]> {
  try { return (await (await db()).getAll("categories")) as Category[]; } catch { return []; }
}

export async function offlineSearch(q: string): Promise<Product[]> {
  const s = q.trim().toLowerCase();
  const all = await cachedProducts();
  if (!s) return all;
  return all.filter((p) =>
    p.name.toLowerCase().includes(s) ||
    (p.nameEn || "").toLowerCase().includes(s) ||
    p.category.toLowerCase().includes(s));
}

export async function toggleWishlist(p: Product): Promise<boolean> {
  const d = await db();
  const found = await d.get("wishlist", p._id);
  if (found) { await d.delete("wishlist", p._id); return false; }
  await d.put("wishlist", p);
  return true;
}
export async function inWishlist(id: string): Promise<boolean> {
  try { return Boolean(await (await db()).get("wishlist", id)); } catch { return false; }
}
export async function wishlistItems(): Promise<Product[]> {
  try { return (await (await db()).getAll("wishlist")) as Product[]; } catch { return []; }
}

export async function markViewed(p: Product) {
  try {
    const d = await db();
    await d.put("recent", { ...p, _viewedAt: Date.now() });
    const all = (await d.getAll("recent")) as (Product & { _viewedAt: number })[];
    all.sort((a, b) => b._viewedAt - a._viewedAt);
    for (const old of all.slice(12)) await d.delete("recent", old._id);
  } catch { /* ignore */ }
}
export async function recentlyViewed(): Promise<Product[]> {
  try {
    const all = (await (await db()).getAll("recent")) as (Product & { _viewedAt: number })[];
    return all.sort((a, b) => b._viewedAt - a._viewedAt).slice(0, 10);
  } catch { return []; }
}

export async function mirrorCart(items: unknown) {
  try { await (await db()).put("kv", items, "cart"); } catch { /* ignore */ }
}
