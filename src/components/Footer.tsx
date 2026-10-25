import { SOUND_PRIORITY } from "@/lib/siteSound";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, Bot, Code2, Compass, Film, Home, Mail, Music2, Newspaper, Pause, Play, ShoppingBag, SkipForward, Trophy, HeartHandshake, Upload, UserRound, Video, X } from "lucide-react";
import { BANNER_MEDIA_EVENT, countBannerVideos, getBannerMediaState, loadBannerMedia, pickMultiVideos, resolveBannerMediaUrl, stepBannerMedia, peekNextBannerMedia, type BannerMedia } from "@/lib/footerBannerMedia";
import { orderSoundtrackForVideo, startFloatingVideoTrack, type FloatingVideoTrack } from "@/lib/floatingVideoSoundtrack";
import { CrossfadeMedia } from '@/components/CrossfadeMedia';
import { useMediaPreferences } from '@/lib/premiumMediaPrefs';
import { loadSiteTheme } from "@/lib/siteAppearance";
import { useLocale } from "@/contexts/LocaleContext";
import type { UiKey } from "@/lib/uiI18n";
import { getYouTubePlaylistCopy, readYouTubePlaylistId, saveYouTubePlaylist } from "@/lib/youtubePlaylist";
import { getMusicConsentCopy, getMusicEmbedCopy, getOfficialMusicPlatform, parseOfficialMusicEmbed } from "@/lib/floatingBannerEmbed";
import { clearFloatingBannerAudio, loadFloatingBannerAudio, saveFloatingBannerAudio } from "@/lib/floatingBannerAudio";
import {
  FOOTER_BANNER_BOX_KEY,
  FOOTER_BANNER_EVENT,
  FOOTER_BANNER_SIZE_KEY,
  bannerRatioHeight,
  clampFooterBannerBox,
  getFooterBannerBox,
  isDragDismissEnabled,
  setFooterBannerBox,
  type FooterBannerBox,
} from "@/lib/footerBannerPrefs";

const FOOTER_BACKGROUND_IMAGE = "/footer-banner-background.jpg";
const FOOTER_BACKGROUND_VIDEO = "/footer-banner-background.webm";

const ALL_DESTINATIONS = [
  { to: "/", key: "central", icon: Home }, { to: "/moments", key: "moments", icon: Film },
  { to: "/cinema", key: "cinema", icon: Play }, { to: "/prochainement", key: "upcoming", icon: Play },
  { to: "/selection", key: "selection", icon: Film }, { to: "/studio-ia", key: "studio", icon: Bot },
  { to: "/monde", key: "world", icon: Compass }, { to: "/actus", key: "news", icon: Newspaper },
  { to: "/magasin", key: "shop", icon: ShoppingBag }, { to: "/nous-ecrire", key: "contact", icon: Mail },
  { to: "/connexion", key: "account", icon: UserRound },
  { to: "/podium", key: "podium", icon: Trophy }, { to: "/support", key: "support", icon: HeartHandshake },
] satisfies Array<{ to: string; key: UiKey; icon: typeof Home }>;

// Static per-rubric font colours (like platform pills), never animated.
const RUBRIC_TEXT_COLORS: Record<string, string> = {
  "/": "#4ade80", "/moments": "#f472b6", "/cinema": "#f87171", "/prochainement": "#fb923c",
  "/selection": "#a78bfa", "/studio-ia": "#22d3ee", "/monde": "#38bdf8", "/actus": "#facc15",
  "/magasin": "#34d399", "/nous-ecrire": "#e879f9", "/podium": "#fbbf24", "/support": "#f9a8d4",
};

const FOOTER_VIDEO_POSITION_KEY = "ree3franc.footer-video.position.v2";
const FOOTER_VIDEO_DISMISSED_KEY = "ree3franc.footer-video.dismissed.v1";
const FOOTER_BANNER_DEFAULT_KEY = "ree3franc.footer-banner.floating-v2";

type FooterVideoPosition = { left: number; top: number };
const RESIZE_DIRS = ["n", "s", "e", "w", "ne", "nw", "se", "sw"] as const;
type ResizeDir = (typeof RESIZE_DIRS)[number];

// Zones d'étirement : chaque bord et chaque angle du panneau se saisit à la souris ou au doigt.
const HANDLE_CLASS: Record<ResizeDir, string> = {
  n: "-top-1.5 inset-x-8 h-3 cursor-ns-resize",
  s: "-bottom-1.5 inset-x-8 h-3 cursor-ns-resize",
  w: "-left-1.5 inset-y-8 w-3 cursor-ew-resize",
  e: "-right-1.5 inset-y-8 w-3 cursor-ew-resize",
  nw: "-left-1.5 -top-1.5 h-6 w-6 cursor-nwse-resize",
  ne: "-right-1.5 -top-1.5 h-6 w-6 cursor-nesw-resize",
  sw: "-left-1.5 -bottom-1.5 h-6 w-6 cursor-nesw-resize",
  se: "-right-1.5 -bottom-1.5 h-6 w-6 cursor-nwse-resize",
};

const clampFooterVideoPosition = (position: FooterVideoPosition, box: FooterBannerBox): FooterVideoPosition => ({
  left: Math.min(Math.max(8, position.left), Math.max(8, window.innerWidth - box.width - 8)),
  top: Math.min(Math.max(8, position.top), Math.max(8, window.innerHeight - box.height - (window.innerWidth < 768 ? 100 : 8))),
});

// Course du doigt vers le bas (fraction de la hauteur) avant que le relâchement retire la bannière.
const DRAG_DISMISS_RATIO = 0.45;
const DRAG_DISMISS_ARM = 0.5;

