import { useCallback, useEffect, useRef, useState } from "react";
import {
  BANNER_MEDIA_EVENT,
  getBannerMediaState,
  loadBannerMedia,
  resolveBannerMediaUrl,
  type BannerMedia,
} from "@/lib/footerBannerMedia";
import {
  DEFAULT_BACKGROUND_VIDEO_ID,
  getBackgroundVideoSequence,
} from "@/lib/backgroundVideos";
import { LOGIN_BRAND_POSTER_URL, LOGIN_BRAND_VIDEO_URL } from "@/lib/loginMedia";
import { useLocale } from "@/contexts/LocaleContext";

type Clip = { id: string; url: string; poster?: string };

const CONNECTION_BACKGROUND_CLIPS: Clip[] = [
  {
    id: "connexion-brand-v2",
    url: LOGIN_BRAND_VIDEO_URL,
    poster: LOGIN_BRAND_POSTER_URL,
  },
];

const REPLACED_CONNECTION_MEDIA = new Set([
  "banner-connexion-background-v1",
  "banner-connexion-background-v2",
  "/media/connexion/connexion-background-v1.mp4",
  "/media/connexion/connexion-background-v2.mp4",
]);

const isReplacedConnectionVideo = (id: string, url?: string) => (
  REPLACED_CONNECTION_MEDIA.has(id) || (!!url && REPLACED_CONNECTION_MEDIA.has(url))
);

const shuffle = <T,>(items: T[]) => {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
};

