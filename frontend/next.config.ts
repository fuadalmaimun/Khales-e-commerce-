import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Serve images directly: Vercel image optimization quota returns 402,
    // which broke logo/banner/product images on production.
    unoptimized: true,
    remotePatterns: [{ protocol: "https", hostname: "**" }, { protocol: "http", hostname: "**" }],
  },
};

export default nextConfig;
