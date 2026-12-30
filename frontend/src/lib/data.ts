import type { Banner, Category, Product, Settings } from "./types";

// Built-in fallback seed data. Used when the backend API is unreachable
// (e.g. during build/SSR), so the site always renders complete.

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://mskhales.com";
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export const SHOP = {
  name: "খালেস প্রোডাক্ট",
  nameEn: "Khales Product",
  phone: "01324-197067",
  whatsapp: "8801324197067",
  email: "khalesproduct@gmail.com",
  address: "পূর্ব রশিদাবাদ, কিশোরগঞ্জ",
  manufacturer: "Al-Hadi Group",
  deliveryDhaka: 70,
  deliveryOutside: 130,
  tagline: "১০০% খালেস ও হালাল পণ্যের বিশ্বস্ত ঠিকানা",
  wholesale: "সকল পণ্য পাইকারি ও খুচরা বিক্রয় করা হয়",
};

export const fallbackSettings: Settings = {
  shopName: SHOP.name,
  shopNameEn: SHOP.nameEn,
  phone: SHOP.phone,
  whatsapp: SHOP.whatsapp,
  email: SHOP.email,
  address: SHOP.address,
  manufacturer: SHOP.manufacturer,
  deliveryDhaka: SHOP.deliveryDhaka,
  deliveryOutside: SHOP.deliveryOutside,
  tagline: SHOP.tagline,
  facebook: "https://www.facebook.com/profile.php?id=61576682864547",
  instagram: "",
  youtube: "",
  freeDeliveryAbove: 2000,
  popupEnabled: true,
  heroEnabled: true,
  wideBannerEnabled: true,
  appOfferEnabled: true,
  topOfferEnabled: true,
  topOfferText: "",
  topOfferLink: "",
  defaultLanguage: "en",
  featuredCategoriesEnabled: true,
  topSellingEnabled: true,
  topSellingCount: 4,
  allProductsEnabled: true,
  recentlyViewedEnabled: true,
  trustEnabled: true,
  reviewsEnabled: true,
  whatsappEnabled: true,
};

export const fallbackCategories: Category[] = [
  { name: "সরিষার তেল", nameEn: "Mustard Oil", slug: "mustard-oil", nameAr: "زيت الخردل", emoji: "🫙", image: "/images/cover.jpg", description: "কাঠের ঘানিতে ভাঙানো খাঁটি সরিষার তেল" },
  { name: "মসলা গুঁড়া", nameEn: "Spice Powder", slug: "spice-powder", nameAr: "مسحوق التوابل", emoji: "🌶️", image: "/images/banner-spices.jpg", description: "খাঁটি ও তাজা মসলা গুঁড়া" },
  { name: "আটা ও চালের গুঁড়া", nameEn: "Flour", slug: "flour", nameAr: "الدقيق ودقيق الأرز", emoji: "🌾", image: "/images/products-group.jpg", description: "লাল আটা ও চালের গুঁড়া" },
  { name: "স্পেশাল তেল", nameEn: "Special Oil", slug: "special-oil", nameAr: "زيوت خاصة", emoji: "✨", image: "/images/banner-oils.jpg", description: "তিলের তেল ও কালোজিরার তেল" },
  { name: "কম্বো অফার", nameEn: "Combo Offer", slug: "combo", nameAr: "عرض كومبو", emoji: "🎁", image: "/images/banner-wide.jpg", description: "সাশ্রয়ী কম্বো প্যাক" },
];

