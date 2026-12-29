"use client";
// Shared Lucide icon mappings for the storefront (one consistent set,
// replacing emoji-style icons). Admin keeps its own UI untouched.
import {
  CheckCircle2, Clock, Droplets, Flame, Gift, Package, PackageCheck,
  ShoppingBag, Sparkles, Truck, Wheat, XCircle, type LucideIcon,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "mustard-oil": Droplets,
  "spice-powder": Flame,
  flour: Wheat,
  "special-oil": Sparkles,
  combo: Gift,
};

export function CategoryIcon({
  slug, className = "w-5 h-5",
}: { slug: string; className?: string }) {
  const Icon = CATEGORY_ICONS[slug] || ShoppingBag;
  return <Icon className={className} aria-hidden />;
}

const STATUS_ICONS: Record<string, LucideIcon> = {
  pending: Clock,
  confirmed: CheckCircle2,
  processing: Package,
  shipped: Truck,
  delivered: PackageCheck,
  cancelled: XCircle,
};

export function StatusIcon({
  status, className = "w-5 h-5",
}: { status?: string; className?: string }) {
  const Icon = STATUS_ICONS[status || "pending"] || Clock;
  return <Icon className={className} aria-hidden />;
}
