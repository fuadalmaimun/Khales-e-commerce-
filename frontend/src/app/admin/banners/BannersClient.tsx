"use client";
import Crud from "@/components/admin/Crud";

export default function BannersClient() {
  return (
    <Crud
      title="Ads / Banners"
      subtitle="Control every ad place: hero slider, promo popup and wide offer banner. Upload image, set link, order and on/off."
      itemName="banner"
      apiPath="/admin/banners"
      dataKey="banners"
      columns={[
        { key: "image", label: "Banner" },
        { key: "title", label: "Title" },
        { key: "placement", label: "Placement" },
        { key: "link", label: "Link" },
        { key: "sortOrder", label: "Order" },
        { key: "showInPopup", label: "In Popup" },
        { key: "isActive", label: "Active" },
      ]}
      fields={[
        { key: "title", label: "Title / text", placeholder: "খাঁটি সরিষার তেল অফার" },
        {
          key: "placement",
          label: "Where will this ad show?",
          type: "select",
          required: true,
          options: [
            { value: "hero", label: "Hero left slider (changing)" },
            { value: "hero-right", label: "Hero right static image (does not change)" },
            { value: "popup", label: "Promo popup" },
            { value: "wide", label: "Wide offer banner (home middle)" },
          ],
          help: "Hero = home top slider. Popup = offer popup on entry. Wide = big banner in the middle of home page.",
        },
        { key: "image", label: "Banner image", type: "image", required: true },
        { key: "link", label: "Click goes to", placeholder: "/category/mustard-oil" },
        {
          key: "sortOrder",
          label: "Show order",
          type: "number",
          placeholder: "1",
          help: "Smaller number shows first.",
        },
        { key: "showInPopup", label: "Also show in promo popup", type: "checkbox" },
        { key: "isActive", label: "Keep this banner active", type: "checkbox" },
      ]}
    />
  );
}