export const fallbackBanners: Banner[] = [
  { title: "খালেস প্রোডাক্ট — খাঁটি তেলের সংগ্রহ", image: "/images/banner-oils.jpg", link: "/category/mustard-oil", sortOrder: 1, showInPopup: true, placement: "hero", placements: ["hero", "popup"] },
  { title: "খালেস প্রোডাক্ট — খাঁটি সরিষার তেল", image: "/images/cover.jpg", link: "/category/mustard-oil", sortOrder: 2, showInPopup: true, placement: "hero", placements: ["hero", "popup"] },
  { title: "খালেস প্রোডাক্ট — খাঁটি মসলা গুঁড়া", image: "/images/banner-spices.jpg", link: "/category/spice-powder", sortOrder: 3, showInPopup: true, placement: "hero", placements: ["hero", "popup"] },
  { title: "খালেস প্রোডাক্ট অফার ব্যানার", image: "/images/banner-wide.jpg", link: "/category/combo", sortOrder: 4, showInPopup: false, placement: "wide", placements: ["wide"] },
  { title: "খালেস প্রোডাক্ট — সব পণ্য একসাথে", image: "/images/products-group.jpg", link: "/category/mustard-oil", sortOrder: 1, showInPopup: false, placement: "hero-right", placements: ["hero-right"] },
];

const oilDesc = "কাঠের ঘানিতে ভাঙানো ১০০% খাঁটি সরিষার তেল। কোনো কেমিক্যাল, রং বা ভেজাল নেই। রান্নায় আসল ঝাঁঝ ও ঘ্রাণ পাবেন।";
const sampleReviews = [
  { name: "রহিম উদ্দিন", rating: 5, comment: "তেলের ঘ্রাণটা একদম খাঁটি, আগের দিনের মতো। আবার অর্ডার করব ইনশাআল্লাহ।" },
  { name: "ফাতেমা বেগম", rating: 5, comment: "ডেলিভারি পেয়েছি ২ দিনে। ক্যাশ অন ডেলিভারি থাকায় সুবিধা হয়েছে।" },
];

