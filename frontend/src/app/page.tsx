import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AppOnlyHome from "@/components/AppOnlyHome";
import FeaturedCategories from "@/components/FeaturedCategories";
import HeroCarousel from "@/components/HeroCarousel";
import ProductCard, { Stars } from "@/components/ProductCard";
import RecentlyViewed from "@/components/RecentlyViewed";
import { getBanners, getCategories, getProducts, getSettings } from "@/lib/api";
import { SHOP, SITE_URL } from "@/lib/data";

export const metadata: Metadata = {
  title: "খালেস প্রোডাক্ট | Khales Product — খাঁটি সরিষার তেল, মসলা গুঁড়া",
  description:
    "কাঠের ঘানিতে ভাঙানো ১০০% খাঁটি সরিষার তেল, হলুদ-মরিচ-ধনিয়া গুঁড়া, লাল আটা, চালের গুঁড়া। সারাদেশে ক্যাশ অন ডেলিভারি — ঢাকায় ৳৭০, বাইরে ৳১৩০। Pure mustard oil online in Bangladesh.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "খালেস প্রোডাক্ট | Khales Product — খাঁটি সরিষার তেল ও মসলা",
    description: "খাঁটি সরিষার তেল, মসলা গুঁড়া ও খাঁটি পণ্য। সারাদেশে ক্যাশ অন ডেলিভারি।",
    url: SITE_URL,
    images: [{ url: "/images/cover.jpg", alt: "খালেস প্রোডাক্ট কভার — খাঁটি সরিষার তেল" }],
  },
};

