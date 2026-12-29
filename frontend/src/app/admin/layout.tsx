import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminGuard from "@/components/AdminGuard";

export const metadata: Metadata = {
  title: "Admin Panel | Khales Product",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
