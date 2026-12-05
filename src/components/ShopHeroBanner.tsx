import { useEffect, useRef, useState } from "react";
import { CrossfadeMedia } from "@/components/CrossfadeMedia";
import { SHOP_BANNER_MEDIA } from "@/lib/shopBannerMedia";

/** Bandeau du magasin : la vidéo fournie remplit toute la hauteur et toute la largeur. */
export const ShopHeroBanner = ({ height = 420, radius = 20 }: { height?: number; radius?: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [index, setIndex] = useState(0);
  const clip = SHOP_BANNER_MEDIA[index];
  const next = SHOP_BANNER_MEDIA[(index + 1) % SHOP_BANNER_MEDIA.length];
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => setVisible(entries.some(entry => entry.isIntersecting)), { rootMargin: '150px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
  <section className="container mx-auto px-3 pt-4 sm:px-4 sm:pt-8 lg:px-8" data-testid="shop-hero-banner">
    <div
      ref={ref}
      className="relative w-full overflow-hidden bg-background"
      role="img"
      aria-label="Bandeau vidéo Central 20158"
      style={{ height: Math.max(420, height), borderRadius: radius }}
    >
      <CrossfadeMedia
        id={clip.id}
        src={clip.src}
        poster={clip.poster}
        kind="video"
        playing={visible}
        muted
        smoothFade
        preloadSrc={next.src}
        onEnded={() => setIndex(current => (current + 1) % SHOP_BANNER_MEDIA.length)}
        testId="shop-hero-banner-video"
        className="h-full w-full object-cover"
      />
    </div>
  </section>
  );
};

export default ShopHeroBanner;
