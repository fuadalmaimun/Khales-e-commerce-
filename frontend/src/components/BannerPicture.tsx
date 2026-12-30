import type { Banner } from "@/lib/types";

// Responsive banner image (Fuad 30 Dec spec):
// - object-fit: contain — text/logo/product never crops, never stretches
// - separate optional tablet/mobile uploads, fallback to main image
// Parent box sets the shared aspect ratio (2/1) + 16px radius + white bg.
export default function BannerPicture({
  banner, alt, loading = "lazy", fetchPriority = "auto", className = "",
}: {
  banner: Pick<Banner, "image" | "imageTablet" | "imageMobile">;
  alt: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "auto";
  className?: string;
}) {
  return (
    <picture className={`block w-full h-full ${className}`}>
      {banner.imageMobile && <source media="(max-width: 640px)" srcSet={banner.imageMobile} />}
      {banner.imageTablet && <source media="(max-width: 1024px)" srcSet={banner.imageTablet} />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={banner.image} alt={alt} draggable={false} loading={loading}
        fetchPriority={fetchPriority} decoding="async"
        className="block w-full h-full object-contain object-center pointer-events-none" />
    </picture>
  );
}
