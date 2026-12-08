import { useEffect, useRef, useState } from "react";
import { CrossfadeMedia } from "@/components/CrossfadeMedia";
import { SELECTION_BANNER_MEDIA } from "@/lib/selectionBannerMedia";

/** Silent, viewport-aware backdrop; only a native ended event advances the sequence. */
export function ServiceBannerBackdrop({ className, fit = "object-cover" }: { className?: string; fit?: string } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const clip = SELECTION_BANNER_MEDIA[index];
  const next = SELECTION_BANNER_MEDIA[(index + 1) % SELECTION_BANNER_MEDIA.length];

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => {
      const nearby = entries.some(entry => entry.isIntersecting);
      setVisible(nearby);
      if (nearby) setLoaded(true);
    }, { rootMargin: "150px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className ?? "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"} style={{ aspectRatio: clip.aspectRatio }} aria-hidden="true" title={clip.name} data-testid="selection-service-backdrop">
      {loaded && <CrossfadeMedia
        id={clip.id}
        src={clip.src}
        kind="video"
        poster={clip.poster}
        className={`h-full w-full ${fit}`}
        playing={visible}
        muted
        smoothFade
        preloadSrc={next.src}
        testId="selection-service-backdrop-video"
        onEnded={() => setIndex(current => (current + 1) % SELECTION_BANNER_MEDIA.length)}
      />}
    </div>
  );
}