export const fallbackProducts: Product[] = [
  { _id: "p1", name: "খাঁটি সরিষার তেল ২৫০ মি.লি.", nameEn: "Pure Mustard Oil 250ml", slug: "mustard-oil-250ml", nameAr: "زيت خردل نقي ٢٥٠ مل", category: "mustard-oil", price: 95, oldPrice: 120, bestSelling: true, stock: 100, size: "250ml", emoji: "🫙", description: oilDesc, ingredients: "খাঁটি সরিষা বীজ", rating: 4.8, numReviews: 24, reviews: sampleReviews },
  { _id: "p2", name: "খাঁটি সরিষার তেল ৫০০ মি.লি.", nameEn: "Pure Mustard Oil 500ml", slug: "mustard-oil-500ml", nameAr: "زيت خردل نقي ٥٠٠ مل", category: "mustard-oil", price: 180, oldPrice: 220, bestSelling: true, stock: 100, size: "500ml", emoji: "🫙", description: oilDesc, ingredients: "খাঁটি সরিষা বীজ", rating: 4.9, numReviews: 41, reviews: sampleReviews },
  { _id: "p3", name: "খাঁটি সরিষার তেল ১ লিটার", nameEn: "Pure Mustard Oil 1L", slug: "mustard-oil-1l", nameAr: "زيت خردل نقي ١ لتر", category: "mustard-oil", price: 340, oldPrice: 400, bestSelling: true, stock: 100, size: "1L", emoji: "🫙", isFeatured: true, description: oilDesc, ingredients: "খাঁটি সরিষা বীজ", rating: 5, numReviews: 86, reviews: sampleReviews },
  { _id: "p4", name: "খাঁটি সরিষার তেল ২ লিটার", nameEn: "Pure Mustard Oil 2L", slug: "mustard-oil-2l", nameAr: "زيت خردل نقي ٢ لتر", category: "mustard-oil", price: 660, oldPrice: 780, bestSelling: true, stock: 60, size: "2L", emoji: "🫙", description: oilDesc, ingredients: "খাঁটি সরিষা বীজ", rating: 4.9, numReviews: 33, reviews: sampleReviews },
  { _id: "p5", name: "খাঁটি সরিষার তেল ৫ লিটার", nameEn: "Pure Mustard Oil 5L", slug: "mustard-oil-5l", nameAr: "زيت خردل نقي ٥ لتر", category: "mustard-oil", price: 1500, oldPrice: 1750, bestSelling: true, stock: 40, size: "5L", emoji: "🫙", isFeatured: true, description: oilDesc + " পরিবারের মাসিক প্রয়োজনের জন্য সাশ্রয়ী বড় প্যাক।", ingredients: "খাঁটি সরিষা বীজ", rating: 4.9, numReviews: 52, reviews: sampleReviews },
  { _id: "p6", name: "সরিষার তেল কম্বো প্যাক", nameEn: "Mustard Oil Combo Pack", slug: "mustard-oil-combo", nameAr: "حزمة كومبو زيت الخردل", category: "combo", price: 999, oldPrice: 1250, stock: 50, size: "Combo", emoji: "🎁", isFeatured: true, description: "পরিবারের জন্য সাশ্রয়ী কম্বো প্যাক — খাঁটি সরিষার তেলের বিশেষ অফার।", ingredients: "খাঁটি সরিষা বীজ", rating: 4.8, numReviews: 19, reviews: sampleReviews },
  { _id: "p7", name: "হলুদ গুঁড়া ৫০০ গ্রাম", nameEn: "Turmeric Powder 500g", slug: "turmeric-powder-500g", nameAr: "مسحوق الكركم ٥٠٠ غرام", category: "spice-powder", price: 290, oldPrice: 340, bestSelling: true, stock: 80, size: "500g", emoji: "🟡", isFeatured: true, description: "খাঁটি হলুদ থেকে তৈরি গুঁড়া। রং ও ঘ্রাণে ভরপুর, কোনো কৃত্রিম রং নেই।", ingredients: "শুকনো হলুদ", rating: 4.8, numReviews: 27, reviews: sampleReviews },
  { _id: "p8", name: "মরিচ গুঁড়া ৫০০ গ্রাম", nameEn: "Chilli Powder 500g", slug: "chilli-powder-500g", nameAr: "مسحوق الفلفل الحار ٥٠٠ غرام", category: "spice-powder", price: 375, oldPrice: 430, bestSelling: true, stock: 80, size: "500g", emoji: "🌶️", description: "বাছাই করা শুকনো মরিচের গুঁড়া। ঝাল ও রং দুটোই পাবেন আসল।", ingredients: "শুকনো লাল মরিচ", rating: 4.7, numReviews: 22, reviews: sampleReviews },
  { _id: "p9", name: "ধনিয়া গুঁড়া ৫০০ গ্রাম", nameEn: "Coriander Powder 500g", slug: "coriander-powder-500g", nameAr: "مسحوق الكزبرة ٥٠٠ غرام", category: "spice-powder", price: 250, oldPrice: 290, bestSelling: true, stock: 80, size: "500g", emoji: "🌿", description: "তাজা ধনিয়া বীজের গুঁড়া। রান্নায় আনবে আসল স্বাদ ও ঘ্রাণ।", ingredients: "ধনিয়া বীজ", rating: 4.8, numReviews: 15, reviews: sampleReviews },
  { _id: "p10", name: "জিরা গুঁড়া ২৫০ গ্রাম", nameEn: "Cumin Powder 250g", slug: "cumin-powder-250g", nameAr: "مسحوق الكمون ٢٥٠ غرام", category: "spice-powder", price: 280, oldPrice: 320, stock: 70, size: "250g", emoji: "🟤", description: "খাঁটি জিরা গুঁড়া। ভুনা ও মাংসের রান্নায় অপরিহার্য।", ingredients: "জিরা বীজ", rating: 4.9, numReviews: 18, reviews: sampleReviews },
  { _id: "p11", name: "পাঁচ ফোড়ন ২৫০ গ্রাম", nameEn: "Panch Phoron 250g", slug: "panch-phoron-250g", nameAr: "بانش فورون ٢٥٠ غرام", category: "spice-powder", price: 180, oldPrice: 210, stock: 70, size: "250g", emoji: "🌿", description: "পাঁচ রকম মসলার ঐতিহ্যবাহী মিশ্রণ — ডাল ও সবজিতে ফোড়নের জন্য।", ingredients: "জিরা, কালোজিরা, মৌরি, মেথি, সরিষা", rating: 4.7, numReviews: 11, reviews: sampleReviews },
  { _id: "p12", name: "চালের গুঁড়া ১ কেজি", nameEn: "Rice Flour 1kg", slug: "rice-flour-1kg", nameAr: "دقيق الأرز ١ كجم", category: "flour", price: 130, oldPrice: 150, stock: 90, size: "1kg", emoji: "🌾", description: "পিঠা-পুলির জন্য মিহি চালের গুঁড়া।", ingredients: "আতপ চাল", rating: 4.8, numReviews: 14, reviews: sampleReviews },
  { _id: "p13", name: "লাল গমের আটা ২ কেজি", nameEn: "Red Wheat Flour 2kg", slug: "red-flour-2kg", nameAr: "دقيق القمح الأحمر ٢ كجم", category: "flour", price: 160, oldPrice: 190, stock: 90, size: "2kg", emoji: "🌾", isFeatured: true, description: "লাল গমের পুষ্টিকর আটা। রুটি হবে নরম ও স্বাস্থ্যকর।", ingredients: "লাল গম", rating: 4.8, numReviews: 20, reviews: sampleReviews },
  { _id: "p14", name: "তিলের তেল ২৫০ মি.লি.", nameEn: "Sesame Oil 250ml", slug: "sesame-oil-250ml", nameAr: "زيت السمسم ٢٥٠ مل", category: "special-oil", price: 380, oldPrice: 440, stock: 50, size: "250ml", emoji: "✨", description: "খাঁটি তিল থেকে তৈরি তেল। রান্না ও যত্ন দুটোতেই উপকারী।", ingredients: "তিল বীজ", rating: 4.9, numReviews: 9, reviews: sampleReviews },
  { _id: "p15", name: "কালোজিরার তেল ১০০ মি.লি.", nameEn: "Black Seed Oil 100ml", slug: "black-seed-oil-100ml", nameAr: "زيت حبة البركة ١٠٠ مل", category: "special-oil", price: 290, oldPrice: 340, stock: 50, size: "100ml", emoji: "🖤", isFeatured: true, description: "খাঁটি কালোজিরার তেল। ঐতিহ্যগতভাবে স্বাস্থ্যের জন্য ব্যবহৃত হয়।", ingredients: "কালোজিরা বীজ", rating: 5, numReviews: 31, reviews: sampleReviews },
  { _id: "p16", name: "নারিকেলের তেল ২৫০ মি.লি.", nameEn: "Coconut Oil 250ml", slug: "coconut-oil-250ml", nameAr: "زيت جوز الهند ٢٥٠ مل", category: "special-oil", price: 280, oldPrice: 330, stock: 50, size: "250ml", emoji: "🥥", isFeatured: true, description: "খাঁটি নারিকেলের তেল। চুল ও ত্বকের যত্নে এবং রান্নায় ব্যবহারের উপযোগী।", ingredients: "খাঁটি নারিকেল", rating: 4.9, numReviews: 12, reviews: sampleReviews },
];

export const categoryName = (slug: string) =>
  fallbackCategories.find((c) => c.slug === slug)?.name || slug;

// Bidi-isolated so prices (৳1,500) stay readable inside Arabic RTL text.
export const taka = (n: number) => {
  const lang = (typeof document !== "undefined" && document.documentElement.dataset.lang) || "en";
  const locale = lang === "bn" ? "bn-BD" : lang === "ar" ? "ar-EG" : "en-US";
  return `\u2066${new Intl.NumberFormat(locale, { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(Number(n || 0))}\u2069`;
};
