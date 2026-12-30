import type { Metadata } from "next";
import UsersManager from "@/components/admin/UsersManager";

export const metadata: Metadata = {
  title: "Admin & Permissions | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <UsersManager
      mode="all"
      title="Admin & Permissions"
      subtitle="All accounts in the shop. Make someone an admin, remove admin access, or block an account."
    />
  );
}
