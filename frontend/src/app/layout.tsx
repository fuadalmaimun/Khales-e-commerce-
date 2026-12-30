import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import CartDrawer from "@/components/CartDrawer";
import FloatingCartTab from "@/components/FloatingCartTab";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import MobileNav from "@/components/MobileNav";
import PromoPopup from "@/components/PromoPopup";
import PwaManager from "@/components/PwaManager";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SHOP, SITE_URL } from "@/lib/data";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#065f2e", width: "device-width", initialScale: 1, viewportFit: "cover" };

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  applicationName: "Khales Product",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Khales", startupImage: "/splash-1170x2532.jpg" },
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
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased pb-[4.75rem] md:pb-0">
        {/* Apply the saved language (lang/dir) before first paint so an
            English/Arabic visitor never sees a Bangla/LTR flash. The page
            is hidden only until hydration syncs React state (1.5s safety
            reveal). /admin uses its own saved language the same way. */}
        <Script id="khales-install-capture" strategy="beforeInteractive">
          {`window.__khalesInstallEvent=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__khalesInstallEvent=e;window.dispatchEvent(new Event('khales-install-ready'));});`}
        </Script>
        <Script id="khales-lang-init" strategy="beforeInteractive">
          {`(function(){try{var a=location.pathname.indexOf('/admin')===0;var l=localStorage.getItem(a?'khales_admin_lang':'khales_lang');if(l==='bn'||l==='ar'){var d=document.documentElement;d.lang=l;d.dir=l==='ar'?'rtl':'ltr';d.dataset.lang=l;d.style.visibility='hidden';setTimeout(function(){d.style.visibility=''},1500);}}catch(e){}})();`}
        </Script>
        <LanguageProvider>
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
            <PwaManager />
          </CartProvider>
        </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
