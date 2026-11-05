import { useEffect, useRef, useState } from 'react';
import { getMixedBackgroundScenes, nextBackgroundScene } from '@/lib/generatedBackgroundScenes';
import { registerSiteVideo, SOUND_PRIORITY } from '@/lib/siteSound';

/** Two decoders only: retain the ended frame until the next clip is playing. */
export function GeneratedBackgroundSlideshow({ suspended }: { suspended: boolean }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([null, null]);
  const [scenes] = useState(getMixedBackgroundScenes);
  const [slots, setSlots] = useState([0, 1]);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [fading, setFading] = useState(false);
  const transitionTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const video = refs.current[active];
    if (!video) return;
    return registerSiteVideo(video, SOUND_PRIORITY.background);
  }, [active, slots]);

  useEffect(() => {
    const refresh = () => {
      refs.current.forEach((video, slot) => {
        if (!video) return;
        if (slot !== active) video.muted = true;
        if (suspended || document.hidden || (slot !== active && slot !== pending)) video.pause();
        else if (!video.ended) void video.play().catch(() => {});
      });
    };
    refresh();
    const timer = window.setInterval(refresh, 3000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pointerdown', refresh, { passive: true });
    window.addEventListener('keydown', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pointerdown', refresh);
      window.removeEventListener('keydown', refresh);
      refs.current.forEach(video => video?.pause());
    };
  }, [suspended, active, pending, slots]);

  useEffect(() => () => { clearTimeout(transitionTimer.current); }, []);

  const advance = (slot: number) => {
    if (slot !== active || pending !== null || suspended || document.hidden) return;
    const nextSlot = 1 - active;
    setPending(nextSlot);
    const next = refs.current[nextSlot];
    if (next) {
      next.currentTime = 0;
      void next.play().catch(() => {});
    }
  };

  const reveal = (slot: number) => {
    if (slot !== pending || fading) return;
    setFading(true);
    clearTimeout(transitionTimer.current);
    transitionTimer.current = setTimeout(() => {
      refs.current[active]?.pause();
      setSlots(current => {
        const updated = [...current];
        updated[active] = nextBackgroundScene(current[slot]);
        return updated;
      });
      setActive(slot);
      setPending(null);
      setFading(false);
    }, 800);
  };

  return <div className="generated-background-slideshow" data-testid="generated-background-slideshow">
    {slots.map((sceneIndex, slot) => {
      const scene = scenes[sceneIndex];
      if (!scene) return null;
      return <video key={`${slot}-${scene.id}`} ref={video => { refs.current[slot] = video; }}
        poster={scene.poster} muted playsInline preload="auto"
        autoPlay={!suspended && slot === active}
        className="generated-background-scene"
        data-visible={slot === active || (slot === pending && fading)}
        data-incoming={slot === pending}
        data-current={slot === active} data-scene={scene.id}
        data-testid={slot === active ? 'animated-full-background' : 'next-full-background'}
        onCanPlay={() => {
          if (!suspended && !document.hidden && (slot === active || slot === pending)) {
            void refs.current[slot]?.play().catch(() => {});
          }
        }}
        onPlaying={() => reveal(slot)} onEnded={() => advance(slot)}
        onError={() => {
          if (slot === active) advance(slot);
          else if (slot === pending) {
            setSlots(current => current.map((index, i) => i === slot ? nextBackgroundScene(index) : index));
          }
        }}
        controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback
        data-protected-media aria-hidden="true">
        <source src={scene.url} type="video/mp4" />
      </video>;
    })}
  </div>;
}