import type { Metadata } from "next";
import ProductsClient from "./ProductsClient";

export const metadata: Metadata = {
  title: "Products | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ProductsClient />;
}
