import type React from "react";

export interface Review {
  _id?: string;
  name?: string;
  user?: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface Product {
  _id: string;
  name: string;
  nameEn?: string;
  nameAr?: string;
  slug: string;
  category: string; // category slug
  price: number;
  oldPrice?: number;
  stock: number;
  image?: string;
  size?: string;
  description?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  ingredients?: string;
  ingredientsEn?: string;
  ingredientsAr?: string;
  isFeatured?: boolean;
  bestSelling?: boolean; // red "Best Selling" badge on the card
  rating?: number;
  numReviews?: number;
  reviews?: Review[];
  emoji?: string; // fallback tile icon when no image
}

export interface Category {
  _id?: string;
  name: string;
  nameEn?: string;
  nameAr?: string;
  slug: string;
  description?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  image?: string;
  emoji?: string;
}

export interface Banner {
  _id?: string;
  title?: string;
  image: string;
  imageTablet?: string; // optional tablet banner, fallback image
  imageMobile?: string; // optional mobile banner, fallback image
  link?: string;
  isActive?: boolean;
  sortOrder?: number;
  showInPopup?: boolean;
  placement?: "hero" | "hero-right" | "popup" | "wide";
  placements?: ("hero" | "hero-right" | "popup" | "wide")[];
  text?: string;
  size?: "" | "small" | "medium" | "large"; // "" = Auto
  aspect?: "" | "21:9" | "2:1" | "16:9" | "16:10" | "3:2" | "4:3" | "1:1";
  widthPercent?: number; // 0/empty = auto by size
}

export interface Settings {
  shopName?: string;
  shopNameEn?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  manufacturer?: string;
  tagline?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  freeDeliveryAbove?: number;
  deliveryDhaka?: number;
  deliveryOutside?: number;
  popupEnabled?: boolean;
  appOfferTitle?: string;
  appOfferText?: string;
  appOfferCoupon?: string;
  heroEnabled?: boolean;
  wideBannerEnabled?: boolean;
  appOfferEnabled?: boolean;
  topOfferEnabled?: boolean;
  topOfferText?: string;
  topOfferLink?: string;
  defaultLanguage?: string;
  featuredCategoriesEnabled?: boolean;
  topSellingEnabled?: boolean;
  topSellingCount?: number;
  allProductsEnabled?: boolean;
  recentlyViewedEnabled?: boolean;
  trustEnabled?: boolean;
  reviewsEnabled?: boolean;
  whatsappEnabled?: boolean;
  [key: string]: unknown;
}

export interface User {
  id?: string; // Better Auth user id
  _id?: string; // legacy/backend id (kept in sync with `id`)
  name: string;
  email: string;
  phone?: string;
  role?: string; // "admin" | "customer"
  isBlocked?: boolean;
  createdAt?: string;
  address?: { district?: string; thana?: string; address?: string };
}

export interface OrderItem {
  productId?: string;
  product?: string;
  name?: string;
  price?: number;
  qty: number;
}

export interface Order {
  _id: string;
  orderId?: string;
  items: OrderItem[];
  customer?: { name?: string; phone?: string; district?: string; thana?: string; address?: string; note?: string };
  paymentMethod?: string;
  couponCode?: string;
  subtotal?: number;
  deliveryCharge?: number;
  discount?: number;
  total?: number;
  status?: string;
  createdAt?: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  nameEn?: string;
  nameAr?: string;
  price: number;
  image?: string;
  emoji?: string;
  size?: string;
  qty: number;
}

export type BannerPlacement = "hero" | "hero-right" | "popup" | "wide";
/** All places a banner shows (new placements[] + legacy placement/showInPopup). */
export function bannerPlacements(b: Banner): BannerPlacement[] {
  const list = new Set<BannerPlacement>([...(b.placements || []), ...(b.placement ? [b.placement] : [])]);
  if (b.showInPopup) list.add("popup");
  return [...list];
}
export const bannerIn = (b: Banner, p: BannerPlacement) => bannerPlacements(b).includes(p);

export type BannerSize = "small" | "medium" | "large";
/** Effective size: admin choice, else Auto — hero Large, wide/popup Medium. */
export function bannerSize(b: Banner, placement: BannerPlacement): BannerSize {
  if (b.size === "small" || b.size === "medium" || b.size === "large") return b.size;
  return placement === "hero" || placement === "hero-right" ? "large" : "medium";
}
/**
 * Box style for a banner in a placement (admin size applied per place).
 * Hero Large is taller than before (16/10 vs old 2/1 = bigger banner);
 * Wide Medium is narrower (980px vs full 1180px = smaller banner).
 * object-contain inside, so text/logo never crops at any size.
 */
export function bannerBoxStyle(b: Banner, placement: BannerPlacement): React.CSSProperties {
  const size = bannerSize(b, placement);
  const autoAspect: Record<BannerSize, string> =
    placement === "wide"
      ? { small: "2 / 1", medium: "2 / 1", large: "2 / 1" }
      : { small: "21 / 9", medium: "2 / 1", large: "16 / 10" };
  const aspectRatio = b.aspect ? b.aspect.replace(":", " / ") : autoAspect[size];
  const style: React.CSSProperties = { aspectRatio };
  const wp = Number(b.widthPercent) || 0;
  if (placement === "wide") {
    // Width inside the 1220px section (1180px usable): S 760 / M 980 / L full.
    style.maxWidth = wp ? `${wp}%` : size === "small" ? 760 : size === "medium" ? 980 : "100%";
    style.marginInline = "auto";
    style.width = "100%";
  } else if (wp) {
    style.width = `${wp}%`;
    style.marginInline = "auto";
  }
  return style;
}
