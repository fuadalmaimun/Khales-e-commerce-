"use client";
import Crud from "@/components/admin/Crud";

export default function BannersClient() {
  return (
    <Crud
      title="Banners"
      subtitle="Home page slider images and promo popup offers."
      itemName="banner"
      apiPath="/admin/banners"
      dataKey="banners"
      columns={[
        { key: "image", label: "Banner" },
        { key: "title", label: "Title" },
        { key: "link", label: "Link" },
        { key: "sortOrder", label: "Order" },
        { key: "showInPopup", label: "In Popup" },
        { key: "isActive", label: "Active" },
      ]}
      fields={[
        { key: "title", label: "Title", placeholder: "খাঁটি সরিষার তেল অফার" },
        { key: "image", label: "Image URL", required: true, placeholder: "/images/cover.jpg or https://…" },
        { key: "link", label: "Click goes to", placeholder: "/category/mustard-oil" },
        {
          key: "sortOrder",
          label: "Show order",
          type: "number",
          placeholder: "1",
          help: "Smaller number shows first.",
        },
        { key: "showInPopup", label: "Show in promo popup", type: "checkbox" },
        { key: "isActive", label: "Keep this banner active", type: "checkbox" },
      ]}
    />
  );
}
