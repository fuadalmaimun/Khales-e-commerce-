"use client";
import Crud from "@/components/admin/Crud";

export default function CategoriesClient() {
  return (
    <Crud
      title="Categories"
      subtitle="Product groups shown in the shop menu. New categories appear in the product form at once."
      itemName="category"
      itemNamePlural="categories"
      apiPath="/admin/categories"
      dataKey="categories"
      columns={[
        { key: "image", label: "Image" },
        { key: "name", label: "Name (Bangla)" },
        { key: "nameEn", label: "Name (English)" },
        { key: "slug", label: "Slug" },
        { key: "sortOrder", label: "Order" },
        { key: "isActive", label: "Active" },
      ]}
      fields={[
        { key: "name", label: "Category name (Bangla)", required: true, placeholder: "সরিষার তেল" },
        { key: "nameEn", label: "Category name (English)", placeholder: "Mustard Oil" },
        { key: "nameAr", label: "Category name (Arabic)", placeholder: "زيت الخردل" },
        { key: "slug", label: "Slug (URL)", required: true, placeholder: "mustard-oil" },
        { key: "image", label: "Category image", type: "image" },
        {
          key: "sortOrder",
          label: "Show order",
          type: "number",
          placeholder: "1",
          help: "Smaller number shows first.",
        },
        { key: "isActive", label: "Keep this category active", type: "checkbox" },
      ]}
    />
  );
}
