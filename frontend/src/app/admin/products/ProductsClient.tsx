"use client";
import Crud from "@/components/admin/Crud";
import { fallbackCategories } from "@/lib/data";

export default function ProductsClient() {
  return (
    <Crud
      title="🛍️ পণ্য ব্যবস্থাপনা"
      apiPath="/admin/products"
      dataKey="products"
      columns={[
        { key: "image", label: "ছবি" },
        { key: "name", label: "নাম" },
        { key: "category", label: "ক্যাটাগরি" },
        { key: "price", label: "দাম (৳)" },
        { key: "oldPrice", label: "আগের দাম (৳)" },
        { key: "stock", label: "স্টক" },
        { key: "bestSelling", label: "Best Selling" },
        { key: "isFeatured", label: "জনপ্রিয়" },
      ]}
      fields={[
        { key: "name", label: "পণ্যের নাম (বাংলা)", required: true, placeholder: "খাঁটি সরিষার তেল ১ লিটার" },
        { key: "nameEn", label: "নাম (English)", placeholder: "Pure Mustard Oil 1L" },
        { key: "slug", label: "স্লাগ (URL)", placeholder: "mustard-oil-1l" },
        {
          key: "category", label: "ক্যাটাগরি", type: "select", required: true,
          options: fallbackCategories.map((c) => ({ value: c.slug, label: c.name })),
        },
        { key: "price", label: "দাম (৳)", type: "number", required: true },
        { key: "oldPrice", label: "আগের দাম / Old Price (৳) — ছাড়ের ব্যাজের জন্য", type: "number", placeholder: "যেমন: 400" },
        { key: "stock", label: "স্টক", type: "number", required: true },
        { key: "size", label: "সাইজ", placeholder: "1L / 500g" },
        { key: "image", label: "ছবির URL", placeholder: "https://…" },
        { key: "description", label: "বিবরণ", type: "textarea" },
        { key: "ingredients", label: "উপাদান", placeholder: "খাঁটি সরিষা বীজ" },
        { key: "bestSelling", label: "Best Selling ব্যাজ দেখান (লাল ব্যাজ)", type: "checkbox" },
        { key: "isFeatured", label: "জনপ্রিয় পণ্য হিসেবে দেখান", type: "checkbox" },
      ]}
    />
  );
}
