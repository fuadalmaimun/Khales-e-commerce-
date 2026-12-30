"use client";
import UsersManager from "@/components/admin/UsersManager";

export default function CustomersClient() {
  return (
    <UsersManager
      mode="customers"
      title="Customer Management"
      subtitle="Everyone who created a customer account in the shop. You can block a customer or make them an admin."
    />
  );
}
