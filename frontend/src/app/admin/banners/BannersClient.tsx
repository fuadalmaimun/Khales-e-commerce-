"use client";
import Crud from "@/components/admin/Crud";

export default function BannersClient() {
  return (
    <Crud
      title="🖼️ ব্যানার ব্যবস্থাপনা"
      apiPath="/admin/banners"
      dataKey="banners"
      columns={[
        { key: "image", label: "ব্যানার" },
        { key: "title", label: "শিরোনাম" },
        { key: "link", label: "লিংক" },
        { key: "sortOrder", label: "ক্রম" },
        { key: "showInPopup", label: "পপআপে" },
        { key: "isActive", label: "সক্রিয়" },
      ]}
      fields={[
        { key: "title", label: "শিরোনাম", placeholder: "খাঁটি সরিষার তেল অফার" },
        { key: "image", label: "ছবির URL", required: true, placeholder: "/images/cover.jpg বা https://…" },
        { key: "link", label: "ক্লিক করলে যাবে", placeholder: "/category/mustard-oil" },
        { key: "sortOrder", label: "দেখানোর ক্রম (ছোট সংখ্যা আগে)", type: "number", placeholder: "1" },
        { key: "showInPopup", label: "প্রোমো পপআপে দেখান", type: "checkbox" },
        { key: "isActive", label: "সক্রিয় রাখুন", type: "checkbox" },
      ]}
    />
  );
}
