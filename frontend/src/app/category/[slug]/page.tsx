import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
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

const sortOptions = [
  { value: "", label: "সাজানো: ডিফল্ট" },
  { value: "price-asc", label: "দাম: কম থেকে বেশি" },
  { value: "price-desc", label: "দাম: বেশি থেকে কম" },
  { value: "rating", label: "রেটিং অনুযায়ী" },
];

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
      <nav aria-label="ব্রেডক্রাম্ব" className="text-sm text-gray-500 mb-3">
        <Link href="/" className="hover:text-leaf">হোম</Link> {"›"} <span className="text-deep font-semibold">{cat!.name}</span>
      </nav>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-deep">{cat!.emoji} {cat!.name}</h1>
          {cat!.description && <p className="text-gray-600 mt-1">{cat!.description} — মোট {products.length}টি পণ্য</p>}
        </div>
        <form method="get" className="flex items-center gap-2">
          <label htmlFor="sort" className="text-sm font-semibold">সাজান:</label>
          <select id="sort" name="sort" defaultValue={sort || ""} className="field !w-auto !py-2">
            {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button type="submit" className="bg-leaf text-white font-bold px-4 py-2 rounded-full hover:bg-deep">দেখুন</button>
        </form>
      </div>
      {products.length === 0 ? (
        <p className="text-center text-gray-500 py-16">এই ক্যাটাগরিতে এখনো পণ্য নেই।</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
