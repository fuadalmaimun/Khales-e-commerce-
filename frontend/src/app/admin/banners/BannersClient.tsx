"use client";
import Crud from "@/components/admin/Crud";

export default function BannersClient() {
  return (
    <Crud
      title="Ads / Banners"
      subtitle="Add banner: tick where it shows (one or many places), upload image, click Add banner — it goes live at once."
      itemName="banner"
      apiPath="/admin/banners"
      dataKey="banners"
      columns={[
        { key: "image", label: "Banner" },
        { key: "title", label: "Title" },
        { key: "placements", label: "Shows in" },
        { key: "size", label: "Size" },
        { key: "link", label: "Link" },
        { key: "sortOrder", label: "Order" },
        { key: "isActive", label: "Active" },
      ]}
      fields={[
        { key: "title", label: "Title / text", placeholder: "খাঁটি সরিষার তেল অফার" },
        {
          key: "placements",
          label: "Where will this ad show? (tick one or many)",
          type: "multicheck",
          required: true,
          defaultValue: ["hero"],
          options: [
            { value: "hero", label: "Hero left slider (changing)" },
            { value: "hero-right", label: "Hero right static image (does not change)" },
            { value: "popup", label: "Promo popup" },
            { value: "wide", label: "Wide offer banner (home middle)" },
          ],
          help: "Same banner can show in many places at once — tick all you want.",
        },
        { key: "image", label: "Banner image (desktop)", type: "image", required: true, help: "Best size 1600x800 (2:1) for every place. Full banner shows — text/logo never crops." },
        { key: "imageTablet", label: "Tablet image (optional)", type: "image", help: "Best 1400x700 (2:1). Empty = desktop image shows on tablet." },
        { key: "imageMobile", label: "Mobile image (optional)", type: "image", help: "Best 1200x600 (2:1), big text. Empty = desktop image shows on mobile, still full, never cut." },
        {
          key: "size",
          label: "Banner size",
          type: "select",
          options: [
            { value: "", label: "Auto (Hero = Large, Wide = Medium)" },
            { value: "small", label: "Small" },
            { value: "medium", label: "Medium" },
            { value: "large", label: "Large" },
          ],
          help: "Hero Large = taller/bigger. Wide Medium = smaller than full width. Applies wherever this banner shows.",
        },
        {
          key: "aspect",
          label: "Banner shape (aspect ratio)",
          type: "select",
          options: [
            { value: "", label: "Auto (by size)" },
            { value: "21:9", label: "21:9 — very wide / short" },
            { value: "2:1", label: "2:1 — wide (1600x800)" },
            { value: "16:9", label: "16:9 (1600x900)" },
            { value: "16:10", label: "16:10 — taller (1600x1000)" },
            { value: "3:2", label: "3:2 (1500x1000)" },
            { value: "4:3", label: "4:3 (1600x1200)" },
            { value: "1:1", label: "1:1 — square (1200x1200)" },
          ],
          help: "Full banner always shows (contain) — text/logo never crops, any shape.",
        },
        {
          key: "widthPercent",
          label: "Width % (optional)",
          type: "number",
          placeholder: "Auto",
          help: "50-100. Empty = auto by size. Example: 80 = banner takes 80% width, centred.",
        },
        { key: "link", label: "Click goes to", placeholder: "/category/mustard-oil" },
        {
          key: "sortOrder",
          label: "Show order",
          type: "number",
          placeholder: "1",
          help: "Smaller number shows first.",
        },
        { key: "isActive", label: "Keep this banner active", type: "checkbox" },
      ]}
    />
  );
}
