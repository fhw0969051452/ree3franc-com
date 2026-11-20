import { useEffect, useRef, useState } from 'react';
import { nextBackgroundScene } from '@/lib/generatedBackgroundScenes';
import { BACKGROUND_SLIDESHOW_EVENT, getConfiguredBackgroundScenes, loadBackgroundSlideshowConfig } from '@/lib/backgroundSlideshowConfig';
import { registerSiteVideo, SOUND_PRIORITY } from '@/lib/siteSound';

const FADE_MS = 800;
/** An `ended` event this far before the real end is a network hiccup, not the end of the clip. */
const EARLY_END_TOLERANCE_S = 0.6;

/**
 * Two decoders only. Each clip plays to its very last frame; the next clip then fades in
 * on its first frame (still paused) and only starts once fully visible, so no second of
 * either clip is hidden by the transition.
 */
export function GeneratedBackgroundSlideshow({ suspended }: { suspended: boolean }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([null, null]);
  const [scenes, setScenes] = useState(getConfiguredBackgroundScenes);
  const [slots, setSlots] = useState([0, 1]);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [fading, setFading] = useState(false);
  const [listVersion, setListVersion] = useState(0);
  const total = scenes.length;

  // The admin-managed list (added, sorted or removed clips) is shared with every visitor.
  useEffect(() => {
    const onChange = () => setListVersion(v => v + 1);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, onChange);
    void loadBackgroundSlideshowConfig();
    return () => window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, onChange);
  }, []);

  // Apply a new list between clips only, keeping the clip on screen where it is.
  useEffect(() => {
    if (listVersion === 0 || pending !== null || fading) return;
    const next = getConfiguredBackgroundScenes();
    if (next.map(s => s.id).join('|') === scenes.map(s => s.id).join('|')) return;
    const playingId = scenes[slots[active]]?.id;
    const position = Math.max(0, next.findIndex(scene => scene.id === playingId));
    setScenes(next);
    if (!next.length) return;
    setSlots(current => {
      const updated = [...current];
      updated[active] = position;
      updated[1 - active] = nextBackgroundScene(position, next.length);
      return updated;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listVersion, pending, fading]);
  const transitionTimer = useRef<ReturnType<typeof setTimeout>>();
  const recovery = useRef<{ scene: string; time: number } | null>(null);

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
        // Only the visible clip runs; the incoming one waits on its first frame.
        if (suspended || document.hidden || slot !== active) video.pause();
        else if (!video.ended && pending === null) void video.play().catch(() => {});
        // Finished clip whose successor failed to load: try the next one.
        else if (video.ended && pending === null) advance(slot);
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
    };
  }, [suspended, active, pending, slots]);

  useEffect(() => () => {
    clearTimeout(transitionTimer.current);
    refs.current.forEach(video => video?.pause());
  }, []);

  const startFade = (slot: number) => {
    if (fading) return;
    setFading(true);
    clearTimeout(transitionTimer.current);
    transitionTimer.current = setTimeout(() => {
      const outgoing = active;
      refs.current[outgoing]?.pause();
      setSlots(current => {
        const updated = [...current];
        updated[outgoing] = nextBackgroundScene(current[slot], total);
        return updated;
      });
      setActive(slot);
      setPending(null);
      setFading(false);
      recovery.current = null;
      const incoming = refs.current[slot];
      if (incoming && !suspended && !document.hidden) void incoming.play().catch(() => {});
    }, FADE_MS);
  };

  const advance = (slot: number) => {
    if (slot !== active || pending !== null || suspended || document.hidden) return;
    const nextSlot = 1 - active;
    const next = refs.current[nextSlot];
    setPending(nextSlot);
    if (!next) return;
    next.pause();
    if (next.currentTime !== 0) next.currentTime = 0;
    // Fade in as soon as the first frame is decoded (otherwise onLoadedData does it).
    if (next.readyState >= 2) startFade(nextSlot);
  };

  const handleEnded = (slot: number) => {
    const video = refs.current[slot];
    if (!video) return;
    const { duration, currentTime } = video;
    if (Number.isFinite(duration) && duration > 0 && currentTime < duration - EARLY_END_TOLERANCE_S) {
      // Stopped short of the real end: resume instead of skipping the remaining seconds.
      void video.play().catch(() => {});
      return;
    }
    advance(slot);
  };

  const handleError = (slot: number) => {
    const video = refs.current[slot];
    const scene = scenes[slots[slot]];
    if (slot === active && video && scene) {
      // One reload attempt at the same moment before giving up on the clip.
      if (recovery.current?.scene !== scene.id) {
        recovery.current = { scene: scene.id, time: video.currentTime || 0 };
        const resumeAt = recovery.current.time;
        video.load();
        video.addEventListener('loadedmetadata', () => {
          video.currentTime = resumeAt;
          if (!suspended && !document.hidden) void video.play().catch(() => {});
        }, { once: true });
        return;
      }
      advance(slot);
    } else if (slot === pending) {
      setPending(null);
      setSlots(current => current.map((index, i) => i === slot ? nextBackgroundScene(index, total) : index));
    }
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
          if (!suspended && !document.hidden && slot === active && pending === null && !refs.current[slot]?.ended) {
            void refs.current[slot]?.play().catch(() => {});
          }
        }}
        onLoadedData={() => { if (slot === pending) startFade(slot); }}
        onEnded={() => handleEnded(slot)}
        onError={() => handleError(slot)}
        controlsList="nodownload noremoteplayback" disablePictureInPicture disableRemotePlayback
        data-protected-media aria-hidden="true">
        <source src={scene.url} type="video/mp4" onError={() => handleError(slot)} />
      </video>;
    })}
  </div>;
}