const trust = [
  { icon: "💵", title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে টাকা দিন" },
  { icon: "🚚", title: "সারাদেশে ডেলিভারি", text: "ঢাকায় ৳৭০, ঢাকার বাইরে ৳১৩০" },
  { icon: "🌿", title: "১০০% খাঁটি পণ্য", text: "কোনো ভেজাল বা কেমিক্যাল নেই" },
  { icon: "💬", title: "WhatsApp অর্ডার", text: SHOP.phone },
];

const homeReviews = [
  { name: "রহিম উদ্দিন, কিশোরগঞ্জ", rating: 5, comment: "তেলের ঘ্রাণটা একদম খাঁটি, ছোটবেলার ঘানির তেলের মতো।" },
  { name: "ফাতেমা বেগম, ঢাকা", rating: 5, comment: "২ দিনে ডেলিভারি পেয়েছি। হলুদ গুঁড়ার রংটা অসাধারণ।" },
  { name: "আব্দুল করিম, ময়মনসিংহ", rating: 5, comment: "দাম অনুযায়ী মান খুব ভালো। পরিবারের সবাই পছন্দ করেছে।" },
];

export default async function HomePage() {
  const [products, categories, banners, settings] = await Promise.all([
    getProducts(), getCategories(), getBanners(), getSettings(),
  ]);
  const bestSelling = products.filter((p) => p.bestSelling);
  // Older databases may not have the bestSelling flag yet — fall back to featured.
  const topSelling = (bestSelling.length ? bestSelling : products.filter((p) => p.isFeatured)).slice(0, 10);
  const wide = banners.find((b) => b.image.includes("banner-wide")) || { image: "/images/banner-wide.jpg", title: "খালেস প্রোডাক্ট অফার", link: "/category/combo" };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Khales Product — খালেস প্রোডাক্ট",
        url: SITE_URL,
        logo: `${SITE_URL}/images/logo-transparent.png`,
        email: SHOP.email,
        telephone: SHOP.phone,
        address: { "@type": "PostalAddress", streetAddress: SHOP.address, addressCountry: "BD" },
      },
      {
        "@type": "WebSite",
        name: "খালেস প্রোডাক্ট — Khales Product",
        url: SITE_URL,
        inLanguage: "bn",
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="sr-only">খালেস প্রোডাক্ট — খাঁটি সরিষার তেল ও মসলা গুঁড়া | Khales Product</h1>

      <HeroCarousel />
      <AppOnlyHome />

      <section aria-label="ট্যাগলাইন" className="bg-deep text-white text-center px-4 py-4">
        <p className="font-extrabold text-base sm:text-xl">{SHOP.tagline}</p>
        <p className="text-mustard font-bold mt-1">🏷️ {SHOP.wholesale} — অর্ডার: {SHOP.phone}</p>
      </section>


      <FeaturedCategories categories={categories} />

      {topSelling.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-4 py-5" aria-label="Top Selling Products">
          <h2 className="text-xl sm:text-2xl font-extrabold text-deep mb-4">
            Top Selling Products{" "}
            <span className="text-sm sm:text-base font-bold text-leaf">সবচেয়ে বেশি বিক্রিত পণ্য</span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
            {topSelling.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-3 sm:px-4 py-4" aria-label="অফার ব্যানার">
        <Link href={wide.link || "/category/combo"}>
          <Image src={wide.image} alt={wide.title || "খালেস প্রোডাক্ট কম্বো অফার ব্যানার"}
            width={1600} height={500} className="w-full aspect-[3/1] sm:aspect-auto sm:h-[220px] lg:h-[280px] rounded-2xl object-cover object-center" />
        </Link>
      </section>

      <RecentlyViewed />

      <section className="max-w-7xl mx-auto px-3 sm:px-4 py-6" aria-label="সব পণ্য">
        <h2 className="text-xl sm:text-2xl font-extrabold text-deep mb-4">All Products <span className="text-sm sm:text-base font-bold text-leaf">সব পণ্য</span></h2>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-3 sm:px-4 py-6" aria-label="আস্থার তথ্য">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {trust.map((t) => (
            <div key={t.title} className="bg-mint rounded-2xl p-4 text-center">
              <p className="text-3xl" aria-hidden>{t.icon}</p>
              <p className="font-bold text-deep mt-1">{t.title}</p>
              <p className="text-sm text-gray-600">{t.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-cream py-10 mt-6" aria-label="ক্রেতাদের মতামত">
        <div className="max-w-7xl mx-auto px-3 sm:px-4">
          <h2 className="text-2xl font-extrabold text-deep mb-4 text-center">ক্রেতারা যা বলছেন</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            {homeReviews.map((r) => (
              <blockquote key={r.name} className="bg-white rounded-2xl p-5 shadow-sm">
                <Stars rating={r.rating} />
                <p className="mt-2 text-gray-700">“{r.comment}”</p>
                <footer className="mt-3 font-bold text-deep text-sm">— {r.name}</footer>
              </blockquote>
            ))}
          </div>
          <div className="mt-10 max-w-3xl mx-auto">
            <Image src="/images/products-group.jpg" alt="খালেস প্রোডাক্টের সব পণ্য একসাথে — সরিষার তেল, মসলা গুঁড়া ও আটা"
              width={1400} height={800} className="w-full h-auto rounded-3xl object-cover shadow-sm" />
          </div>
          <div className="text-center mt-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-extrabold text-deep">আমাদের সম্পর্কে</h2>
            <p className="text-gray-700 mt-2">
              {settings.shopName || SHOP.name} ({SHOP.nameEn}) — {SHOP.manufacturer}-এর প্রস্তুতকৃত খাঁটি পণ্য,
              {SHOP.address} থেকে সারাদেশে পৌঁছে দিচ্ছি। কাঠের ঘানিতে ভাঙানো সরিষার তেল ও খাঁটি মসলায় আপনার পরিবারের সুস্থতাই আমাদের অঙ্গীকার।
            </p>
            <p className="font-bold text-deep mt-3">{SHOP.tagline}</p>
            <p className="font-bold text-leaf mt-1">{SHOP.wholesale}</p>
            <Link href="/about" className="btn-primary mt-4">আরও জানুন</Link>
          </div>
        </div>
      </section>
    </>
  );
}
