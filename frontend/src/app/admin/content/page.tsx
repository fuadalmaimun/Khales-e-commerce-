import type { Metadata } from "next";
import ContentClient from "./ContentClient";

export const metadata: Metadata = {
  title: "Website Content | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ContentClient />;
}
