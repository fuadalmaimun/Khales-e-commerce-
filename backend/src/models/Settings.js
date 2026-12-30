const mongoose = require("mongoose");

// Only one settings document exists for the whole shop.
const settingsSchema = new mongoose.Schema(
  {
    shopName: { type: String, default: "খালেস প্রোডাক্ট" },
    shopNameEn: { type: String, default: "Khales Product" },
    tagline: { type: String, default: "১০০% খালেস ও হালাল পণ্যের বিশ্বস্ত ঠিকানা" },
    manufacturer: { type: String, default: "Al-Hadi Group" },
    facebook: { type: String, default: "https://www.facebook.com/profile.php?id=61576682864547" },
    instagram: { type: String, default: "" },
    youtube: { type: String, default: "" },
    phone: { type: String, default: "01324-197067" },
    whatsapp: { type: String, default: "01324197067" },
    email: { type: String, default: "khalesproduct@gmail.com" },
    address: { type: String, default: "পূর্ব রশিদাবাদ, কিশোরগঞ্জ" },
    deliveryDhaka: { type: Number, default: 70 },
    deliveryOutside: { type: Number, default: 130 },
    freeDeliveryAbove: { type: Number, default: 2000 },
    popupEnabled: { type: Boolean, default: true },
    // Ads / Banners placement switches (admin dashboard).
    heroEnabled: { type: Boolean, default: true },
    wideBannerEnabled: { type: Boolean, default: true },
    appOfferEnabled: { type: Boolean, default: true },
    topOfferEnabled: { type: Boolean, default: true },
    topOfferText: { type: String, default: "" },
    topOfferLink: { type: String, default: "" },
    // Homepage sections + defaults (admin controlled).
    langDefaultEnMigrated: { type: Boolean, default: false },
    defaultLanguage: { type: String, default: "en", enum: ["bn", "en", "ar"] },
    featuredCategoriesEnabled: { type: Boolean, default: true },
    topSellingEnabled: { type: Boolean, default: true },
    topSellingCount: { type: Number, default: 4 },
    allProductsEnabled: { type: Boolean, default: true },
    recentlyViewedEnabled: { type: Boolean, default: true },
    trustEnabled: { type: Boolean, default: true },
    reviewsEnabled: { type: Boolean, default: true },
    whatsappEnabled: { type: Boolean, default: true },
    appOfferTitle: { type: String, default: "📱 অ্যাপ ব্যবহারকারীদের জন্য বিশেষ অফার" },
    appOfferText: { type: String, default: "অ্যাপ থেকে অর্ডারে কুপন কোড ব্যবহার করুন" },
    firebaseConfig: { type: mongoose.Schema.Types.Mixed, default: {} },
    pushToggles: { type: mongoose.Schema.Types.Mixed, default: {} },
    pushTemplates: { type: mongoose.Schema.Types.Mixed, default: {} },
    appOfferCoupon: { type: String, default: "KHALES10" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
