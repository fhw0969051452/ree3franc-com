import { useEffect, useRef, useState } from 'react';
import { nextBackgroundScene } from '@/lib/generatedBackgroundScenes';
import { BACKGROUND_SLIDESHOW_EVENT, loadBackgroundSlideshowConfig } from '@/lib/backgroundSlideshowConfig';
import { getSelectedBackgroundScenes, VIDEO_SELECTION_EVENT } from '@/lib/backgroundVideoSelection';
import { registerSiteVideo, SOUND_PRIORITY } from '@/lib/siteSound';

const FADE_MS = 800;
/** Allow only the rounding of the final video frame, never an early transition. */
const END_FRAME_TOLERANCE_S = 0.05;
const hasFinished = (video: HTMLVideoElement) => video.ended &&
  Number.isFinite(video.duration) && video.duration > 0 &&
  video.currentTime >= video.duration - END_FRAME_TOLERANCE_S;

/**
 * Two decoders only. Each clip plays to its very last frame; the next clip then fades in
 * on its first frame (still paused) and only starts once fully visible, so no second of
 * either clip is hidden by the transition.
 */
export function GeneratedBackgroundSlideshow({ suspended, locale = 'fr' }: { suspended: boolean; locale?: string }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([null, null]);
  const [scenes, setScenes] = useState(() => getSelectedBackgroundScenes(locale));
  const [slots, setSlots] = useState(() => [0, scenes.length > 1 ? 1 : 0]);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [fading, setFading] = useState(false);
  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;
  const listChanged = useRef(false);
  const total = scenes.length;

  // The admin-managed list (added, sorted or removed clips) is shared with every visitor.
  useEffect(() => {
    const onChange = () => {
      listChanged.current = true;
      if (total === 0) {
        const next = getSelectedBackgroundScenes(locale);
        setScenes(next);
        setSlots([0, next.length > 1 ? 1 : 0]);
        listChanged.current = false;
      }
    };
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, onChange);
    window.addEventListener(VIDEO_SELECTION_EVENT, onChange);
    void loadBackgroundSlideshowConfig();
    return () => { window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, onChange); window.removeEventListener(VIDEO_SELECTION_EVENT, onChange); };
  }, [locale, total]);
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    if (total === 0) {
      const next = getSelectedBackgroundScenes(locale);
      setScenes(next);
      setSlots([0, next.length > 1 ? 1 : 0]);
    } else listChanged.current = true;
  }, [locale, total]);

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
        else if (video.ended && pending === null) handleEnded(slot);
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
      const incomingScene = scenes[slots[slot]];
      if (listChanged.current && incomingScene) {
        const configured = getSelectedBackgroundScenes(locale);
        // A just-starting clip must survive even if an admin removed it during the fade.
        const next = configured.some(scene => scene.id === incomingScene.id)
          ? configured : [incomingScene, ...configured];
        const position = next.findIndex(scene => scene.id === incomingScene.id);
        setScenes(next);
        setSlots(current => current.map((_, index) => index === slot ? position : nextBackgroundScene(position, next.length)));
        listChanged.current = false;
      } else if (slots[slot] === total - 1 && incomingScene) {
        // Renew only after a full cycle; the last incoming clip keeps its decoded frames.
        const next = getSelectedBackgroundScenes(locale, true);
        const position = next.findIndex(scene => scene.id === incomingScene.id);
        if (position >= 0) {
          setScenes(next);
          setSlots(current => current.map((_, index) => index === slot ? position : 0));
        }
      } else {
        setSlots(current => {
          const updated = [...current];
          updated[outgoing] = nextBackgroundScene(current[slot], total);
          return updated;
        });
      }
      setActive(slot);
      setPending(null);
      setFading(false);
      recovery.current = null;
      const incoming = refs.current[slot];
      if (incoming && !suspendedRef.current && !document.hidden) void incoming.play().catch(() => {});
    }, FADE_MS);
  };

  const advance = (slot: number) => {
    if (slot !== active || pending !== null || suspended || document.hidden) return;
    const outgoing = refs.current[slot];
    if (!outgoing || !hasFinished(outgoing)) return;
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
    if (!hasFinished(video)) {
      // Stopped short of the real end: resume instead of skipping the remaining seconds.
      if (slot === active && !suspended && !document.hidden) void video.play().catch(() => {});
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
          if (!suspendedRef.current && !document.hidden) void video.play().catch(() => {});
        }, { once: true });
        return;
      }
      // Never skip an unfinished clip after a second decoding/network failure.
      video.pause();
    } else if (slot === pending) {
      setPending(null);
      setSlots(current => current.map((index, i) => i === slot ? nextBackgroundScene(index, total) : index));
    }
  };

  // Phones/tablets: vertical "Short" framing by default; a double tap on an empty spot toggles it.
  const [shortFormat, setShortFormat] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (!window.matchMedia('(pointer: coarse)').matches) return false;
    return localStorage.getItem('slideshow-short-format') !== 'off';
  });
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    let last = 0;
    const onUp = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest('a,button,input,textarea,select,label,[role="button"],[role="dialog"],video[controls],iframe,[contenteditable="true"]')) { last = 0; return; }
      const now = event.timeStamp;
      if (now - last < 320) {
        last = 0;
        setShortFormat(value => { localStorage.setItem('slideshow-short-format', value ? 'off' : 'on'); return !value; });
      } else last = now;
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  return <div className="generated-background-slideshow" data-testid="generated-background-slideshow" data-short-format={shortFormat}>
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
