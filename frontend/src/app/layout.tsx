import type { Metadata } from "next";
import type { ReactNode } from "react";
import CartDrawer from "@/components/CartDrawer";
import FloatingCartTab from "@/components/FloatingCartTab";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import MobileNav from "@/components/MobileNav";
import PromoPopup from "@/components/PromoPopup";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { SHOP, SITE_URL } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "খালেস প্রোডাক্ট | Khales Product — খাঁটি সরিষার তেল ও মসলা",
    template: "%s | খালেস প্রোডাক্ট",
  },
  description:
    "খালেস প্রোডাক্ট (Khales Product) — কাঠের ঘানিতে ভাঙানো ১০০% খাঁটি সরিষার তেল, মসলা গুঁড়া, আটা ও চালের গুঁড়া। সারাদেশে ক্যাশ অন ডেলিভারি। Pure mustard oil & spices in Bangladesh.",
  keywords: ["খাঁটি সরিষার তেল", "mustard oil Bangladesh", "খালেস প্রোডাক্ট", "Khales Product", "মসলা গুঁড়া", "কাঠের ঘানির তেল"],
  openGraph: {
    type: "website",
    locale: "bn_BD",
    siteName: "খালেস প্রোডাক্ট — Khales Product",
    title: "খালেস প্রোডাক্ট | Khales Product — খাঁটি সরিষার তেল ও মসলা",
    description: "কাঠের ঘানিতে ভাঙানো খাঁটি সরিষার তেল, মসলা গুঁড়া ও খাঁটি পণ্য। সারাদেশে ক্যাশ অন ডেলিভারি।",
    images: [{ url: "/images/cover.jpg", alt: "খালেস প্রোডাক্ট — খাঁটি সরিষার তেল" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "খালেস প্রোডাক্ট | Khales Product",
    description: "খাঁটি সরিষার তেল ও মসলা গুঁড়া — সারাদেশে ক্যাশ অন ডেলিভারি।",
    images: ["/images/cover.jpg"],
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn">
      <body className="font-sans antialiased">
        <AuthProvider>
          <CartProvider>
            <Header />
            <main>{children}</main>
            <Footer />
            <CartDrawer />
            <FloatingCartTab />
            <MobileNav />
            <WhatsAppFloat />
            <PromoPopup />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
