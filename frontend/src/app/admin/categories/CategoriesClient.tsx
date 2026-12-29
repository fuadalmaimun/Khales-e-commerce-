"use client";
import Crud from "@/components/admin/Crud";

export default function CategoriesClient() {
  return (
    <Crud
      title="🗂️ ক্যাটাগরি ব্যবস্থাপনা"
      apiPath="/admin/categories"
      dataKey="categories"
      columns={[
        { key: "name", label: "নাম" },
        { key: "nameEn", label: "English" },
        { key: "slug", label: "স্লাগ" },
      ]}
      fields={[
        { key: "name", label: "ক্যাটাগরির নাম (বাংলা)", required: true, placeholder: "সরিষার তেল" },
        { key: "nameEn", label: "নাম (English)", placeholder: "Mustard Oil" },
        { key: "slug", label: "স্লাগ (URL)", required: true, placeholder: "mustard-oil" },
        { key: "description", label: "বিবরণ", type: "textarea" },
        { key: "image", label: "ছবির URL", placeholder: "https://…" },
      ]}
    />
  );
}
