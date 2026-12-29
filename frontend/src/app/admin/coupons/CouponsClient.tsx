"use client";
import Crud from "@/components/admin/Crud";

// Field keys match the backend Coupon model (type / value /
// firstOrderOnly) so create + edit really save to the database.
export default function CouponsClient() {
  return (
    <Crud
      title="Coupons"
      subtitle="Discount codes customers can use at checkout."
      itemName="coupon"
      apiPath="/admin/coupons"
      dataKey="coupons"
      columns={[
        { key: "code", label: "Code" },
        { key: "type", label: "Type" },
        { key: "value", label: "Discount" },
        { key: "minOrder", label: "Min. Order (৳)" },
        { key: "firstOrderOnly", label: "First Order Only" },
        { key: "isActive", label: "Active" },
      ]}
      fields={[
        { key: "code", label: "Coupon code", required: true, placeholder: "WELCOME50" },
        {
          key: "type",
          label: "Discount type",
          type: "select",
          required: true,
          options: [
            { value: "percent", label: "Percent (%)" },
            { value: "fixed", label: "Fixed amount (৳)" },
          ],
        },
        {
          key: "value",
          label: "Discount amount",
          type: "number",
          required: true,
          help: "Percent type: write 10 for 10% off. Fixed type: write the taka amount.",
        },
        { key: "minOrder", label: "Minimum order (৳)", type: "number" },
        { key: "firstOrderOnly", label: "Only for a customer's first order", type: "checkbox" },
        { key: "isActive", label: "Keep this coupon active", type: "checkbox" },
      ]}
    />
  );
}
