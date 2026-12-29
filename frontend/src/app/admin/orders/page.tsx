import type { Metadata } from "next";
import OrdersClient from "./OrdersClient";

export const metadata: Metadata = {
  title: "Orders | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <OrdersClient />;
}
