import type { Metadata } from "next";
import DashboardClient from "./DashboardClient";

export const metadata: Metadata = {
  title: "অ্যাডমিন ড্যাশবোর্ড | Admin Dashboard",
  description: "খালেস প্রোডাক্ট অ্যাডমিন প্যানেল।",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <DashboardClient />;
}
