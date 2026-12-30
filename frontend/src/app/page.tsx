import type { Metadata } from "next";
import Link from "next/link";
import AppOnlyHome from "@/components/AppOnlyHome";
import FeaturedCategories from "@/components/FeaturedCategories";
import HeroCarousel from "@/components/HeroCarousel";
import BannerPicture from "@/components/BannerPicture";
import { HomeInfo } from "@/components/HomeSections";
import ProductCard, { TopSellingCard } from "@/components/ProductCard";
import { T } from "@/components/T";
import RecentlyViewed from "@/components/RecentlyViewed";
import { getBanners, getCategories, getProducts, getSettings } from "@/lib/api";
import { bannerBoxStyle, bannerIn } from "@/lib/types";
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

export default async function HomePage() {
  const [products, categories, banners, settings] = await Promise.all([
    getProducts(), getCategories(), getBanners(), getSettings(),
  ]);
  const bestSelling = products.filter((p) => p.bestSelling);
  // Older databases may not have the bestSelling flag yet — fall back to featured.
  const topCount = Math.min(12, Math.max(1, Number(settings.topSellingCount) || 4));
  const topSelling = (bestSelling.length ? bestSelling : products.filter((p) => p.isFeatured)).slice(0, topCount);
  // ALL active wide banners show stacked in home middle (admin: Ads/Banners
  // -> "Wide offer banner (home middle)"), sorted by Show order.
  const wideList = banners.filter((b) => bannerIn(b, "wide") && b.image)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  const wideBanners = wideList.length ? wideList :
    [{ image: "/images/banner-wide.jpg", title: "খালেস প্রোডাক্ট অফার", link: "/category/combo" }];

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

      <link rel="preload" as="image" href="/images/banner-oils.jpg" fetchPriority="high" />
      <HeroCarousel />
      <AppOnlyHome />



      {settings.featuredCategoriesEnabled !== false && <FeaturedCategories categories={categories} />}

      {settings.topSellingEnabled !== false && topSelling.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-4 py-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-deep mb-4"><T k="home.topSelling" /></h2>
          <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
            {topSelling.map((p) => <TopSellingCard key={p._id} product={p} />)}
          </div>
        </section>
      )}

      {/* Wide banners: same spec — 1220px centre, 20px gap/spacing,
          16px radius, same 2/1 aspect, contain = never crop/stretch */}
      {settings.wideBannerEnabled !== false && (
      <section className="mx-auto w-full max-w-[1220px] px-5 py-5 space-y-5">
        {wideBanners.map((wide, i) => (
          <Link key={`${wide.image}-${i}`} href={wide.link || "/category/combo"}
            style={bannerBoxStyle(wide, "wide")}
            className="block overflow-hidden rounded-[16px] bg-white w-full">
            <BannerPicture banner={wide} alt={wide.title || "খালেস প্রোডাক্ট কম্বো অফার ব্যানার"} />
          </Link>
        ))}
      </section>
      )}

      {settings.recentlyViewedEnabled !== false && <RecentlyViewed />}

      {settings.allProductsEnabled !== false && (
      <section className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-deep mb-4"><T k="home.allProducts" /></h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>
      )}

      <HomeInfo
        shopName={settings.shopName || SHOP.name}
        manufacturer={SHOP.manufacturer}
        address={settings.address || SHOP.address}
        showTrust={settings.trustEnabled !== false}
        showReviews={settings.reviewsEnabled !== false}
      />
    </>
  );
}
