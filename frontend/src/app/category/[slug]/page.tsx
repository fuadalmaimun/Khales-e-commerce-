import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import CategorySort from "@/components/CategorySort";
import { CategoryIcon } from "@/components/icons";
import ProductCard from "@/components/ProductCard";
import { CatDesc, CatName, T } from "@/components/T";
import { getCategories, getProducts } from "@/lib/api";
import { fallbackCategories } from "@/lib/data";

export async function generateStaticParams() {
  return fallbackCategories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = fallbackCategories.find((c) => c.slug === slug);
  const name = cat?.name || slug;
  const nameEn = cat?.nameEn || slug;
  return {
    title: `${name} | ${nameEn}`,
    description: `${name} কিনুন খালেস প্রোডাক্ট থেকে — ${cat?.description || "খাঁটি পণ্য"}। সারাদেশে ক্যাশ অন ডেলিভারি। Buy ${nameEn} online in Bangladesh from Khales Product.`,
    alternates: { canonical: `/category/${slug}` },
    openGraph: {
      title: `${name} | ${nameEn} — খালেস প্রোডাক্ট`,
      description: cat?.description || `${name} — খাঁটি পণ্য, ক্যাশ অন ডেলিভারি।`,
      images: [{ url: "/images/cover.jpg", alt: `${name} — খালেস প্রোডাক্ট` }],
    },
  };
}

export default async function CategoryPage({
  params, searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string }>;
}) {
  const { slug } = await params;
  const { sort } = await searchParams;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === slug) || fallbackCategories.find((c) => c.slug === slug);
  if (!cat) notFound();
  const products = await getProducts({ category: slug, sort });

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6">
      <nav className="text-sm text-gray-500 mb-3 flex items-center gap-1 flex-wrap">
        <Link href="/" className="hover:text-leaf"><T k="common.home" /></Link>
        <ChevronRight className="w-4 h-4 rtl:rotate-180" aria-hidden />
        <span className="text-deep font-semibold"><CatName slug={cat!.slug} name={cat!.name} nameEn={cat!.nameEn} nameAr={cat!.nameAr} /></span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-deep flex items-center gap-2.5">
            <CategoryIcon slug={cat!.slug} className="w-8 h-8 text-leaf shrink-0" />
            <CatName slug={cat!.slug} name={cat!.name} nameEn={cat!.nameEn} nameAr={cat!.nameAr} />
          </h1>
          <p className="text-gray-600 mt-1">
            <CatDesc slug={cat!.slug} description={cat!.description}
              fallbackDescription={fallbackCategories.find((c) => c.slug === slug)?.description} />
            {" — "}<T k="category.totalProducts" vars={{ count: products.length }} />
          </p>
        </div>
        <CategorySort sort={sort} />
      </div>
      {products.length === 0 ? (
        <p className="text-center text-gray-500 py-16"><T k="category.empty" /></p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
