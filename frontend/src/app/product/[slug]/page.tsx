import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Banknote, CheckCircle2, ChevronRight, Factory, FileText, LayoutGrid,
  Leaf, Package, Phone, Smartphone, Truck, XCircle,
} from "lucide-react";
import { CategoryIcon } from "@/components/icons";
import ProductActions from "@/components/ProductActions";
import { CatName, LocalField, LocalName, T } from "@/components/T";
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
      <nav className="text-sm text-gray-500 mb-4 break-words flex items-center gap-1 flex-wrap">
        <Link href="/" className="hover:text-leaf"><T k="common.home" /></Link>
        <ChevronRight className="w-4 h-4 rtl:rotate-180 shrink-0" aria-hidden />
        <Link href={`/category/${p.category}`} className="hover:text-leaf">
          <CatName slug={p.category} name={categoryName(p.category)} />
        </Link>
        <ChevronRight className="w-4 h-4 rtl:rotate-180 shrink-0" aria-hidden />
        <span className="text-deep font-semibold"><LocalName item={p} /></span>
      </nav>

      <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
        <div className="relative">
          {p.bestSelling && (
            <span className="absolute top-3 end-0 z-10 bg-red-600 text-white text-xs font-extrabold uppercase tracking-wide px-3 py-1.5 rounded-s-full shadow">
              <T k="common.bestSelling" />
            </span>
          )}
          {save > 0 && (
            <span className="absolute top-3 start-3 z-10 w-16 h-16 rounded-full bg-red-600 text-white shadow flex flex-col items-center justify-center leading-none">
              <span className="text-sm font-extrabold" dir="ltr">{save}tk</span>
              <span className="text-[9px] font-bold tracking-wider mt-0.5"><T k="common.discount" /></span>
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
              <p className="absolute bottom-3 start-3 bg-white/90 text-deep font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5">
                <CategoryIcon slug={p.category} className="w-4 h-4 text-leaf" /><LocalName item={p} />
              </p>
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-deep leading-snug break-words"><LocalName item={p} /></h1>
          <div className="flex items-center gap-2 mt-2">
            <Stars rating={p.rating || 0} />
            <span className="text-sm text-gray-600"><T k="product.reviewsCount" vars={{ rating: p.rating || 0, count: p.numReviews || 0 }} /></span>
          </div>
          <p className="mt-4">
            <span className="text-3xl sm:text-4xl font-extrabold text-leaf">{taka(p.price)}</span>
            {save > 0 && <span className="ms-3 text-gray-400 line-through text-xl">{taka(p.oldPrice!)}</span>}
            {save > 0 && (
              <span className="ms-3 align-middle inline-block bg-mint text-leaf text-sm font-extrabold px-3 py-1 rounded-full">
                <T k="common.save" vars={{ amount: taka(save) }} />
              </span>
            )}
          </p>
          <ul className="mt-4 space-y-1.5 text-gray-700">
            {p.size && <li className="flex items-center gap-2"><Package className="w-4 h-4 text-leaf shrink-0" aria-hidden /><T k="product.size" /> <strong>{p.size}</strong></li>}
            <li className="flex items-center gap-2"><LayoutGrid className="w-4 h-4 text-leaf shrink-0" aria-hidden /><T k="product.category" /> <Link href={`/category/${p.category}`} className="text-leaf font-semibold"><CatName slug={p.category} name={categoryName(p.category)} /></Link></li>
            <li className="flex items-center gap-2">{p.stock > 0
              ? <><CheckCircle2 className="w-4 h-4 text-leaf shrink-0" aria-hidden /><span className="text-leaf font-semibold"><T k="product.inStock" vars={{ count: p.stock }} /></span></>
              : <><XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden /><span className="text-red-600 font-semibold"><T k="common.outOfStock" /></span></>}</li>
            <li className="flex items-center gap-2"><Factory className="w-4 h-4 text-leaf shrink-0" aria-hidden /><T k="product.manufacturer" /> {SHOP.manufacturer}</li>
          </ul>

          <ProductActions product={p} />

          <div className="mt-6 bg-mint rounded-2xl p-4 space-y-1.5 text-sm sm:text-base">
            <p className="flex items-center gap-2 flex-wrap"><Truck className="w-5 h-5 text-leaf shrink-0" aria-hidden /><strong><T k="product.deliveryLabel" /></strong> <T k="product.deliveryInfo" vars={{ dhaka: taka(SHOP.deliveryDhaka), outside: taka(SHOP.deliveryOutside) }} /></p>
            <p className="flex items-center gap-2 flex-wrap"><Banknote className="w-5 h-5 text-leaf shrink-0" aria-hidden /><strong><T k="common.cod" />:</strong> <T k="product.codInfo" /></p>
            <p className="flex items-center gap-2 flex-wrap"><Smartphone className="w-5 h-5 text-leaf shrink-0" aria-hidden /><strong><T k="product.bkashNagad" /></strong> <T k="product.bkashNagadInfo" vars={{ phone: SHOP.phone }} /></p>
            <p className="flex items-center gap-2 flex-wrap"><Phone className="w-5 h-5 text-leaf shrink-0" aria-hidden /><strong><T k="product.orderQuery" /></strong> <span dir="ltr">{SHOP.phone}</span> (WhatsApp)</p>
          </div>
        </div>
      </div>

      <section className="mt-10 grid md:grid-cols-2 gap-6">
        <div className="bg-cream border border-mint rounded-2xl p-5">
          <h2 className="text-xl font-extrabold text-deep mb-2 flex items-center gap-2"><FileText className="w-5 h-5 text-leaf" aria-hidden /><T k="product.description" /></h2>
          <p className="text-gray-700 leading-relaxed">{p.description ? <LocalField item={p as unknown as Record<string, unknown>} field="description" /> : <T k="product.descFallback" />}</p>
        </div>
        <div className="bg-cream border border-mint rounded-2xl p-5">
          <h2 className="text-xl font-extrabold text-deep mb-2 flex items-center gap-2"><Leaf className="w-5 h-5 text-leaf" aria-hidden /><T k="product.ingredients" /></h2>
          <p className="text-gray-700 leading-relaxed">{p.ingredients ? <LocalField item={p as unknown as Record<string, unknown>} field="ingredients" /> : <T k="product.ingredientsFallback" />}</p>
        </div>
      </section>

      <Reviews product={p} />

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl font-extrabold text-deep mb-4 flex items-center gap-2"><LayoutGrid className="w-6 h-6 text-leaf" aria-hidden /><T k="product.related" /></h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {related.map((r) => <ProductCard key={r._id} product={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
