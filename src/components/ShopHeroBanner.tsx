import heroBannerVideo from "@/assets/shop-hero-banner.mp4.asset.json";

/** Bandeau du magasin : la vidéo fournie remplit toute la hauteur et toute la largeur. */
export const ShopHeroBanner = ({ height = 280, radius = 20 }: { height?: number; radius?: number }) => (
  <section className="container mx-auto px-3 pt-4 sm:px-4 sm:pt-8 lg:px-8" data-testid="shop-hero-banner">
    <div
      className="relative w-full overflow-hidden bg-[#10152f]"
      role="img"
      aria-label="Bandeau vidéo Central 20158"
      style={{ height, borderRadius: radius }}
    >
      <video
        key={heroBannerVideo.url}
        src={heroBannerVideo.url}
        poster="/multimarket-banner-image-01.svg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        data-testid="shop-hero-banner-video"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  </section>
);

export default ShopHeroBanner;
