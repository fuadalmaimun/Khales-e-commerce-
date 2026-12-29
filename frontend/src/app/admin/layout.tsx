import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminGuard from "@/components/AdminGuard";

export const metadata: Metadata = {
  title: "অ্যাডমিন প্যানেল | Admin",
  description: "খালেস প্রোডাক্ট অ্যাডমিন প্যানেল।",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
