import type { Metadata } from "next";
import CategoriesClient from "./CategoriesClient";

export const metadata: Metadata = {
  title: "Categories | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <CategoriesClient />;
}
