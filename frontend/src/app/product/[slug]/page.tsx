import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductActions from "@/components/ProductActions";
import ProductCard, { Stars } from "@/components/ProductCard";
import Reviews from "@/components/Reviews";
import { getProduct } from "@/lib/api";
import { categoryName, fallbackProducts, SHOP, SITE_URL, taka } from "@/lib/data";

export async function generateStaticParams() {
  return fallbackProducts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) return { title: "পণ্য পাওয়া যায়নি" };
  const p = data.product;
  const title = `${p.name} — ${taka(p.price)} | ${p.nameEn || ""}`;
  const description = `${p.name} কিনুন খালেস প্রোডাক্ট থেকে মাত্র ${taka(p.price)}-এ। ${p.description || ""} সারাদেশে ক্যাশ অন ডেলিভারি। Buy ${p.nameEn || p.name} online in Bangladesh.`;
  return {
    title,
    description,
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      title, description, type: "website",
      images: [{ url: p.image || "/images/cover.jpg", alt: p.name }],
    },
    twitter: { card: "summary_large_image", title, description, images: [p.image || "/images/cover.jpg"] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProduct(slug);
  if (!data) notFound();
  const { product: p, related } = data;
  const save = p.oldPrice && p.oldPrice > p.price ? p.oldPrice - p.price : 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: p.name,
        alternateName: p.nameEn,
        description: p.description,
        image: p.image ? [p.image] : [`${SITE_URL}/images/cover.jpg`],
        brand: { "@type": "Brand", name: "Khales Product" },
        aggregateRating: p.rating
          ? { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.numReviews || 0 }
          : undefined,
        offers: {
          "@type": "Offer",
          url: `${SITE_URL}/product/${p.slug}`,
          priceCurrency: "BDT",
          price: p.price,
          availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "হোম", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: categoryName(p.category), item: `${SITE_URL}/category/${p.category}` },
          { "@type": "ListItem", position: 3, name: p.name, item: `${SITE_URL}/product/${p.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="ব্রেডক্রাম্ব" className="text-sm text-gray-500 mb-4 break-words">
        <Link href="/" className="hover:text-leaf">হোম</Link> {"›"}{" "}
        <Link href={`/category/${p.category}`} className="hover:text-leaf">{categoryName(p.category)}</Link> {"›"}{" "}
        <span className="text-deep font-semibold">{p.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div className="relative">
          {p.bestSelling && (
            <span className="absolute top-3 right-0 z-10 bg-red-600 text-white text-xs font-extrabold uppercase tracking-wide px-3 py-1.5 rounded-l-full shadow">
              Best Selling
            </span>
          )}
          {save > 0 && (
            <span aria-label={`${save} টাকা ছাড়`}
              className="absolute top-3 left-3 z-10 w-16 h-16 rounded-full bg-red-600 text-white shadow flex flex-col items-center justify-center leading-none">
              <span className="text-sm font-extrabold">{save}tk</span>
              <span className="text-[9px] font-bold tracking-wider mt-0.5">DISCOUNT</span>
            </span>
          )}
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt={p.name} className="w-full aspect-square object-cover rounded-3xl bg-mint" />
          ) : (
            <div className="relative">
              {/* Fallback imagery until the admin uploads a product photo */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/products-group.jpg" alt={`${p.name} — খালেস প্রোডাক্টের পণ্যসমূহ`}
                className="w-full aspect-square object-cover rounded-3xl bg-mint" />
              <p className="absolute bottom-3 left-3 bg-white/90 text-deep font-bold px-3 py-1.5 rounded-full">
                {p.emoji || "🫙"} {p.name}
              </p>
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-deep leading-snug break-words">{p.name}</h1>
          {p.nameEn && <p className="text-gray-500 mt-1">{p.nameEn}</p>}
          <div className="flex items-center gap-2 mt-2">
            <Stars rating={p.rating || 0} />
            <span className="text-sm text-gray-600">{p.rating || 0} ({p.numReviews || 0} রিভিউ)</span>
          </div>
          <p className="mt-4">
            <span className="text-3xl sm:text-4xl font-extrabold text-leaf">{taka(p.price)}</span>
            {save > 0 && <span className="ml-3 text-gray-400 line-through text-xl">{taka(p.oldPrice!)}</span>}
            {save > 0 && (
              <span className="ml-3 align-middle inline-block bg-mint text-leaf text-sm font-extrabold px-3 py-1 rounded-full">
                Save {taka(save)}
              </span>
            )}
          </p>
          <ul className="mt-4 space-y-1.5 text-gray-700">
            {p.size && <li>📦 সাইজ: <strong>{p.size}</strong></li>}
            <li>🏷️ ক্যাটাগরি: <Link href={`/category/${p.category}`} className="text-leaf font-semibold">{categoryName(p.category)}</Link></li>
            <li>{p.stock > 0 ? <span className="text-leaf font-semibold">✅ স্টকে আছে ({p.stock}টি)</span> : <span className="text-red-600 font-semibold">❌ স্টক শেষ</span>}</li>
            <li>🏭 প্রস্তুতকারক: {SHOP.manufacturer}</li>
          </ul>

          <ProductActions product={p} />

          <div className="mt-6 bg-mint rounded-2xl p-4 space-y-1.5 text-sm sm:text-base">
            <p>🚚 <strong>ডেলিভারি:</strong> ঢাকার ভিতরে ৳{SHOP.deliveryDhaka}, ঢাকার বাইরে ৳{SHOP.deliveryOutside} (সারাদেশে)</p>
            <p>💵 <strong>ক্যাশ অন ডেলিভারি:</strong> পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন</p>
            <p>📱 <strong>বিকাশ/নগদ:</strong> {SHOP.phone} নম্বরে পেমেন্ট করা যাবে</p>
            <p>📞 <strong>অর্ডার/জিজ্ঞাসা:</strong> {SHOP.phone} (WhatsApp)</p>
          </div>
        </div>
      </div>

      <section aria-label="পণ্যের বিবরণ" className="mt-10 grid md:grid-cols-2 gap-6">
        <div className="bg-cream border border-mint rounded-2xl p-5">
          <h2 className="text-xl font-extrabold text-deep mb-2">পণ্যের বিবরণ</h2>
          <p className="text-gray-700 leading-relaxed">{p.description || "খাঁটি ও মানসম্মত পণ্য।"}</p>
        </div>
        <div className="bg-cream border border-mint rounded-2xl p-5">
          <h2 className="text-xl font-extrabold text-deep mb-2">উপাদান</h2>
          <p className="text-gray-700 leading-relaxed">{p.ingredients || "খাঁটি প্রাকৃতিক উপাদান"}</p>
        </div>
      </section>

      <Reviews product={p} />

      {related.length > 0 && (
        <section aria-label="সম্পর্কিত পণ্য" className="mt-12">
          <h2 className="text-2xl font-extrabold text-deep mb-4">সম্পর্কিত পণ্য</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {related.map((r) => <ProductCard key={r._id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
