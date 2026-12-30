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
  slug: string;
  category: string; // category slug
  price: number;
  oldPrice?: number;
  stock: number;
  image?: string;
  size?: string;
  description?: string;
  ingredients?: string;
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
  slug: string;
  description?: string;
  image?: string;
  emoji?: string;
}

export interface Banner {
  _id?: string;
  title?: string;
  image: string;
  link?: string;
  isActive?: boolean;
  sortOrder?: number;
  showInPopup?: boolean;
  placement?: "hero" | "hero-right" | "popup" | "wide";
  text?: string;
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
  price: number;
  image?: string;
  emoji?: string;
  size?: string;
  qty: number;
}
