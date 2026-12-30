"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartItem, Product } from "@/lib/types";
import { mirrorCart } from "@/lib/idb";

interface CartState {
  items: CartItem[];
  count: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, qty?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("khales_cart");
      if (saved) setItems(JSON.parse(saved));
    } catch { /* ignore */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) { localStorage.setItem("khales_cart", JSON.stringify(items)); mirrorCart(items); }
  }, [items, ready]);

  function addToCart(product: Product, qty = 1, openDrawer = true) {
    setItems((prev) => {
      const found = prev.find((i) => i.productId === product._id);
      if (found) return prev.map((i) => (i.productId === product._id ? { ...i, qty: i.qty + qty } : i));
      return [...prev, {
        productId: product._id, slug: product.slug, name: product.name, nameEn: product.nameEn, nameAr: product.nameAr,
        price: product.price, image: product.image, emoji: product.emoji, size: product.size, qty,
      }];
    });
    if (openDrawer) setDrawerOpen(true);
  }

  const removeFromCart = (productId: string) => setItems((p) => p.filter((i) => i.productId !== productId));
  const updateQty = (productId: string, qty: number) =>
    setItems((p) => (qty < 1 ? p.filter((i) => i.productId !== productId) : p.map((i) => (i.productId === productId ? { ...i, qty } : i))));
  const clearCart = () => setItems([]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <CartContext.Provider value={{ items, count, subtotal, drawerOpen, setDrawerOpen, addToCart, removeFromCart, updateQty, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
