import { useEffect, useState } from "react";

const BANNER_MEDIA = [
  { type: "video", src: "/multimarket-banner-motion.mp4", poster: "/multimarket-banner-image-01.svg" },
  { type: "image", src: "/multimarket-banner-image-02.svg" },
  { type: "image", src: "/multimarket-banner-image-03.svg" },
] as const;

export const ShopHeroBanner = ({ height = 280, radius = 20 }: { height?: number; radius?: number }) => {
  const [index, setIndex] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 1 : 0,
  );

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % BANNER_MEDIA.length);
    }, 7200);
    return () => window.clearInterval(timer);
  }, []);

  const current = BANNER_MEDIA[index];

  return (
    <section className="container mx-auto px-3 pt-4 sm:px-4 sm:pt-8 lg:px-8" data-testid="shop-hero-banner">
      <div
        className="relative w-full overflow-hidden bg-[#10152f]"
        role="img"
        aria-label="Visuel animé original de la marketplace Central 20158"
        style={{ height, borderRadius: radius }}
      >
        {current.type === "video" ? (
          <video
            key={current.src}
            src={current.src}
            poster={current.poster}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            disableRemotePlayback
            aria-hidden="true"
            data-testid="shop-hero-banner-video"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <img
            key={current.src}
            src={current.src}
            alt=""
            aria-hidden="true"
            data-testid="shop-hero-banner-image"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
      </div>
    </section>
  );
};

export default ShopHeroBanner;
