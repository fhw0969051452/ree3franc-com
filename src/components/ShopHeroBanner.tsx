import { useEffect, useState } from "react";

const BANNER_IMAGES = [
  "/multimarket-banner-image-01.svg",
  "/multimarket-banner-image-02.svg",
  "/multimarket-banner-image-03.svg",
] as const;

export const ShopHeroBanner = ({ height = 280, radius = 20 }: { height?: number; radius?: number }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % BANNER_IMAGES.length);
    }, 7200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="container mx-auto px-3 pt-4 sm:px-4 sm:pt-8 lg:px-8" data-testid="shop-hero-banner">
      <div
        className="relative w-full overflow-hidden bg-[#10152f]"
        role="img"
        aria-label="Visuels multimarket originaux de Central 20158"
        style={{ height, borderRadius: radius }}
      >
        <img
          key={BANNER_IMAGES[index]}
          src={BANNER_IMAGES[index]}
          alt=""
          aria-hidden="true"
          data-testid="shop-hero-banner-image"
          className="absolute inset-0 h-full w-full object-cover"
        />
      </div>
    </section>
  );
};

export default ShopHeroBanner;
