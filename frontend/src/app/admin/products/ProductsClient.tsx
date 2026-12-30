"use client";
import { useEffect, useState } from "react";
import Crud from "@/components/admin/Crud";
import { apiFetch } from "@/lib/api";
import { fallbackCategories } from "@/lib/data";
import type { Category } from "@/lib/types";

export default function ProductsClient() {
  // Category choices come from the database (Categories page), so a new
  // category shows up here at once. Fallback list only if API is down.
  const [categoryOptions, setCategoryOptions] = useState(
    fallbackCategories.map((c) => ({
      value: c.slug,
      label: c.nameEn ? `${c.nameEn} (${c.name})` : c.name,
    }))
  );

  useEffect(() => {
    apiFetch<{ categories: Category[] }>("/admin/categories")
      .then((d) => {
        if (d.categories?.length) {
          setCategoryOptions(
            d.categories.map((c) => ({
              value: c.slug,
              label: c.nameEn ? `${c.nameEn} (${c.name})` : c.name,
            }))
          );
        }
      })
      .catch(() => {
        /* keep fallback options */
      });
  }, []);

  return (
    <Crud
      title="Products"
      subtitle="Add, edit and manage stock for every product in the shop."
      itemName="product"
      apiPath="/admin/products"
      dataKey="products"
      columns={[
        { key: "image", label: "Image" },
        { key: "name", label: "Name (Bangla)" },
        { key: "nameEn", label: "Name (English)" },
        { key: "category", label: "Category" },
        { key: "price", label: "Price (৳)" },
        { key: "oldPrice", label: "Old Price (৳)" },
        { key: "stock", label: "Stock" },
        { key: "bestSelling", label: "Best Selling" },
        { key: "isFeatured", label: "Featured" },
      ]}
      fields={[
        { key: "name", label: "Product name (Bangla)", required: true, placeholder: "খাঁটি সরিষার তেল ১ লিটার" },
        { key: "nameEn", label: "Product name (English)", placeholder: "Pure Mustard Oil 1L" },
        { key: "nameAr", label: "Product name (Arabic)", placeholder: "زيت خردل نقي ١ لتر" },
        { key: "descriptionEn", label: "Description (English)", type: "textarea" },
        { key: "descriptionAr", label: "Description (Arabic)", type: "textarea" },
        { key: "slug", label: "Slug (URL)", placeholder: "mustard-oil-1l", help: "Leave empty to make it from the name." },
        {
          key: "category",
          label: "Category",
          type: "select",
          required: true,
          options: categoryOptions,
        },
        { key: "price", label: "Price (৳)", type: "number", required: true },
        {
          key: "oldPrice",
          label: "Old price (৳)",
          type: "number",
          placeholder: "e.g. 400",
          help: "For the discount badge. Leave 0 if there is no discount.",
        },
        { key: "stock", label: "Stock (pieces)", type: "number", required: true },
        { key: "size", label: "Size", placeholder: "1L / 500g" },
        { key: "image", label: "Product image", type: "image" },
        { key: "description", label: "Description", type: "textarea" },
        { key: "ingredients", label: "Ingredients", placeholder: "খাঁটি সরিষা বীজ" },
        { key: "bestSelling", label: "Show “Best Selling” badge", type: "checkbox" },
        { key: "isFeatured", label: "Show as featured product", type: "checkbox" },
      ]}
    />
  );
}
