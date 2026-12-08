import { useEffect, useRef } from "react";
import type { MomentsVideo } from "@/lib/momentsVideos";

/** Lecteur vertical des cartes Moments : vidéo entière, muette par défaut, lue seulement à l'écran. */
let current: HTMLVideoElement | null = null;

export default function MomentsCardPlayer({ video, paused, muted }: { video?: MomentsVideo; paused: boolean; muted: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.muted = muted;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !paused) {
        if (current && current !== el) current.pause();
        current = el;
        el.play().catch(() => undefined);
      } else { el.pause(); if (current === el) current = null; }
    }, { threshold: 0.75 });
    io.observe(el);
    return () => io.disconnect();
  }, [paused, muted, video?.url]);
  if (!video) return null;
  return (
    <figure className="hero-premium-lower-card flex flex-col overflow-hidden rounded-[1.2rem] border border-white/15 bg-[rgba(255,255,255,0.06)] backdrop-blur-md shadow-[0_16px_34px_-18px_rgba(0,0,0,0.6)]" data-testid="moments-card-player">
      <div className="aspect-[3/4] w-full overflow-hidden bg-black">
        <video ref={ref} onPlay={(e) => { if (current && current !== e.currentTarget) current.pause(); current = e.currentTarget; }} src={video.url} poster={video.poster} muted loop playsInline preload="metadata" className="h-full w-full object-cover" aria-label={video.name} />
      </div>
      <figcaption className="hero-premium-lower-copy">
        <p className="hero-premium-lower-title line-clamp-3 text-[10px] leading-tight text-white">{video.name}</p>
      </figcaption>
    </figure>
  );
}
