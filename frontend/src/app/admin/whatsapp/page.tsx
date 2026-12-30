import type { Metadata } from "next";
import WhatsAppClient from "./WhatsAppClient";

export const metadata: Metadata = {
  title: "WhatsApp & Contact | Khales Admin",
  description: "Khales Product admin panel.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <WhatsAppClient />;
}