export const Footer = () => {
  const mediaPreferences = useMediaPreferences();
  const { t, locale } = useLocale();
  const [youtubePlaylistId, setYoutubePlaylistId] = useState<string | null>(() => readYouTubePlaylistId() || null);
  const [youtubePlaylistUrl, setYoutubePlaylistUrl] = useState(() => {
    const savedId = readYouTubePlaylistId();
    return savedId ? `https://www.youtube.com/playlist?list=${savedId}` : "";
  });
  const [youtubePlayerOpen, setYoutubePlayerOpen] = useState(false);
  const [youtubePlaylistError, setYoutubePlaylistError] = useState("");
  const [musicSource, setMusicSource] = useState<"youtube" | "embed" | "local">("youtube");
  const [musicEmbedInput, setMusicEmbedInput] = useState("");
  const [musicEmbedUrl, setMusicEmbedUrl] = useState("");
  const [musicEmbedError, setMusicEmbedError] = useState("");
  const [youtubePlayerAuthorized, setYoutubePlayerAuthorized] = useState(false);
  const [pendingMusicConsent, setPendingMusicConsent] = useState<{ source: "youtube" | "embed"; provider: string; url: string } | null>(null);
  const [uploadedAudio, setUploadedAudio] = useState<{ url: string; name: string } | null>(null);
  const [uploadedAudioError, setUploadedAudioError] = useState("");
  const [isImportedAudioPlaying, setIsImportedAudioPlaying] = useState(false);
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const importedAudioUrlRef = useRef<string | null>(null);
  const youtubeCopy = getYouTubePlaylistCopy(locale);
  const embedCopy = getMusicEmbedCopy(locale);
  const consentCopy = getMusicConsentCopy(locale);
  const musicPlayerActive = youtubePlayerOpen && (
    (musicSource === "youtube" && youtubePlayerAuthorized && Boolean(youtubePlaylistId))
    || (musicSource === "embed" && Boolean(musicEmbedUrl))
    || (musicSource === "local" && isImportedAudioPlaying)
  );
  const destinations = ALL_DESTINATIONS.map(d => ({
    ...d,
    to: d.to === "/connexion" && locale !== "fr" ? `/${locale}${d.to}` : d.to,
    label: t(d.key),
  }));

  const [box, setBox] = useState<FooterBannerBox>(() => getFooterBannerBox());
  const [dragDismiss, setDragDismiss] = useState(() => isDragDismissEnabled());
  const [dismissProgress, setDismissProgress] = useState(0);
  const [isVideoDismissed, setIsVideoDismissed] = useState(() => {
    try {
      if (localStorage.getItem(FOOTER_BANNER_DEFAULT_KEY) !== "1") {
        localStorage.setItem(FOOTER_BANNER_DEFAULT_KEY, "1");
        localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "0");
        localStorage.setItem(FOOTER_BANNER_SIZE_KEY, "normal");
        localStorage.removeItem(FOOTER_BANNER_BOX_KEY);
        return false;
      }
      return localStorage.getItem(FOOTER_VIDEO_DISMISSED_KEY) === "1";
    } catch {
      return true;
    }
  });
  const [floatingVideoPosition, setFloatingVideoPosition] = useState<FooterVideoPosition | null>(() => {
    try {
      const saved = localStorage.getItem(FOOTER_VIDEO_POSITION_KEY);
      return saved ? clampFooterVideoPosition(JSON.parse(saved) as FooterVideoPosition, getFooterBannerBox()) : null;
    } catch {
      return null;
    }
  });
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [navHeight, setNavHeight] = useState(0);
  const dragRef = useRef<{
    offsetX: number; offsetY: number; pointerX: number; pointerY: number;
    startY: number; box: FooterBannerBox; atBottom: boolean;
  } | null>(null);
  const resizeRef = useRef<{ dir: ResizeDir; pointerX: number; pointerY: number; box: FooterBannerBox; position: FooterVideoPosition } | null>(null);
  const dismissProgressRef = useRef(0);
  const dragDismissRef = useRef(dragDismiss);
  const liveBoxRef = useRef(box);
  const navHeightRef = useRef(0);
  const navRef = useRef<HTMLElement>(null);
  const inlineVideoRef = useRef<HTMLDivElement>(null);
  const soundtrackAudioRef = useRef<HTMLAudioElement | null>(null);
  const soundtrackPlaylistRef = useRef<FloatingVideoTrack[]>([]);
  const soundtrackIndexRef = useRef(0);
  const soundtrackRequestRef = useRef(0);
  const playSoundtrackRef = useRef<(index: number) => void>(() => undefined);
  const [soundtrackTrack, setSoundtrackTrack] = useState<FloatingVideoTrack | null>(null);
  const [soundtrackPlaying, setSoundtrackPlaying] = useState(false);
  const [soundtrackBlocked, setSoundtrackBlocked] = useState(false);
  const [soundtrackError, setSoundtrackError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    loadFloatingBannerAudio().then((track) => {
      if (!track) return;
      objectUrl = URL.createObjectURL(track.blob);
      importedAudioUrlRef.current = objectUrl;
      if (active) setUploadedAudio({ url: objectUrl, name: track.name });
      else {
        URL.revokeObjectURL(objectUrl);
        importedAudioUrlRef.current = null;
      }
    }).catch((error: unknown) => {
      if (active) setUploadedAudioError(error instanceof Error ? error.message : "Impossible de charger la piste audio locale.");
    });
    return () => {
      active = false;
      if (importedAudioUrlRef.current) URL.revokeObjectURL(importedAudioUrlRef.current);
      importedAudioUrlRef.current = null;
    };
  }, []);

  const extra = Math.max(0, box.height - bannerRatioHeight(box.width));
  const menuOpen = navHeight > 0 && extra >= navHeight;

  liveBoxRef.current = box;
  navHeightRef.current = navHeight;
  dismissProgressRef.current = dismissProgress;
  dragDismissRef.current = dragDismiss;

  // Médias de la bannière choisis à la main dans le menu des images.
  const [mediaState, setMediaState] = useState(getBannerMediaState);
  const [resolvedMedia, setResolvedMedia] = useState<{ media: BannerMedia; url: string }>();
  const [readyMediaId, setReadyMediaId] = useState<string>();
  const currentMedia = mediaState.items[mediaState.index % Math.max(1, mediaState.items.length)];
  const failedMedia = useRef(new Set<string>());
  const skipUnavailable = useCallback(() => {
    if (mediaPreferences.tranquil || isVideoDismissed || !currentMedia || mediaState.items.length < 2) return;
    if (typeof document !== "undefined" && document.hidden) return;
    failedMedia.current.add(currentMedia.id);
    // Stop after one failed pass, never remove files or spin forever.
    if (failedMedia.current.size < mediaState.items.length) stepBannerMedia(1);
  }, [currentMedia?.id, mediaState.items.length, mediaPreferences.tranquil, isVideoDismissed]);
  // Any media that displays proves the connection works again: retry the others later.
  const mediaReady = useCallback(() => {
    failedMedia.current.clear();
    setReadyMediaId(resolvedMedia?.media.id);
  }, [resolvedMedia?.media.id]);
  const playSoundtrackTrack = useCallback(async (index: number) => {
    const track = soundtrackPlaylistRef.current[index];
    if (!track || typeof Audio === "undefined") return;
    soundtrackIndexRef.current = index;
    setSoundtrackTrack(track);
    setSoundtrackBlocked(false);
    setSoundtrackError(null);
    const request = ++soundtrackRequestRef.current;
    const audio = soundtrackAudioRef.current ?? new Audio();
    soundtrackAudioRef.current = audio;
    audio.onended = () => {
      const playlist = soundtrackPlaylistRef.current;
      if (playlist.length) playSoundtrackRef.current((soundtrackIndexRef.current + 1) % playlist.length);
    };
    audio.onerror = () => {
      if (request !== soundtrackRequestRef.current) return;
      setSoundtrackPlaying(false);
      const error = new Error("The soundtrack audio source could not be loaded.");
      console.error("Could not load the floating banner soundtrack.", audio.src, error);
      setSoundtrackError(error.message);
    };
    const result = await startFloatingVideoTrack(audio, track);
    if (request !== soundtrackRequestRef.current) return;
    setSoundtrackPlaying(result.playing);
    const blocked = !result.playing
      && result.error instanceof Error
      && result.error.name === "NotAllowedError";
    setSoundtrackBlocked(blocked);
    if (!result.playing && !blocked) {
      const message = result.error instanceof Error ? result.error.message : String(result.error);
      console.error("Could not play the floating banner soundtrack.", result.error);
      setSoundtrackError(message);
    }
  }, []);
  playSoundtrackRef.current = (index) => { void playSoundtrackTrack(index); };
  const soundtrackVideo = resolvedMedia?.media;
  const soundtrackReady = Boolean(
    soundtrackVideo?.kind === "video"
    && currentMedia?.id === soundtrackVideo.id
    && readyMediaId === soundtrackVideo.id
    && !isVideoDismissed
    && !mediaPreferences.tranquil,
  );
  useEffect(() => {
    if (!soundtrackReady || !soundtrackVideo) {
      soundtrackRequestRef.current += 1;
      soundtrackAudioRef.current?.pause();
      soundtrackPlaylistRef.current = [];
      setSoundtrackTrack(null);
      setSoundtrackPlaying(false);
      setSoundtrackBlocked(false);
      setSoundtrackError(null);
      return;
    }
    soundtrackPlaylistRef.current = orderSoundtrackForVideo(
      `${soundtrackVideo.id} ${soundtrackVideo.name}`,
    );
    void playSoundtrackTrack(0);
    return () => {
      soundtrackRequestRef.current += 1;
      soundtrackAudioRef.current?.pause();
    };
  }, [soundtrackReady, soundtrackVideo, playSoundtrackTrack]);
  const toggleSoundtrack = () => {
    const audio = soundtrackAudioRef.current;
    if (!audio || !soundtrackTrack) return;
    if (soundtrackPlaying) {
      soundtrackRequestRef.current += 1;
      audio.pause();
      setSoundtrackPlaying(false);
      return;
    }
    void playSoundtrackTrack(soundtrackIndexRef.current);
  };
  const nextSoundtrack = () => {
    const playlist = soundtrackPlaylistRef.current;
    if (playlist.length) {
      void playSoundtrackTrack((soundtrackIndexRef.current + 1) % playlist.length);
    }
  };
  useEffect(() => {
    const sync = () => setMediaState(getBannerMediaState());
    window.addEventListener(BANNER_MEDIA_EVENT, sync);
    void loadBannerMedia();
    void loadSiteTheme();
    return () => window.removeEventListener(BANNER_MEDIA_EVENT, sync);
  }, []);
  useEffect(() => {
    let alive = true;
    if (!currentMedia) { setResolvedMedia(undefined); return; }
    resolveBannerMediaUrl(currentMedia).then((u) => {
      if (!alive) return;
      if (u) setResolvedMedia({ media: currentMedia, url: u });
      else skipUnavailable();
    });
    return () => { alive = false; };
  }, [currentMedia?.id]);
  useEffect(() => {
    if (isVideoDismissed || mediaPreferences.tranquil || !mediaState.auto || mediaState.items.length < 2 || currentMedia?.kind !== "image" || readyMediaId !== currentMedia.id) return;
    const timer = window.setTimeout(() => stepBannerMedia(1), 5000);
    return () => window.clearTimeout(timer);
  }, [mediaState, currentMedia?.kind, mediaPreferences.tranquil, isVideoDismissed, readyMediaId]);

  // Le panneau « Fonds et défilement » peut changer la taille ou le mode de retrait.
  useEffect(() => {
    const sync = () => {
      setBox(getFooterBannerBox());
      setDragDismiss(isDragDismissEnabled());
    };
    window.addEventListener(FOOTER_BANNER_EVENT, sync as EventListener);
    return () => window.removeEventListener(FOOTER_BANNER_EVENT, sync as EventListener);
  }, []);

  // Hauteur réelle du menu, mesurée une fois les libellés localisés.
  useLayoutEffect(() => {
    const measure = () => setNavHeight(Math.round(navRef.current?.offsetHeight ?? 0));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [locale, destinations.length]);

  useLayoutEffect(() => {
    if (floatingVideoPosition) return;
    // Position par défaut : centrée horizontalement, en bas de l'écran.
    setFloatingVideoPosition({
      left: Math.max(8, (window.innerWidth - box.width) / 2),
      top: Math.max(8, window.innerHeight - box.height - (window.innerWidth < 768 ? 100 : 8)),
    });
  }, [floatingVideoPosition, box.width, box.height]);

  useEffect(() => {
    const fit = () => {
      const next = clampFooterBannerBox(liveBoxRef.current);
      setBox(next);
      setFloatingVideoPosition((position) => position ? clampFooterVideoPosition(position, next) : null);
    };
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    if (!pendingMusicConsent) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingMusicConsent(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [pendingMusicConsent]);

  useEffect(() => {
    const keepPanelVisible = () => {
      const next = clampFooterBannerBox(liveBoxRef.current);
      setBox(next);
      setFloatingVideoPosition((position) => (position ? clampFooterVideoPosition(position, next) : position));
    };
    window.addEventListener("resize", keepPanelVisible);
    return () => window.removeEventListener("resize", keepPanelVisible);
  }, []);

  const handleVideoPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // Le panneau se déplace en le saisissant par son fond :
    // les liens, les boutons et les zones d'étirement gardent leur comportement normal.
    const target = event.target as Element | null;
    if (target?.closest("a, button, input, select, textarea, iframe, [data-youtube-player]")) return;
    if (target?.closest("[data-resize-handle]")) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect) return;
    const pointerX = Number.isFinite(event.clientX) ? event.clientX : rect.left;
    const pointerY = Number.isFinite(event.clientY) ? event.clientY : rect.top;
    const maxTop = Math.max(8, window.innerHeight - box.height - 8);
    dragRef.current = {
      offsetX: pointerX - rect.left,
      offsetY: pointerY - rect.top,
      pointerX,
      pointerY,
      startY: pointerY,
      box,
      // Le panneau est « posé en bas » dès qu'il touche presque le bord :
      // c'est là que le tirer vers le bas le retire.
      atBottom: rect.top >= maxTop - 56,
    };
    setFloatingVideoPosition((position) => position ?? { left: rect.left, top: rect.top });
    setIsDraggingVideo(true);
  };

  useEffect(() => {
    if (!isDraggingVideo) return;
    const move = (event: globalThis.PointerEvent) => {
      const offset = dragRef.current;
      if (!offset) return;
      offset.pointerX = Number.isFinite(event.clientX) ? event.clientX : offset.pointerX;
      offset.pointerY = Number.isFinite(event.clientY) ? event.clientY : offset.pointerY;
      const maxTop = Math.max(8, window.innerHeight - offset.box.height - 8);
      const left = Math.min(Math.max(8, offset.pointerX - offset.offsetX), Math.max(8, window.innerWidth - offset.box.width - 8));
      let top = offset.pointerY - offset.offsetY;
      let progress = 0;
      if (dragDismissRef.current && offset.atBottom) {
        // Le panneau est posé en bas de l'écran : le tirer vers le bas le retire.
        const travel = offset.pointerY - offset.startY;
        if (travel > 0) {
          progress = Math.min(1, travel / Math.max(64, offset.box.height * DRAG_DISMISS_RATIO));
          top = maxTop;
        }
      }
      dismissProgressRef.current = progress;
      setDismissProgress(progress);
      setFloatingVideoPosition(clampFooterVideoPosition({ left, top }, offset.box));
    };
    const finish = () => {
      dragRef.current = null;
      setIsDraggingVideo(false);
      const armed = dragDismissRef.current && dismissProgressRef.current >= DRAG_DISMISS_ARM;
      dismissProgressRef.current = 0;
      setDismissProgress(0);
      if (armed) {
        setIsVideoDismissed(true);
        try {
          localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "1");
        } catch {
          // Retrait persistant facultatif.
        }
        return;
      }
      setFloatingVideoPosition((position) => (position ? clampFooterVideoPosition(position, liveBoxRef.current) : position));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [isDraggingVideo]);

  const handleResizePointerDown = (dir: ResizeDir) => (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const pointerX = Number.isFinite(event.clientX) ? event.clientX : 0;
    const pointerY = Number.isFinite(event.clientY) ? event.clientY : 0;
    resizeRef.current = {
      dir,
      pointerX,
      pointerY,
      box,
      position: floatingVideoPosition ?? { left: 8, top: 8 },
    };
    setIsResizing(true);
  };

  useEffect(() => {
    if (!isResizing) return;
    const move = (event: globalThis.PointerEvent) => {
      const start = resizeRef.current;
      if (!start) return;
      const pointerX = Number.isFinite(event.clientX) ? event.clientX : start.pointerX;
      const pointerY = Number.isFinite(event.clientY) ? event.clientY : start.pointerY;
      const dx = pointerX - start.pointerX;
      const dy = pointerY - start.pointerY;
      let width = start.box.width;
      let height = start.box.height;
      if (start.dir.includes("e")) width = start.box.width + dx;
      if (start.dir.includes("w")) width = start.box.width - dx;
      if (start.dir.includes("s")) height = start.box.height + dy;
      if (start.dir.includes("n")) height = start.box.height - dy;
      const next = clampFooterBannerBox({ width, height });
      const position = { ...start.position };
      if (start.dir.includes("w")) position.left = start.position.left + (start.box.width - next.width);
      if (start.dir.includes("n")) position.top = start.position.top + (start.box.height - next.height);
      setBox(next);
      setFloatingVideoPosition(clampFooterVideoPosition(position, next));
    };
    const finish = () => {
      resizeRef.current = null;
      setIsResizing(false);
      const next = liveBoxRef.current;
      const needed = navHeightRef.current;
      const kept = needed > 0 && next.height - bannerRatioHeight(next.width) >= needed;
      // Le menu ne reste visible que si la bannière a été assez étirée pour le montrer.
      const final = kept ? next : { ...next, height: bannerRatioHeight(next.width) };
      setBox(final);
      setFooterBannerBox(final);
      setFloatingVideoPosition((position) => (position ? clampFooterVideoPosition(position, final) : position));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
    };
  }, [isResizing]);

  useEffect(() => {
    if (!floatingVideoPosition) return;
    try {
      localStorage.setItem(FOOTER_VIDEO_POSITION_KEY, JSON.stringify(floatingVideoPosition));
    } catch {
      // Position persistence is optional.
    }
  }, [floatingVideoPosition]);

  const dismissVideo = () => {
    setIsVideoDismissed(true);
    try {
      localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "1");
    } catch {
      // Dismissal persistence is optional.
    }
  };

  const restoreVideo = () => {
    setIsVideoDismissed(false);
    try {
      localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "0");
    } catch {
      // Dismissal persistence is optional.
    }
  };

  // ---- Mode multi-lecteurs de la bannière ----
  // La bannière alterne automatiquement : après un délai, elle déploie 2 à 4
  // lecteurs simultanés sur la page, chacun avec sa propre vidéo de l'ordre
  // aléatoire. Quand les lectures sont terminées, les lecteurs se ferment
  // ensemble et les vidéos reviennent dans la bannière, sans répétition.
  const MULTI_FIRST_DELAY_MS = 90000;
  const MULTI_INTERVAL_MS = 150000;
  const MULTI_SAFETY_MS = 90000;
  const [multiPlayers, setMultiPlayers] = useState<Array<{ media: BannerMedia; url: string }>>([]);
  const [multiActive, setMultiActive] = useState(false);
  const [multiDue, setMultiDue] = useState<number>(() => Date.now() + MULTI_FIRST_DELAY_MS);
  const multiEndedCount = useRef(0);
  const multiPlayersRef = useRef<Array<{ media: BannerMedia; url: string }>>([]);
  multiPlayersRef.current = multiPlayers;

  const closeMultiPlayers = useCallback(() => {
    setMultiPlayers([]);
    setMultiActive(false);
    setMultiDue(Date.now() + MULTI_INTERVAL_MS);
  }, []);

  const handleMultiEnded = useCallback(() => {
    multiEndedCount.current += 1;
    if (multiEndedCount.current >= (multiPlayersRef.current.length || 1)) closeMultiPlayers();
  }, [closeMultiPlayers]);

  const startMultiPlayers = useCallback(async () => {
    if (typeof document !== "undefined" && document.hidden) {
      setMultiDue(Date.now() + MULTI_INTERVAL_MS);
      return;
    }
    const isSmall = typeof window !== "undefined" && window.innerWidth < 768;
    const maxPlayers = Math.min(isSmall ? 2 : 4, Math.max(0, countBannerVideos() - 1));
    const count = Math.min(2 + Math.floor(Math.random() * 3), maxPlayers);
    if (count < 2) {
      setMultiDue(Date.now() + MULTI_INTERVAL_MS);
      return;
    }
    const picked = pickMultiVideos(count);
    const resolved = await Promise.all(picked.map(async media => ({ media, url: await resolveBannerMediaUrl(media) })));
    const ok = resolved.filter((r): r is { media: BannerMedia; url: string } => Boolean(r.url));
    if (ok.length < 2) {
      setMultiDue(Date.now() + MULTI_INTERVAL_MS);
      return;
    }
    multiEndedCount.current = 0;
    setMultiPlayers(ok);
    setMultiActive(true);
  }, []);

  useEffect(() => {
    if (multiActive || isVideoDismissed || mediaPreferences.tranquil || !mediaState.auto || mediaState.items.length < 4) return;
    const wait = Math.max(5000, multiDue - Date.now());
    const timer = window.setTimeout(() => { void startMultiPlayers(); }, wait);
    return () => window.clearTimeout(timer);
  }, [multiDue, multiActive, isVideoDismissed, mediaPreferences.tranquil, mediaState.auto, mediaState.items.length, startMultiPlayers]);

  // Filet de sécurité : si une vidéo bloque, les lecteurs se ferment quand même.
  useEffect(() => {
    if (!multiActive) return;
    const timer = window.setTimeout(closeMultiPlayers, MULTI_SAFETY_MS);
    return () => window.clearTimeout(timer);
  }, [multiActive, closeMultiPlayers]);

  const showDismissHint = dragDismiss && !isVideoDismissed && dismissProgress > 0.05;

  return (
    <footer className="mt-24 h-20 px-4 pb-10 sm:px-6 lg:px-8" data-testid="site-footer-shell">
      <div ref={inlineVideoRef} className="ml-auto h-1 w-1" aria-hidden="true" />
      {isVideoDismissed && typeof document !== "undefined" && createPortal(
        <button
          type="button"
          onClick={restoreVideo}
          className="glass3d-panel fixed bottom-4 right-[4.25rem] z-[100] flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white shadow-xl"
          aria-label={t("openBanner")}
          title={t("openBanner")}
          data-testid="footer-video-restore"
        >
          <Video className="h-4 w-4" />
        </button>,
        document.body,
      )}
      {showDismissHint && typeof document !== "undefined" && createPortal(
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[110] flex justify-center" data-testid="footer-video-dismiss-hint">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-black/75 px-4 py-2 text-xs font-bold text-white shadow-xl"
            style={{ opacity: 0.4 + dismissProgress * 0.6 }}
          >
            <ArrowDownToLine className="h-4 w-4" />
            {t("dragToClose")}
          </span>
        </div>,
        document.body,
      )}
      {typeof document !== "undefined" && createPortal(
        <div
          className={`glass3d-panel fixed z-[100] rounded-2xl border border-white/30 bg-white/10 shadow-2xl transition-[opacity,transform] duration-150 ${isDraggingVideo ? "cursor-grabbing" : "cursor-grab"} ${isVideoDismissed ? "pointer-events-none scale-95 opacity-0" : "opacity-100"}`}
          style={{
            width: box.width,
            height: box.height,
            touchAction: "none",
            ...(dismissProgress > 0 ? { opacity: 1 - dismissProgress * 0.6, borderColor: dismissProgress >= DRAG_DISMISS_ARM ? "rgba(248,113,113,0.85)" : undefined } : {}),
            ...(floatingVideoPosition ? { left: floatingVideoPosition.left, top: floatingVideoPosition.top } : {}),
          }}
          onPointerDown={handleVideoPointerDown}
          data-testid="footer-draggable-video"
        >
          <div className="absolute inset-0 overflow-hidden rounded-2xl" data-banner-depth>
            <CrossfadeMedia smoothFade soundPriority={SOUND_PRIORITY.floatingBanner} muted={musicPlayerActive} id={resolvedMedia?.media.id || 'fallback'} src={resolvedMedia?.url || FOOTER_BACKGROUND_VIDEO} kind={resolvedMedia?.media.kind || 'video'} alt={t('bannerTitle')} poster={FOOTER_BACKGROUND_IMAGE} className="absolute inset-0 h-full w-full object-cover" playing={!isVideoDismissed} loop={!mediaState.auto || mediaState.items.length < 2} onReady={mediaReady} onUnavailable={skipUnavailable} preloadSrc={mediaState.auto && currentMedia?.kind === 'video' ? peekNextBannerMedia()?.url : undefined} onNearEnd={() => { if (mediaState.auto && resolvedMedia?.media.id === currentMedia?.id) stepBannerMedia(1); }} onEnded={() => { failedMedia.current.clear(); if (mediaState.auto && resolvedMedia?.media.id === currentMedia?.id) stepBannerMedia(1); }} testId={resolvedMedia?.media.kind === 'image' ? 'footer-menu-image' : 'footer-menu-video'} />
            {soundtrackTrack && !isVideoDismissed && (
              <div
                className="absolute inset-x-0 bottom-0 z-[3] flex items-center gap-2 border-t border-white/25 bg-black/45 px-2 py-1.5 text-white backdrop-blur-md"
                data-testid="footer-soundtrack-controls"
              >
                <button
                  type="button"
                  onClick={toggleSoundtrack}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/15 hover:bg-white/25"
                  aria-label={`${t(soundtrackPlaying ? "pause" : "play")} ${soundtrackTrack.title}`}
                  title={t(soundtrackPlaying ? "pause" : "play")}
                  data-testid="footer-soundtrack-toggle"
                >
                  {soundtrackPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={nextSoundtrack}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/15 hover:bg-white/25"
                  aria-label={t("next")}
                  title={t("next")}
                  data-testid="footer-soundtrack-next"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <Music2 className="h-4 w-4 shrink-0 text-white/80" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-xs font-medium" title={soundtrackError ?? undefined}>
                  {soundtrackTrack.title} · {soundtrackTrack.artist}
                  {soundtrackBlocked && <span className="ml-2 text-white/70">{t("soundOn")}</span>}
                </span>
                <a href={soundtrackTrack.sourceUrl} target="_blank" rel="noreferrer" className="shrink-0 text-[10px] underline underline-offset-2">
                  {t("details")}
                </a>
                <a href={soundtrackTrack.licenseUrl} target="_blank" rel="noreferrer" className="shrink-0 text-[10px] underline underline-offset-2">
                  CC BY
                </a>
              </div>
            )}
            <div className="absolute inset-x-0 top-0 z-[2] p-3 sm:p-5">
              <div
                className="overflow-hidden"
                style={{
                  maxHeight: menuOpen ? extra : 0,
                  opacity: menuOpen ? 1 : 0,
                  transition: isResizing ? "none" : "max-height 160ms ease-out, opacity 160ms ease-out",
                }}
                data-testid="footer-banner-menu"
              >
                <nav
                  ref={navRef}
                  className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6"
                  aria-label={t("bannerTitle")}
                >
                  {destinations.map((item) => (
                    <Link key={item.to} to={item.to} className="glass3d-btn flex min-h-9 items-center gap-2 rounded-xl px-2 py-1.5 text-[10px] font-bold sm:min-h-10 sm:px-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white"><item.icon className="h-3.5 w-3.5" /></span>
                      <span className="truncate" style={{ color: RUBRIC_TEXT_COLORS[item.to] ?? "#e2e8f0", textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>{item.label}</span>
                    </Link>
                  ))}
                </nav>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setYoutubePlaylistError("");
              if (youtubePlayerOpen && musicSource === "youtube") {
                setYoutubePlayerOpen(false);
                setYoutubePlayerAuthorized(false);
              } else {
                setMusicSource("youtube");
                setIsImportedAudioPlaying(false);
                setYoutubePlayerOpen(true);
                setMusicEmbedUrl("");
                if (youtubePlaylistId) {
                  setPendingMusicConsent({
                    source: "youtube",
                    provider: "YouTube",
                    url: `https://www.youtube.com/playlist?list=${youtubePlaylistId}`,
                  });
                }
              }
            }}
            className="absolute right-12 top-1 z-[7] flex h-9 items-center gap-1.5 rounded-full border border-white/60 bg-black/60 px-3 text-xs font-bold text-white shadow-lg backdrop-blur-md"
            aria-label={youtubeCopy.title}
            aria-expanded={youtubePlayerOpen}
            data-testid="footer-youtube-music-toggle"
          >
            <Music2 className="h-4 w-4" />
            <span>YouTube</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMusicSource("embed");
              setIsImportedAudioPlaying(false);
              setYoutubePlayerAuthorized(false);
              setMusicEmbedUrl("");
              setMusicEmbedError("");
              setPendingMusicConsent(null);
              setYoutubePlayerOpen(true);
            }}
            className="absolute right-[7.5rem] top-1 z-[7] flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-black/60 text-white shadow-lg backdrop-blur-md"
            aria-label={embedCopy.title}
            aria-expanded={youtubePlayerOpen && musicSource === "embed"}
            data-testid="footer-music-embed-toggle"
          >
            <Code2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMusicSource("local");
              setIsImportedAudioPlaying(false);
              setYoutubePlayerAuthorized(false);
              setMusicEmbedUrl("");
              setPendingMusicConsent(null);
              setUploadedAudioError("");
              setYoutubePlayerOpen(true);
            }}
            className="absolute right-[10.25rem] top-1 z-[7] flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-black/60 text-white shadow-lg backdrop-blur-md"
            aria-label={youtubeCopy.importTitle}
            aria-expanded={youtubePlayerOpen && musicSource === "local"}
            data-testid="footer-music-import-toggle"
          >
            <Upload className="h-4 w-4" />
          </button>
          {youtubePlayerOpen && (
            <section
              className="absolute right-2 top-12 z-[8] w-[min(360px,calc(100%-1rem))] overflow-hidden rounded-xl border border-white/40 bg-slate-950/95 p-3 text-white shadow-2xl"
              aria-label={musicSource === "embed" ? embedCopy.title : musicSource === "local" ? youtubeCopy.importTitle : youtubeCopy.title}
              data-testid="footer-youtube-music-panel"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold">{musicSource === "embed" ? embedCopy.title : musicSource === "local" ? youtubeCopy.importTitle : youtubeCopy.title}</h2>
                <button
                  type="button"
                  onClick={() => {
                    setYoutubePlayerOpen(false);
                    setYoutubePlayerAuthorized(false);
                    setIsImportedAudioPlaying(false);
                    setMusicEmbedUrl("");
                    setPendingMusicConsent(null);
                  }}
                  className="rounded-full p-1 text-white/80 hover:bg-white/15"
                  aria-label={t("closeBanner")}
                  data-testid="footer-youtube-music-close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {musicSource === "local" ? (
                <div className="space-y-2">
                  <input
                    ref={audioFileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.m4a,.ogg,.opus,.wav,.flac"
                    className="sr-only"
                    onChange={async (event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (!file) return;
                      setUploadedAudioError("");
                      try {
                        await saveFloatingBannerAudio(file);
                        const url = URL.createObjectURL(file);
                        if (importedAudioUrlRef.current) URL.revokeObjectURL(importedAudioUrlRef.current);
                        importedAudioUrlRef.current = url;
                        setIsImportedAudioPlaying(false);
                        setUploadedAudio({ url, name: file.name });
                      } catch (error) {
                        setUploadedAudioError(error instanceof Error ? error.message : "Impossible d’importer le fichier audio.");
                      }
                    }}
                    data-testid="footer-music-file-input"
                  />
                  <button
                    type="button"
                    onClick={() => audioFileInputRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 rounded-md border border-white/40 bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25"
                    data-testid="footer-music-file-choose"
                  >
                    <Upload className="h-4 w-4" />
                    {youtubeCopy.chooseFile}
                  </button>
                  <p className="text-[11px] leading-snug text-white/75">{youtubeCopy.importDescription}</p>
                  {uploadedAudio && (
                    <div className="space-y-2 rounded-md border border-white/20 bg-black/30 p-2">
                      <p className="truncate text-xs font-semibold" title={uploadedAudio.name}>{uploadedAudio.name}</p>
                      <audio key={uploadedAudio.url} src={uploadedAudio.url} controls preload="metadata" onPlay={() => setIsImportedAudioPlaying(true)} onPause={() => setIsImportedAudioPlaying(false)} onEnded={() => setIsImportedAudioPlaying(false)} className="w-full" data-testid="footer-imported-music-player" />
                      <button
                        type="button"
                        onClick={async () => {
                          setUploadedAudioError("");
                          try {
                            await clearFloatingBannerAudio();
                            if (importedAudioUrlRef.current) URL.revokeObjectURL(importedAudioUrlRef.current);
                            importedAudioUrlRef.current = null;
                            setIsImportedAudioPlaying(false);
                            setUploadedAudio(null);
                          } catch (error) {
                            setUploadedAudioError(error instanceof Error ? error.message : "Impossible de supprimer la piste audio.");
                          }
                        }}
                        className="text-xs font-semibold text-rose-200 underline underline-offset-2"
                        data-testid="footer-music-file-remove"
                      >
                        {youtubeCopy.removeFile}
                      </button>
                    </div>
                  )}
                  {uploadedAudioError && <p role="alert" className="text-xs font-semibold text-rose-300">{uploadedAudioError}</p>}
                </div>
              ) : musicSource === "embed" ? (
                <div className="space-y-2">
                  {!musicEmbedUrl ? (
                    <form
                      className="space-y-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const url = parseOfficialMusicEmbed(musicEmbedInput);
                        if (!url) {
                          setMusicEmbedError(embedCopy.invalid);
                          return;
                        }
                        setPendingMusicConsent({ source: "embed", provider: getOfficialMusicPlatform(url), url });
                        setMusicEmbedError("");
                      }}
                    >
                      <label className="block text-xs font-semibold" htmlFor="footer-music-embed-input">{embedCopy.label}</label>
                      <textarea
                        id="footer-music-embed-input"
                        value={musicEmbedInput}
                        onChange={(event) => setMusicEmbedInput(event.target.value)}
                        placeholder="https://open.spotify.com/embed/playlist/..."
                        rows={3}
                        required
                        className="w-full resize-y rounded-md border border-white/30 bg-white/10 px-2 py-2 text-xs text-white placeholder:text-white/45"
                        data-testid="footer-music-embed-input"
                      />
                      {musicEmbedError && <p role="alert" className="text-xs font-semibold text-rose-300">{musicEmbedError}</p>}
                      <p className="text-[11px] leading-snug text-white/75">{embedCopy.notice}</p>
                      <button type="submit" className="w-full rounded-md border border-white/40 bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25" data-testid="footer-music-embed-submit">
                        {embedCopy.submit}
                      </button>
                    </form>
                  ) : (
                    <>
                      <iframe
                        title={embedCopy.title}
                        src={musicEmbedUrl}
                        className="h-52 w-full rounded-lg border-0"
                        allow="autoplay; encrypted-media; picture-in-picture"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        data-testid="footer-music-platform-player"
                      />
                      <button type="button" onClick={() => setMusicEmbedUrl("")} className="text-xs font-semibold text-cyan-200 underline underline-offset-2">
                        {embedCopy.label}
                      </button>
                    </>
                  )}
                </div>
              ) : youtubePlaylistId && youtubePlayerAuthorized ? (
                <div className="space-y-2" data-youtube-player>
                  <iframe
                    title={youtubeCopy.title}
                    src={`https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(youtubePlaylistId)}&autoplay=1&rel=0`}
                    className="aspect-video w-full rounded-lg"
                    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    data-testid="footer-youtube-music-player"
                  />
                  <a
                    href={`https://www.youtube.com/playlist?list=${encodeURIComponent(youtubePlaylistId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex text-xs font-semibold text-cyan-200 underline underline-offset-2"
                  >
                    YouTube
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setYoutubePlaylistUrl(`https://www.youtube.com/playlist?list=${youtubePlaylistId}`);
                      setYoutubePlaylistId(null);
                      setYoutubePlayerAuthorized(false);
                    }}
                    className="ml-3 text-xs font-semibold text-cyan-200 underline underline-offset-2"
                  >
                    {youtubeCopy.change}
                  </button>
                </div>
              ) : (
                <form
                  className="space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const id = saveYouTubePlaylist(youtubePlaylistUrl);
                    if (!id) {
                      setYoutubePlaylistError(youtubeCopy.invalid);
                      return;
                    }
                    setYoutubePlayerAuthorized(false);
                    setYoutubePlaylistId(id);
                    setPendingMusicConsent({
                      source: "youtube",
                      provider: "YouTube",
                      url: `https://www.youtube.com/playlist?list=${id}`,
                    });
                    setYoutubePlaylistError("");
                  }}
                >
                  <label className="block text-xs font-semibold" htmlFor="footer-youtube-playlist-url">{youtubeCopy.urlLabel}</label>
                  <input
                    id="footer-youtube-playlist-url"
                    type="url"
                    required
                    value={youtubePlaylistUrl}
                    onChange={(event) => setYoutubePlaylistUrl(event.target.value)}
                    placeholder="https://www.youtube.com/playlist?list=..."
                    className="w-full rounded-md border border-white/30 bg-white/10 px-2 py-2 text-xs text-white placeholder:text-white/45"
                    data-testid="footer-youtube-playlist-url"
                  />
                  {youtubePlaylistError && <p role="alert" className="text-xs font-semibold text-rose-300">{youtubePlaylistError}</p>}
                  <p className="text-[11px] leading-snug text-white/75">{youtubeCopy.notice}</p>
                  <button type="submit" className="w-full rounded-md border border-white/40 bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25" data-testid="footer-youtube-playlist-play">
                    {youtubeCopy.play}
                  </button>
                </form>
              )}
            </section>
          )}
          {RESIZE_DIRS.map((dir) => (
            <div
              key={dir}
              className={`absolute z-[4] ${HANDLE_CLASS[dir]}`}
              style={{ touchAction: "none" }}
              onPointerDown={handleResizePointerDown(dir)}
              data-resize-handle={dir}
              data-testid={`footer-banner-resize-${dir}`}
              aria-hidden="true"
            />
          ))}
          <div className="pointer-events-none absolute left-1/2 top-1 z-[5] h-1.5 w-24 -translate-x-1/2 rounded-full bg-white/45" aria-hidden="true" />
          <button
            type="button"
            onClick={dismissVideo}
            className="absolute -right-11 bottom-0 z-[6] flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-white/25 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/40"
            aria-label={t("closeBanner")}
            title={t("closeBanner")}
            data-testid="footer-video-dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>,
        document.body,
      )}
      {typeof document !== "undefined" && createPortal(
        multiPlayers.map((player, i) => {
          const total = multiPlayers.length;
          const vw = window.innerWidth;
          const w = Math.max(200, Math.min(340, Math.floor((vw - (total + 1) * 12) / total)));
          const h = Math.round((w * 9) / 16);
          const gap = 12;
          const totalW = total * w + (total - 1) * gap;
          const bottom = vw < 768 ? 112 : 24;
          const left = Math.max(8, Math.min(vw - w - 8, Math.round((vw - totalW) / 2) + i * (w + gap)));
          return (
            <div
              key={player.media.id}
              className="glass3d-panel fixed z-[98] overflow-hidden rounded-2xl border border-white/30 bg-white/10 shadow-2xl"
              style={{ width: w, height: h, left, bottom, top: "auto" }}
              data-testid={`banner-multi-player-${i}`}
            >
              <video
                src={player.url}
                autoPlay
                muted
                playsInline
                preload="auto"
                onEnded={handleMultiEnded}
                onError={handleMultiEnded}
                controlsList="nodownload noremoteplayback"
                disablePictureInPicture
                className="absolute inset-0 h-full w-full object-cover"
                data-testid={`banner-multi-video-${i}`}
              />
              <button
                type="button"
                onClick={closeMultiPlayers}
                className="absolute right-1.5 top-1.5 z-[2] flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-white/25 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white/40"
                aria-label={t("closeBanner")}
                title={t("closeBanner")}
                data-testid={`banner-multi-dismiss-${i}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        }),
        document.body,
      )}
      {pendingMusicConsent && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" data-testid="music-platform-consent-backdrop">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="music-platform-consent-title"
            className="w-full max-w-md rounded-2xl border border-white/35 bg-slate-950 p-5 text-white shadow-2xl"
            data-testid="music-platform-consent-dialog"
          >
            <h2 id="music-platform-consent-title" className="text-base font-bold">{consentCopy.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              {consentCopy.message.replace("{platform}", pendingMusicConsent.provider)}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingMusicConsent(null)}
                className="rounded-lg border border-white/30 px-4 py-2 text-sm font-semibold hover:bg-white/10"
                data-testid="music-platform-consent-cancel"
              >
                {consentCopy.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (pendingMusicConsent.source === "youtube") setYoutubePlayerAuthorized(true);
                  else setMusicEmbedUrl(pendingMusicConsent.url);
                  setPendingMusicConsent(null);
                }}
                className="rounded-lg border border-cyan-200/70 bg-cyan-300/15 px-4 py-2 text-sm font-bold text-cyan-100 hover:bg-cyan-300/25"
                data-testid="music-platform-consent-confirm"
              >
                {consentCopy.confirm}
              </button>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </footer>
  );
};
