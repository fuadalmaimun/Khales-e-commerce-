import type { Metadata } from "next";
import ProductsClient from "./ProductsClient";

export const metadata: Metadata = {
  title: "পণ্য ব্যবস্থাপনা | Admin Products",
  description: "খালেস প্রোডাক্ট অ্যাডমিন প্যানেল।",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ProductsClient />;
}
