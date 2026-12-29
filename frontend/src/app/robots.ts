import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/data";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/cart", "/checkout", "/profile", "/my-orders", "/login", "/register", "/order-success"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
