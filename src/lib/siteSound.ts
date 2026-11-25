import { useCallback, useEffect, useRef, useState } from "react";

// Son des vidéos de fond et des bannières : coupé par défaut, le visiteur l'allume d'un clic.
// Une seule vidéo est audible à la fois (la plus prioritaire). Si le navigateur refuse le son
// avant toute interaction, la vidéo reste muette puis le son démarre au premier geste.
export const SITE_SOUND_EVENT = "central:site-sound";
export const SOUND_PRIORITY = { ribbon: 1, floatingBanner: 2, foregroundBanner: 3, background: 4 } as const;

const KEY = "central:site-sound:v1";

type Entry = { video: HTMLVideoElement; priority: number };
const entries = new Set<Entry>();
let blocked = false;
let gesture = typeof navigator !== "undefined" && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive === true;

const emit = () => window.dispatchEvent(new Event(SITE_SOUND_EVENT));

export const getSiteSoundEnabled = (): boolean => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export const isSiteSoundBlocked = () => blocked;

const activated = () => gesture || (typeof navigator !== "undefined" && (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive === true);

// Exclusion : dès qu'un lecteur de bande-annonce (iframe YouTube/Vimeo/Dailymotion ou <video>
// non inscrit, non muet) joue, le diaporama et les bannières se taisent.
const TRAILER_IFRAME = /(youtube(-nocookie)?\.com\/embed|player\.vimeo\.com|dailymotion\.com\/embed)/i;
export const isTrailerFrame = (src: string | null | undefined) => !!src && TRAILER_IFRAME.test(src);
let trailerFrames = false;
const externalVideos = new Set<HTMLMediaElement>();
const isRegistered = (el: Element) => [...entries].some((e) => e.video === el);
export const isExternalTrailerPlaying = () => {
  externalVideos.forEach((v) => { if (!v.isConnected || v.paused || v.ended || v.muted) externalVideos.delete(v); });
  return trailerFrames || externalVideos.size > 0;
};

const refresh = () => {
  const enabled = getSiteSoundEnabled() && !isExternalTrailerPlaying();
  const live = [...entries].filter((e) => e.video.isConnected && !e.video.paused && !e.video.ended);
  const winner = live.reduce<Entry | null>((best, e) => (!best || e.priority > best.priority ? e : best), null);
  const allowed = activated();
  entries.forEach((entry) => {
    const { video } = entry;
    if (!enabled || entry !== winner) {
      if (!video.muted) video.muted = true;
      return;
    }
    // Sans geste préalable le navigateur refuse le son : la vidéo reste muette jusqu'au premier geste.
    if (!video.muted || !allowed) return;
    video.volume = 1;
    video.muted = false;
    void video.play().catch(() => {
      video.muted = true;
      void video.play().catch(() => undefined);
    });
  });
  const nextBlocked = enabled && !!winner && !allowed;
  if (nextBlocked !== blocked) {
    blocked = nextBlocked;
    emit();
  }
};

export const setSiteSoundEnabled = (enabled: boolean) => {
  try {
    localStorage.setItem(KEY, enabled ? "1" : "0");
  } catch {
    /* stockage optionnel : le réglage vaut pour la session */
  }
  // Appelé depuis un clic : le geste de l'utilisateur autorise la lecture du son.
  if (enabled) gesture = true;
  refresh();
  emit();
};

/** Le geste de l'utilisateur lève le blocage du navigateur et déclenche le son en attente. */
export const unlockSiteSound = () => {
  gesture = true;
  refresh();
  emit();
};

export const registerSiteVideo = (video: HTMLVideoElement, priority: number) => {
  const entry: Entry = { video, priority };
  entries.add(entry);
  const onChange = () => refresh();
  const events = ["playing", "pause", "ended", "emptied"] as const;
  events.forEach((name) => video.addEventListener(name, onChange));
  refresh();
  emit();
  return () => {
    events.forEach((name) => video.removeEventListener(name, onChange));
    entries.delete(entry);
    refresh();
    emit();
  };
};

if (typeof window !== "undefined" && typeof document !== "undefined") {
  const scan = () => {
    const next = [...document.querySelectorAll("iframe")].some((f) => isTrailerFrame(f.getAttribute("src")));
    if (next !== trailerFrames) { trailerFrames = next; refresh(); }
  };
  const onMedia = (event: Event) => {
    const el = event.target as HTMLMediaElement | null;
    if (!el || !(el instanceof HTMLMediaElement) || isRegistered(el)) return;
    if (event.type === "play" || event.type === "playing" || event.type === "volumechange") {
      if (!el.paused && !el.muted) externalVideos.add(el); else externalVideos.delete(el);
    } else externalVideos.delete(el);
    refresh();
  };
  ["play", "playing", "pause", "ended", "volumechange", "emptied"].forEach((n) => document.addEventListener(n, onMedia, true));
  const start = () => {
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start, { once: true });
}

if (typeof window !== "undefined") {
  const onFirstGesture = (event: Event) => {
    // Le bouton de son gère lui-même son premier appui.
    if ((event.target as Element | null)?.closest?.("[data-site-sound-toggle]")) return;
    ["pointerdown", "keydown", "touchstart"].forEach((name) => window.removeEventListener(name, onFirstGesture));
    unlockSiteSound();
  };
  if (!gesture) ["pointerdown", "keydown", "touchstart"].forEach((name) => window.addEventListener(name, onFirstGesture));
}

/** Branche une balise <video> sur le réglage de son du site. */
export function useSiteVideoRef(priority?: number, onElement?: (el: HTMLVideoElement | null) => void) {
  const cleanup = useRef<(() => void) | undefined>();
  const handler = useRef(onElement);
  handler.current = onElement;
  return useCallback((el: HTMLVideoElement | null) => {
    cleanup.current?.();
    cleanup.current = el && priority ? registerSiteVideo(el, priority) : undefined;
    handler.current?.(el);
  }, [priority]);
}

export function useSiteSound() {
  const read = () => ({ enabled: getSiteSoundEnabled(), blocked: isSiteSoundBlocked(), available: entries.size > 0 });
  const [state, setState] = useState(read);
  useEffect(() => {
    const sync = () => setState(read());
    window.addEventListener(SITE_SOUND_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SITE_SOUND_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}
