"use client";
import Crud from "@/components/admin/Crud";

export default function CouponsClient() {
  return (
    <Crud
      title="🎟️ কুপন ব্যবস্থাপনা"
      apiPath="/admin/coupons"
      dataKey="coupons"
      columns={[
        { key: "code", label: "কোড" },
        { key: "discountType", label: "ধরন" },
        { key: "discountValue", label: "ছাড়" },
        { key: "minOrder", label: "সর্বনিম্ন অর্ডার" },
        { key: "isActive", label: "সক্রিয়" },
      ]}
      fields={[
        { key: "code", label: "কুপন কোড", required: true, placeholder: "WELCOME50" },
        {
          key: "discountType", label: "ছাড়ের ধরন", type: "select", required: true,
          options: [
            { value: "percent", label: "শতাংশ (%)" },
            { value: "flat", label: "নির্দিষ্ট টাকা (৳)" },
          ],
        },
        { key: "discountValue", label: "ছাড়ের পরিমাণ", type: "number", required: true },
        { key: "minOrder", label: "সর্বনিম্ন অর্ডার (৳)", type: "number" },
        { key: "expiryDate", label: "মেয়াদ শেষ (তারিখ)", placeholder: "2027-01-31" },
        { key: "isActive", label: "সক্রিয় রাখুন", type: "checkbox" },
      ]}
    />
  );
}