const collectCandidates = (locale: string): BannerMedia[] => {
  const bannerVideos = getBannerMediaState().items.filter(item => (
    item.kind === "video" && !isReplacedConnectionVideo(item.id, item.url)
  ));
  const slideshowVideos = getBackgroundVideoSequence(DEFAULT_BACKGROUND_VIDEO_ID, locale)
    .filter(item => item.mediaType !== "image" && !isReplacedConnectionVideo(item.id, item.url))
    .map(item => ({ id: item.id, name: item.label, kind: "video" as const, url: item.url }));
  const seen = new Set<string>();
  return [...bannerVideos, ...slideshowVideos].filter(item => {
    const key = item.url ?? ("path" in item ? item.path : undefined);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const selectTenClips = async (locale: string): Promise<Clip[]> => {
  const candidates = shuffle(collectCandidates(locale));
  const selected: Clip[] = [];
  for (let index = 0; index < candidates.length && selected.length < 10; index += 10) {
    const batch = await Promise.all(candidates.slice(index, index + 10).map(async media => {
      const url = await resolveBannerMediaUrl(media);
      return url ? { id: media.id, url } : null;
    }));
    selected.push(...batch.filter((clip): clip is Clip => clip !== null).slice(0, 10 - selected.length));
  }
  return selected;
};

/** Fond muet : dix vidéos du site, puis les deux clips dédiés à la page de connexion. */
export function ConnectionBackgroundSlideshow() {
  const { locale } = useLocale();
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([null, null]);
  const slotsRef = useRef<[number, number]>([0, 1]);
  const activeRef = useRef(0);
  const pendingRef = useRef<number | null>(null);
  const visibleRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const clipsRef = useRef<Clip[]>([]);
  const failedClipsRef = useRef(new Set<string>());
  const [clips, setClips] = useState<Clip[]>([]);
  const [slots, setSlots] = useState<[number, number]>([0, 1]);
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState<number | null>(null);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    let alive = true;
    let applied = false;
    const refresh = () => {
      void selectTenClips(locale).then(selected => {
        const next = [...CONNECTION_BACKGROUND_CLIPS, ...selected];
        if (!alive || !next.length || applied) return;
        applied = true;
        clearTimeout(timerRef.current);
        failedClipsRef.current.clear();
        clipsRef.current = next;
        slotsRef.current = [0, next.length > 1 ? 1 : 0];
        activeRef.current = 0;
        pendingRef.current = null;
        setClips(next);
        setSlots([0, next.length > 1 ? 1 : 0]);
        setActive(0);
        setPending(null);
        setFading(false);
      });
    };
    // Later media updates only fill an empty background: a clip already on screen is never
    // reshuffled and replaced, which made the page flash several times while opening.
    const onMediaChange = () => { if (!applied) refresh(); };
    window.addEventListener(BANNER_MEDIA_EVENT, onMediaChange);
    refresh();
    void loadBannerMedia();
    const videos = videoRefs.current;
    return () => {
      alive = false;
      clearTimeout(timerRef.current);
      window.removeEventListener(BANNER_MEDIA_EVENT, onMediaChange);
      videos.forEach(video => video?.pause());
    };
  }, [locale]);

  const tryPlay = useCallback(() => {
    if (!visibleRef.current || document.hidden) return;
    [activeRef.current, pendingRef.current].forEach(slot => {
      if (slot === null) return;
      const video = videoRefs.current[slot];
      if (!video) return;
      video.muted = true;
      if (video.paused && !video.ended) void video.play().catch(() => {});
    });
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      if (entry.isIntersecting) tryPlay();
      else videoRefs.current.forEach(video => video?.pause());
    });
    observer.observe(root);
    const resume = () => tryPlay();
    const visibility = () => {
      if (document.hidden) videoRefs.current.forEach(video => video?.pause());
      else tryPlay();
    };
    window.addEventListener("pointerdown", resume, { passive: true });
    window.addEventListener("keydown", resume);
    document.addEventListener("visibilitychange", visibility);
    const watchdog = window.setInterval(tryPlay, 3000);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      document.removeEventListener("visibilitychange", visibility);
      window.clearInterval(watchdog);
    };
  }, [tryPlay]);

  useEffect(() => {
    tryPlay();
  }, [clips, slots, active, pending, tryPlay]);

  const advance = useCallback((slot: number) => {
    if (slot !== activeRef.current || pendingRef.current !== null || clipsRef.current.length < 2 || !visibleRef.current || document.hidden) return;
    const nextSlot = 1 - slot;
    pendingRef.current = nextSlot;
    setPending(nextSlot);
    const next = videoRefs.current[nextSlot];
    if (next) {
      next.currentTime = 0;
      next.muted = true;
      void next.play().catch(() => {});
    }
  }, []);

  const reveal = useCallback((slot: number) => {
    if (slot !== pendingRef.current || slot === activeRef.current) return;
    setFading(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const outgoing = activeRef.current;
      const incomingClip = slotsRef.current[slot];
      videoRefs.current[outgoing]?.pause();
      const nextClip = (incomingClip + 1) % clipsRef.current.length;
      const nextSlots: [number, number] = [...slotsRef.current];
      nextSlots[outgoing] = nextClip;
      slotsRef.current = nextSlots;
      activeRef.current = slot;
      pendingRef.current = null;
      setSlots(nextSlots);
      setActive(slot);
      setPending(null);
      setFading(false);
    }, 850);
  }, []);

  const skipFailedIncoming = useCallback((slot: number) => {
    if (slot !== pendingRef.current) return;
    const failedIndex = slotsRef.current[slot];
    const failedClip = clipsRef.current[failedIndex];
    if (failedClip) failedClipsRef.current.add(failedClip.id);
    if (failedClipsRef.current.size >= clipsRef.current.length) {
      clipsRef.current = [];
      setClips([]);
      pendingRef.current = null;
      setPending(null);
      return;
    }
    let nextIndex = (failedIndex + 1) % clipsRef.current.length;
    while (failedClipsRef.current.has(clipsRef.current[nextIndex]?.id)) {
      nextIndex = (nextIndex + 1) % clipsRef.current.length;
    }
    const nextSlots: [number, number] = [...slotsRef.current];
    nextSlots[slot] = nextIndex;
    slotsRef.current = nextSlots;
    setSlots(nextSlots);
  }, []);

  if (!clips.length) return <div ref={rootRef} className="connection-video-background connection-video-background--fallback" aria-hidden="true" />;

  return (
    <div ref={rootRef} className="connection-video-background" aria-hidden="true" data-testid="connection-video-background">
      {slots.map((clipIndex, slot) => {
        const clip = clips[clipIndex];
        if (!clip) return null;
        const current = slot === active;
        const incoming = slot === pending;
        return (
          <video
            key={`${slot}-${clip.id}`}
            ref={video => { videoRefs.current[slot] = video; }}
            src={clip.url}
            poster={clip.poster}
            className="connection-background-video"
            data-visible={current || (incoming && fading)}
            data-current={current}
            data-brand-video={clip.id === "connexion-brand-v2" ? "true" : undefined}
            muted
            playsInline
            preload="auto"
            autoPlay={current}
            onCanPlay={tryPlay}
            onPlaying={() => reveal(slot)}
            onEnded={() => advance(slot)}
            onError={() => {
              if (slot === activeRef.current) advance(slot);
              else skipFailedIncoming(slot);
            }}
            controlsList="nodownload noremoteplayback"
            disablePictureInPicture
            disableRemotePlayback
            data-protected-media
          />
        );
      })}
      <div className="connection-video-shade" />
    </div>
  );
}
