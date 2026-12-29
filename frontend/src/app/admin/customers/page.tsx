import type { Metadata } from "next";
import CustomersClient from "./CustomersClient";

export const metadata: Metadata = {
  title: "ক্রেতা তালিকা | Admin Customers",
  description: "খালেস প্রোডাক্ট অ্যাডমিন প্যানেল।",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CustomersClient />;
}
