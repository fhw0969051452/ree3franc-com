import { SOUND_PRIORITY } from "@/lib/siteSound";
import { Button } from "@/components/ui/button";
import playerArtwork from "@/assets/player/wolves-glass-player.jpg.asset.json";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine, Eye, EyeOff, Bot, Compass, Film, Home, Mail, Music2, Newspaper, Pause, Play, ShoppingBag, SkipBack, SkipForward, SlidersHorizontal, Trophy, HeartHandshake, Upload, UserRound, Video, Volume2, VolumeX, X } from "lucide-react";
import { setBannerPlaying, BANNER_IMAGE_DURATION_MS, BANNER_AUDIO_TRACKS, BANNER_MEDIA_EVENT, countBannerVideos, getBannerMediaState, loadBannerMedia, pickMultiVideos, resolveBannerMediaUrl, stepBannerMedia, peekNextBannerMedia, type BannerMedia } from "@/lib/footerBannerMedia";
import { pickNextWithoutRepeats } from "@/lib/bannerPlaylist";
import { bannerAboveProjections, bannerProjectionCount, bannerVariedLayout } from "@/lib/bannerMultiLayout";
import { createMixer, type MixerEngine } from "@/lib/studioMixer";
import { FloatingBannerAudioConsole } from "@/components/FloatingBannerAudioConsole";
import { CrossfadeMedia } from '@/components/CrossfadeMedia';
import { useMediaPreferences } from '@/lib/premiumMediaPrefs';
import { loadSiteTheme } from "@/lib/siteAppearance";
import { useLocale } from "@/contexts/LocaleContext";
import type { UiKey } from "@/lib/uiI18n";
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

const FOOTER_BACKGROUND_IMAGE = playerArtwork.url;

const ALL_DESTINATIONS = [
  { to: "/", key: "central", icon: Home }, { to: "/moments", key: "moments", icon: Film },
  { to: "/chaines", key: "channels", icon: Video },
  { to: "/cinema", key: "cinema", icon: Play }, { to: "/prochainement", key: "upcoming", icon: Play },
  { to: "/selection", key: "selection", icon: Film }, { to: "/studio-ia", key: "studio", icon: Bot },
  { to: "/monde", key: "world", icon: Compass }, { to: "/actus", key: "news", icon: Newspaper },
  { to: "/magasin", key: "shop", icon: ShoppingBag }, { to: "/nous-ecrire", key: "contact", icon: Mail },
  { to: "/connexion", key: "account", icon: UserRound },
  { to: "/podium", key: "podium", icon: Trophy }, { to: "/support", key: "support", icon: HeartHandshake },
] satisfies Array<{ to: string; key: UiKey; icon: typeof Home }>;

const FOOTER_VIDEO_POSITION_KEY = "ree3franc.footer-video.position.v2";
const FOOTER_VIDEO_DISMISSED_KEY = "ree3franc.footer-video.dismissed.v1";
const FOOTER_BANNER_DEFAULT_KEY = "ree3franc.footer-banner.floating-v3";
const BANNER_AUDIO_IDS = BANNER_AUDIO_TRACKS.map((track) => track.id);
const formatAudioTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
};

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
  const [isVideoDismissed, setIsVideoDismissed] = useState(() => {
    try {
      if (localStorage.getItem(FOOTER_BANNER_DEFAULT_KEY) !== "1") {
        localStorage.setItem(FOOTER_BANNER_DEFAULT_KEY, "1");
        localStorage.setItem(FOOTER_VIDEO_DISMISSED_KEY, "1");
        localStorage.setItem(FOOTER_BANNER_SIZE_KEY, "normal");
        localStorage.removeItem(FOOTER_BANNER_BOX_KEY);
        return true;
      }
      return localStorage.getItem(FOOTER_VIDEO_DISMISSED_KEY) === "1";
    } catch {
      return true;
    }
  });
  const [bannerAudioTrackId, setBannerAudioTrackId] = useState(() =>
    BANNER_AUDIO_TRACKS[Math.floor(Math.random() * BANNER_AUDIO_TRACKS.length)]?.id ?? "",
  );
  const playedAudioIds = useRef(new Set([bannerAudioTrackId]));
  const activeAudioId = useRef(bannerAudioTrackId);
  const audioHistory = useRef<string[]>([]);
  const loadedAudioId = useRef("");
  const bannerAudioRef = useRef<HTMLAudioElement | null>(null);
  const bannerAudioPlayRequestRef = useRef(0);
  const bannerAudioEngineRef = useRef<MixerEngine | null>(null);
  const bannerAudioContextRef = useRef<AudioContext | null>(null);
  const bannerAudioScrubbingRef = useRef(false);
  const [bannerAudioVisible, setBannerAudioVisible] = useState(true);
  const [bannerAudioConsoleOpen, setBannerAudioConsoleOpen] = useState(false);
  const [bannerAudioMuted, setBannerAudioMuted] = useState(false);
  const [bannerAudioVolume, setBannerAudioVolume] = useState(0.7);
  const bannerAudioMutedRef = useRef(false);
  const bannerAudioVolumeRef = useRef(0.7);
  const [bannerAudioStatus, setBannerAudioStatus] = useState<"loading" | "playing" | "paused" | "blocked" | "error">("loading");
  const [bannerAudioError, setBannerAudioError] = useState("");
  const [bannerAudioTime, setBannerAudioTime] = useState(0);
  const [bannerAudioDuration, setBannerAudioDuration] = useState(0);
  const [musicImportOpen, setMusicImportOpen] = useState(false);
  const [bannerMediaHidden, setBannerMediaHidden] = useState(false);
  const [uploadedAudio, setUploadedAudio] = useState<{ url: string } | null>(null);
  const [uploadedAudioError, setUploadedAudioError] = useState("");
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const importedAudioUrlRef = useRef<string | null>(null);
  const bannerAudioTrack = BANNER_AUDIO_TRACKS.find((track) => track.id === bannerAudioTrackId);
  const bannerAudioIsActive = bannerAudioStatus === "playing" || bannerAudioStatus === "loading";

  const getBannerAudioEngine = useCallback(() => {
    const player = bannerAudioRef.current;
    if (!player) return null;
    const existing = bannerAudioEngineRef.current;
    if (existing) {
      void existing.ctx.resume();
      return existing;
    }

    const browserWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
    const Context = window.AudioContext ?? browserWindow.webkitAudioContext;
    if (!Context) return null;

    try {
      const context = new Context();
      const source = context.createMediaElementSource(player);
      const engine = createMixer(context, source, context.destination);
      bannerAudioContextRef.current = context;
      bannerAudioEngineRef.current = engine;
      void context.resume();
      return engine;
    } catch (error) {
      console.error("La console audio du lecteur flottant n’a pas pu démarrer.", error);
      return null;
    }
  }, []);

  useEffect(() => () => {
    bannerAudioPlayRequestRef.current += 1;
    const context = bannerAudioContextRef.current;
    bannerAudioContextRef.current = null;
    bannerAudioEngineRef.current = null;
    if (context && context.state !== "closed") void context.close();
  }, []);

  const seekBannerAudio = useCallback((requestedTime: number) => {
    const player = bannerAudioRef.current;
    if (!player || !Number.isFinite(requestedTime)) return;
    const duration = Number.isFinite(player.duration) ? player.duration : bannerAudioDuration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const target = Math.min(duration, Math.max(0, requestedTime));
    try {
      player.currentTime = target;
      setBannerAudioTime(target);
      setBannerAudioError("");
    } catch (error) {
      console.error("La position de lecture n’a pas pu être déplacée.", error);
      setBannerAudioError("Déplacement impossible avant le chargement de la piste.");
    }
  }, [bannerAudioDuration]);

  const startBannerAudio = useCallback((player = bannerAudioRef.current) => {
    if (!player || isVideoDismissed) return;
    const requestId = ++bannerAudioPlayRequestRef.current;
    player.muted = bannerAudioMutedRef.current;
    player.volume = bannerAudioVolumeRef.current;
    setBannerAudioError("");
    setBannerAudioStatus("loading");
    void player.play().then(
      () => {
        if (requestId === bannerAudioPlayRequestRef.current) {
          setBannerAudioStatus(player.paused ? "paused" : "playing");
        }
      },
      (error: unknown) => {
        if (requestId !== bannerAudioPlayRequestRef.current) return;
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          setBannerAudioStatus("blocked");
          return;
        }
        if (error instanceof DOMException && error.name === "AbortError") {
          setBannerAudioStatus(player.paused ? "paused" : "playing");
          return;
        }
        console.error("La musique de la bannière flottante n’a pas pu démarrer.", error);
        setBannerAudioError("La lecture de cette piste a échoué. Vérifiez l’accès au fichier puis réessayez.");
        setBannerAudioStatus("error");
      },
    );
  }, [isVideoDismissed]);

  const selectBannerAudio = useCallback((id: string, remember = true) => {
    const track = BANNER_AUDIO_TRACKS.find((item) => item.id === id);
    if (!track || id === activeAudioId.current) return;
    if (remember && activeAudioId.current) audioHistory.current.push(activeAudioId.current);
    activeAudioId.current = id;
    playedAudioIds.current.add(id);
    setBannerAudioTrackId(id);
    setBannerAudioTime(0);
    setBannerAudioDuration(0);
    setBannerAudioError("");
    const player = bannerAudioRef.current;
    if (player) {
      player.pause();
      player.currentTime = 0;
      player.src = track.url;
      player.load();
      loadedAudioId.current = id;
      startBannerAudio(player);
    }
  }, [startBannerAudio]);

  const nextBannerAudio = useCallback(() => {
    const next = pickNextWithoutRepeats(BANNER_AUDIO_IDS, playedAudioIds.current, activeAudioId.current);
    if (next) selectBannerAudio(next);
  }, [selectBannerAudio]);

  const previousBannerAudio = () => {
    const previous = audioHistory.current.pop();
    if (previous) selectBannerAudio(previous, false);
    else {
      const player = bannerAudioRef.current;
      if (player) player.currentTime = 0;
      setBannerAudioTime(0);
      startBannerAudio();
    }
  };

  const toggleBannerAudioPlayback = () => {
    const player = bannerAudioRef.current;
    if (!player) return;
    if (bannerAudioIsActive || !player.paused) {
      bannerAudioPlayRequestRef.current += 1;
      player.pause();
      setBannerAudioStatus("paused");
    }
    else {
      startBannerAudio(player);
    }
  };

  const toggleBannerAudioMute = () => {
    const nextMuted = !bannerAudioMuted;
    bannerAudioMutedRef.current = nextMuted;
    setBannerAudioMuted(nextMuted);
    if (bannerAudioRef.current) bannerAudioRef.current.muted = nextMuted;
    if (!nextMuted && bannerAudioRef.current?.paused) startBannerAudio();
  };

  const updateBannerAudioVolume = (value: number) => {
    const volume = Math.min(1, Math.max(0, value));
    bannerAudioVolumeRef.current = volume;
    setBannerAudioVolume(volume);
    if (bannerAudioRef.current) {
      bannerAudioRef.current.volume = volume;
      if (volume > 0 && bannerAudioMuted) {
        bannerAudioMutedRef.current = false;
        bannerAudioRef.current.muted = false;
        setBannerAudioMuted(false);
      }
    }
  };

  const startBannerAudioRef = useRef(startBannerAudio);
  startBannerAudioRef.current = startBannerAudio;

  useEffect(() => {
    const player = bannerAudioRef.current;
    const track = BANNER_AUDIO_TRACKS.find((item) => item.id === bannerAudioTrackId);
    if (!player || !track) return;

    if (loadedAudioId.current !== track.id) {
      player.src = track.url;
      player.load();
      loadedAudioId.current = track.id;
      setBannerAudioTime(0);
      setBannerAudioDuration(0);
    }
    if (!bannerAudioVisible || isVideoDismissed) {
      bannerAudioPlayRequestRef.current += 1;
      player.pause();
      setBannerAudioStatus("paused");
      return;
    }
    startBannerAudioRef.current(player);
  }, [bannerAudioTrackId, bannerAudioVisible, isVideoDismissed]);

  useEffect(() => {
    const player = bannerAudioRef.current;
    if (!player) return;
    bannerAudioMutedRef.current = bannerAudioMuted;
    bannerAudioVolumeRef.current = bannerAudioVolume;
    player.muted = bannerAudioMuted;
    player.volume = bannerAudioVolume;
  }, [bannerAudioMuted, bannerAudioVolume]);

  const destinations = ALL_DESTINATIONS.map(d => ({
    ...d,
    to: d.to === "/connexion" && locale !== "fr" ? `/${locale}${d.to}` : d.to,
    label: t(d.key),
  }));

  const [box, setBox] = useState<FooterBannerBox>(() => getFooterBannerBox());
  const [dragDismiss, setDragDismiss] = useState(() => isDragDismissEnabled());
  const [dismissProgress, setDismissProgress] = useState(0);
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
  useEffect(() => {
    let active = true;
    let objectUrl: string | undefined;
    loadFloatingBannerAudio().then((track) => {
      if (!track) return;
      objectUrl = URL.createObjectURL(track.blob);
      importedAudioUrlRef.current = objectUrl;
      if (active) setUploadedAudio({ url: objectUrl });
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
  const [audioTextColor, setAudioTextColor] = useState(() => { try { return localStorage.getItem("central20158.banner-audio-text-color") || "#ffffff"; } catch { return "#ffffff"; } });
  const chooseAudioTextColor = (c: string) => { setAudioTextColor(c); try { localStorage.setItem("central20158.banner-audio-text-color", c); } catch { /* stockage indisponible */ } };
  const [resolvedMedia, setResolvedMedia] = useState<{ media: BannerMedia; url: string }>();
  const [readyMediaId, setReadyMediaId] = useState<string>();
  const [pageVisible, setPageVisible] = useState(() => typeof document === "undefined" || !document.hidden);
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
  useEffect(() => {
    const syncVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);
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
    if (!pageVisible || !mediaState.playing || isVideoDismissed || mediaPreferences.tranquil || !mediaState.auto || mediaState.items.length < 2 || currentMedia?.kind !== "image" || readyMediaId !== currentMedia.id) return;
    const timer = window.setTimeout(() => stepBannerMedia(1), BANNER_IMAGE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [mediaState.playing, mediaState.auto, mediaState.items.length, currentMedia?.id, currentMedia?.kind, mediaPreferences.tranquil, isVideoDismissed, pageVisible, readyMediaId]);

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
    if (target?.closest("a, button, input, select, textarea, audio, iframe")) return;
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
  // La bannière alterne automatiquement : après un délai, elle déploie deux
  // lecteurs simultanés sur la page, chacun avec sa propre vidéo de l'ordre
  // aléatoire. Quand les lectures sont terminées, les lecteurs se ferment
  // ensemble et les vidéos reviennent dans la bannière, sans répétition.
  const MULTI_FIRST_DELAY_MS = 90000;
  const MULTI_INTERVAL_MS = 150000;
  const MULTI_SAFETY_MS = 90000;
  const [multiPlayers, setMultiPlayers] = useState<Array<{ media: BannerMedia; url: string }>>([]);
  const [multiActive, setMultiActive] = useState(false);
  const [projectionOn, setProjectionOn] = useState(() => { try { return localStorage.getItem("banner-projection-on") === "1"; } catch { return false; } });
  const toggleProjection = () => setProjectionOn((on) => { const next = !on; try { localStorage.setItem("banner-projection-on", next ? "1" : "0"); } catch { /* ignore */ } if (!next) { setMultiPlayers([]); setMultiActive(false); } return next; });
  const [multiAdjust, setMultiAdjust] = useState<Record<string, { dx: number; dy: number; scale: number }>>({});
  const resizeMulti = (id: string, f: number) => setMultiAdjust((m) => { const c = m[id] ?? { dx: 0, dy: 0, scale: 1 }; return { ...m, [id]: { ...c, scale: Math.min(2.5, Math.max(0.4, c.scale * f)) } }; });
  const startMultiGesture = (e: React.PointerEvent, id: string, mode: "move" | "resize") => {
    e.stopPropagation(); e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    const start = multiAdjustRef.current[id] ?? { dx: 0, dy: 0, scale: 1 };
    const move = (ev: MouseEvent) => {
      const ddx = ev.clientX - sx, ddy = ev.clientY - sy;
      setMultiAdjust((m) => ({ ...m, [id]: mode === "move" ? { ...start, dx: start.dx + ddx, dy: start.dy + ddy } : { ...start, scale: Math.min(2.5, Math.max(0.4, start.scale * (1 + (ddx + ddy) / 300))) } }));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  const multiAdjustRef = useRef(multiAdjust); multiAdjustRef.current = multiAdjust;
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
    const count = bannerProjectionCount(countBannerVideos());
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
    if (!projectionOn || multiActive || isVideoDismissed || mediaPreferences.tranquil || !mediaState.auto || mediaState.items.length < 4) return;
    const wait = Math.max(5000, multiDue - Date.now());
    const timer = window.setTimeout(() => { void startMultiPlayers(); }, wait);
    return () => window.clearTimeout(timer);
  }, [projectionOn, multiDue, multiActive, isVideoDismissed, mediaPreferences.tranquil, mediaState.auto, mediaState.items.length, startMultiPlayers]);

  // Filet de sécurité : si une vidéo bloque, les lecteurs se ferment quand même.
  useEffect(() => {
    if (!multiActive) return;
    const timer = window.setTimeout(closeMultiPlayers, MULTI_SAFETY_MS);
    return () => window.clearTimeout(timer);
  }, [multiActive, closeMultiPlayers]);

  const showDismissHint = dragDismiss && !isVideoDismissed && dismissProgress > 0.05;
  const projectedBanner = typeof window !== "undefined" && floatingVideoPosition
    ? bannerAboveProjections(window.innerWidth, window.innerHeight, 0, box.height, floatingVideoPosition.top)
    : { height: box.height, top: floatingVideoPosition?.top };

  return (
    <footer className="mt-24 h-20 px-4 pb-10 sm:px-6 lg:px-8" data-testid="site-footer-shell">
      <div ref={inlineVideoRef} className="ml-auto h-1 w-1" aria-hidden="true" />
      {isVideoDismissed && typeof document !== "undefined" && createPortal(
        <>
          <button
            type="button"
            onClick={restoreVideo}
            className="glass3d-panel fixed bottom-4 right-[4.25rem] z-[100] flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white shadow-xl"
            aria-label={t("openBanner")}
            title={t("openBanner")}
            data-testid="footer-video-restore"
          >
            <Video className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setBannerAudioVisible(true);
              restoreVideo();
            }}
            className="glass3d-panel fixed bottom-4 right-4 z-[100] flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white shadow-xl"
            aria-label={`${t("openBanner")} — ${t("music")}`}
            title={`${t("openBanner")} — ${t("music")}`}
            data-testid="footer-banner-music-restore-hidden"
          >
            <Music2 className="h-4 w-4" />
          </button>
        </>,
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
            height: projectedBanner.height,
            touchAction: "none",
            ...(dismissProgress > 0 ? { opacity: 1 - dismissProgress * 0.6, borderColor: dismissProgress >= DRAG_DISMISS_ARM ? "rgba(248,113,113,0.85)" : undefined } : {}),
            ...(floatingVideoPosition ? { left: floatingVideoPosition.left, top: projectedBanner.top } : {}),
          }}
          onPointerDown={handleVideoPointerDown}
          data-testid="footer-draggable-video"
        >
          <audio
            ref={bannerAudioRef}
            muted={bannerAudioMuted}
            crossOrigin="anonymous"
            preload="metadata"
            controls={false}
            controlsList="nodownload"
            className="hidden"
            onPlay={(event) => setBannerAudioStatus(event.currentTarget.paused ? "paused" : "playing")}
            onPlaying={(event) => setBannerAudioStatus(event.currentTarget.paused ? "paused" : "playing")}
            onPause={(event) => setBannerAudioStatus(event.currentTarget.paused ? "paused" : "playing")}
            onWaiting={(event) => setBannerAudioStatus(event.currentTarget.paused ? "paused" : "loading")}
            onLoadedMetadata={(event) => setBannerAudioDuration(event.currentTarget.duration)}
            onDurationChange={(event) => setBannerAudioDuration(event.currentTarget.duration)}
            onTimeUpdate={(event) => {
              if (!bannerAudioScrubbingRef.current) setBannerAudioTime(event.currentTarget.currentTime);
            }}
            onSeeking={(event) => {
              if (!bannerAudioScrubbingRef.current) setBannerAudioTime(event.currentTarget.currentTime);
            }}
            onSeeked={(event) => {
              bannerAudioScrubbingRef.current = false;
              setBannerAudioTime(event.currentTarget.currentTime);
            }}
            onEnded={nextBannerAudio}
            onError={() => {
              bannerAudioPlayRequestRef.current += 1;
              const code = bannerAudioRef.current?.error?.code;
              console.error(`La piste MP3 n’a pas pu être lue (erreur média ${code ?? "inconnue"}).`);
              setBannerAudioError(code === 2
                ? "La piste n’a pas pu être chargée (réseau ou accès refusé)."
                : code === 3
                  ? "Le navigateur n’a pas pu décoder cette piste."
                  : "Cette piste est inaccessible ou dans un format non pris en charge.");
              setBannerAudioStatus("error");
            }}
            data-testid="footer-banner-music"
          />
          {!bannerMediaHidden && !isVideoDismissed && (
              <button
                type="button"
                onClick={() => setBannerPlaying(!mediaState.playing)}
                aria-label={mediaState.playing ? "Mettre la vidéo en pause" : "Reprendre la lecture de la vidéo"}
                title={mediaState.playing ? "Pause" : "Lecture"}
                className="absolute -left-9 top-0 z-[9] flex h-7 w-7 items-center justify-center rounded-full border border-white/40 bg-black/45 text-white backdrop-blur-md hover:bg-black/60"
                data-testid="footer-banner-media-toggle"
              >
                {mediaState.playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>
            )}
          <button type="button" onClick={toggleProjection} aria-pressed={projectionOn} aria-label={projectionOn ? "Arrêter la projection" : "Lancer la projection"} title={projectionOn ? "Projection : en lecture" : "Projection : arrêtée"} className="absolute -left-10 top-[3.75rem] z-[9] flex h-6 w-6 items-center justify-center rounded-full border border-white/50 bg-black/45 text-white backdrop-blur-md" data-testid="footer-banner-projection-toggle">{projectionOn ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}</button>
          <button type="button" onClick={() => chooseAudioTextColor(audioTextColor === "#000000" ? "#ffffff" : "#000000")} aria-label={audioTextColor === "#000000" ? "Texte des titres en blanc" : "Texte des titres en noir"} title="Texte noir ou blanc" className="absolute -left-10 top-9 z-[9] flex h-6 w-6 items-center justify-center rounded-full border border-white/50 bg-black/45 backdrop-blur-md" data-testid="footer-banner-text-toggle"><span className="h-3 w-3 rounded-full border border-white/70" style={{ background: audioTextColor === "#000000" ? "#000" : "#fff" }} /></button>
          <div className="absolute inset-0 overflow-hidden rounded-2xl" data-banner-depth>
            {!bannerMediaHidden && (
              <CrossfadeMedia smoothFade soundPriority={SOUND_PRIORITY.floatingBanner} id={resolvedMedia?.media.id || 'fallback'} src={resolvedMedia?.url || FOOTER_BACKGROUND_IMAGE} kind={resolvedMedia?.media.kind || 'image'} alt={t('bannerTitle')} poster={FOOTER_BACKGROUND_IMAGE} className="absolute inset-0 h-full w-full object-cover" playing={!isVideoDismissed && mediaState.playing} loop={!mediaState.auto || mediaState.items.length < 2} onReady={mediaReady} onUnavailable={skipUnavailable} preloadSrc={mediaState.auto && currentMedia?.kind === 'video' ? peekNextBannerMedia()?.url : undefined} onEnded={() => { failedMedia.current.clear(); if (mediaState.auto && resolvedMedia?.media.id === currentMedia?.id) stepBannerMedia(1); }} testId={!resolvedMedia || resolvedMedia.media.kind === 'image' ? 'footer-menu-image' : 'footer-menu-video'} />
            )}
            
            {bannerAudioVisible ? (
              <section
                className="absolute inset-x-2 bottom-2 z-[7] rounded-xl border border-white/30 bg-gradient-to-r from-[hsl(var(--primary)/0.55)] to-[hsl(var(--accent)/0.45)] p-3 text-white shadow-lg backdrop-blur-md"
                aria-label="Lecteur de musique de la bannière"
                data-text-tone
                style={{ ["--audio-text" as string]: audioTextColor }}
                data-testid="footer-banner-audio-player"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Music2 className="h-4 w-4 shrink-0 text-white/85" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold" aria-live="polite" style={{ color: audioTextColor }} data-testid="footer-banner-audio-title">
                      {bannerAudioTrack?.title ?? "Aucune piste disponible"}
                    </p>
                    <p className="text-[10px]" style={{ color: audioTextColor }}>
                      Piste {BANNER_AUDIO_TRACKS.findIndex((track) => track.id === bannerAudioTrackId) + 1}/{BANNER_AUDIO_TRACKS.length}{bannerAudioTrack?.durationSeconds ? ` · ${formatAudioTime(bannerAudioTrack.durationSeconds)}` : ""} · {bannerAudioStatus === "playing" ? "Lecture en cours" : bannerAudioStatus === "loading" ? "Chargement…" : bannerAudioStatus === "blocked" ? "Appuyez sur lecture pour démarrer" : bannerAudioStatus === "error" ? "Lecture indisponible" : "En pause"}
                    </p>
                  </div>
                  <select
                    value={bannerAudioTrackId}
                    onChange={(event) => selectBannerAudio(event.currentTarget.value)}
                    aria-label="Choisir une piste musicale"
                    className="max-w-[36%] rounded-lg border border-white/25 bg-[hsl(var(--primary)/0.5)] px-2 py-1 text-[10px] text-white"
                    data-testid="footer-banner-audio-select"
                  >
                    {BANNER_AUDIO_TRACKS.map((track) => (
                      <option key={track.id} value={track.id} className="bg-slate-950 text-white">{track.title}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setBannerAudioVisible(false)}
                    aria-label="Retirer le lecteur MP3"
                    title="Retirer le lecteur MP3"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-white/15"
                    data-testid="footer-banner-music-dismiss"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2 text-[10px] tabular-nums text-white/75">
                  <span>{formatAudioTime(bannerAudioTime)}</span>
                  <input
                    type="range"
                    min={0}
                    max={bannerAudioDuration || 1}
                    step={0.1}
                    value={Math.min(bannerAudioTime, bannerAudioDuration || 1)}
                    onPointerDown={() => { bannerAudioScrubbingRef.current = true; }}
                    onPointerUp={() => {
                      const player = bannerAudioRef.current;
                      if (player) seekBannerAudio(player.currentTime);
                      bannerAudioScrubbingRef.current = false;
                    }}
                    onPointerCancel={() => { bannerAudioScrubbingRef.current = false; }}
                    onChange={(event) => seekBannerAudio(Number(event.currentTarget.value))}
                    aria-label="Position de lecture"
                    className="h-1 min-w-0 flex-1 cursor-pointer accent-white"
                    data-testid="footer-banner-audio-seek"
                  />
                  <span>{formatAudioTime(bannerAudioDuration)}</span>
                </div>

                <div className="mt-1 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={previousBannerAudio}
                    aria-label="Piste précédente"
                    title="Piste précédente"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
                    data-testid="footer-banner-audio-previous"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleBannerAudioPlayback}
                    aria-label={bannerAudioIsActive ? "Mettre en pause" : bannerAudioStatus === "error" ? "Réessayer la lecture" : "Lire la musique"}
                    title={bannerAudioIsActive ? "Pause" : "Lecture"}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.5),0_4px_12px_rgba(0,0,0,0.4)] hover:bg-white/25"
                    data-testid="footer-banner-audio-play"
                  >
                    {bannerAudioIsActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={nextBannerAudio}
                    aria-label="Piste suivante"
                    title="Piste suivante"
                    className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
                    data-testid="footer-banner-audio-next"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleBannerAudioMute}
                    aria-label={bannerAudioMuted ? "Activer le son" : "Couper le son"}
                    title={bannerAudioMuted ? "Activer le son" : "Couper le son"}
                    className="ml-1 flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
                    data-testid="footer-banner-music-mute"
                  >
                    {bannerAudioMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={bannerAudioVolume}
                    onChange={(event) => updateBannerAudioVolume(Number(event.currentTarget.value))}
                    aria-label="Volume de la musique"
                    className="h-1 w-16 cursor-pointer accent-white sm:w-24"
                    data-testid="footer-banner-audio-volume"
                  />
                </div>
                
                {bannerAudioError && (
                  <p role="alert" className="mt-1 text-center text-[10px] text-rose-200" data-testid="footer-banner-audio-error">
                    {bannerAudioError}
                  </p>
                )}
              </section>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBannerAudioVisible(true);
                  startBannerAudio();
                }}
                aria-label="Afficher le lecteur MP3"
                title="Afficher le lecteur MP3"
                className="absolute bottom-3 left-3 z-[7] flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-black/55 text-white shadow-xl backdrop-blur-xl hover:bg-white/15"
                data-testid="footer-banner-music-restore"
              >
                <Music2 className="h-4 w-4" />
              </button>
            )}
            <div className="footer-banner-rubrics absolute inset-x-0 top-0 z-[2] p-3 sm:p-5">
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
                    <Link key={item.to} to={item.to} className="floating-player-neon flex min-h-9 items-center gap-2 rounded-full px-2 py-1.5 text-[10px] font-bold sm:min-h-10 sm:px-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center"><item.icon className="h-3.5 w-3.5" /></span>
                      <span className="truncate">{item.label}</span>
                    </Link>
                  ))}
                </nav>
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            onClick={() => setBannerMediaHidden((hidden) => !hidden)}
            className="floating-player-neon absolute right-[9rem] top-2 z-[7] h-8 w-8"
            aria-label={bannerMediaHidden ? "Afficher les vidéos et images" : "Masquer les vidéos et images"}
            title={bannerMediaHidden ? "Afficher les vidéos et images" : "Masquer les vidéos et images"}
            aria-pressed={bannerMediaHidden}
            data-testid="footer-media-hide-toggle"
          >
            {bannerMediaHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon"
            type="button"
            onClick={() => setMusicImportOpen((open) => !open)}
            className="floating-player-neon absolute -left-9 top-[4.25rem] z-[9] h-7 w-7"
            aria-label={t("music")}
            title={t("music")}
            aria-expanded={musicImportOpen}
            data-testid="footer-music-import-toggle"
          >
            <Upload className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            type="button"
            onClick={() => {
              if (!bannerAudioConsoleOpen) void getBannerAudioEngine();
              setBannerAudioConsoleOpen((open) => !open);
            }}
            className="floating-player-neon absolute right-[6.5rem] top-2 z-[7] h-8 w-8"
            aria-label="Ouvrir la console audio"
            title="Console audio en direct"
            aria-expanded={bannerAudioConsoleOpen}
            aria-controls="footer-banner-audio-console"
            data-testid="footer-banner-audio-console-toggle"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
          {bannerAudioConsoleOpen && (
            <FloatingBannerAudioConsole
              getEngine={getBannerAudioEngine}
              audio={bannerAudioRef.current}
              onClose={() => setBannerAudioConsoleOpen(false)}
            />
          )}
          {musicImportOpen && (
            <section
              className="floating-player-import absolute right-2 top-14 z-[8] flex w-[min(320px,calc(100%-1rem))] items-center gap-2 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-2xl"
              aria-label={t("music")}
              data-testid="footer-music-import-panel"
            >
              <input
                ref={audioFileInputRef}
                type="file"
                accept="audio/*,video/*,.mp3,.m4a,.ogg,.opus,.wav,.flac,.aac,.mp4,.m4v,.mov,.webm,.mkv,.avi,.ts"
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
                    setUploadedAudio({ url });
                  } catch (error) {
                    setUploadedAudioError(error instanceof Error ? error.message : "Impossible d’importer le fichier audio.");
                  }
                }}
                data-testid="footer-music-file-input"
              />
              <Button variant="ghost" size="icon"
                type="button"
                onClick={() => audioFileInputRef.current?.click()}
                className="floating-player-neon h-8 w-8 shrink-0"
                aria-label={t("music")}
                data-testid="footer-music-file-choose"
              >
                <Upload className="h-4 w-4" />
              </Button>
              {uploadedAudio && (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <video key={uploadedAudio.url} src={uploadedAudio.url} controls preload="metadata" playsInline className="max-h-40 min-w-0 flex-1 rounded-lg bg-black" data-testid="footer-imported-music-player" />
                  <Button variant="ghost" size="icon"
                    type="button"
                    onClick={async () => {
                      setUploadedAudioError("");
                      try {
                        await clearFloatingBannerAudio();
                        if (importedAudioUrlRef.current) URL.revokeObjectURL(importedAudioUrlRef.current);
                        importedAudioUrlRef.current = null;
                        setUploadedAudio(null);
                      } catch (error) {
                        setUploadedAudioError(error instanceof Error ? error.message : "Impossible de supprimer la piste audio.");
                      }
                    }}
                    className="floating-player-neon h-8 w-8 shrink-0"
                    aria-label={t("closeBanner")}
                    data-testid="footer-music-file-remove"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {uploadedAudioError && <p role="alert" className="text-xs text-rose-300">{uploadedAudioError}</p>}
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
          <Button variant="ghost" size="icon"
            type="button"
            onClick={dismissVideo}
            className="floating-player-neon absolute -left-9 top-[6.25rem] z-[9] h-7 w-7"
            aria-label={t("closeBanner")}
            title={t("closeBanner")}
            data-testid="footer-video-dismiss"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>,
        document.body,
      )}
      {typeof document !== "undefined" && createPortal(
        multiPlayers.map((player, i) => {
          const { shape, ...base } = bannerVariedLayout(window.innerWidth, window.innerHeight, multiPlayers.length, i);
          const adj = multiAdjust[player.media.id] ?? { dx: 0, dy: 0, scale: 1 };
          const width = Math.round(base.width * adj.scale), height = Math.round(base.height * adj.scale);
          return (
            <div
              key={player.media.id}
              className={`glass3d-panel fixed z-[98] cursor-grab touch-none overflow-hidden border border-white/30 bg-white/10 shadow-2xl ${shape === "circle" ? "rounded-full" : "rounded-2xl"}`}
              style={{ width, height, left: base.left + adj.dx - (width - base.width) / 2, top: base.top + adj.dy - (height - base.height) / 2 }}
              onPointerDown={(e) => startMultiGesture(e, player.media.id, "move")}
              onWheel={(e) => resizeMulti(player.media.id, e.deltaY < 0 ? 1.08 : 1 / 1.08)}
              data-testid={`banner-multi-player-${i}`}
            >
              <video
                src={player.url}
                autoPlay
                muted
                playsInline
                controls={false}
                disableRemotePlayback
                preload="auto"
                onEnded={handleMultiEnded}
                onError={handleMultiEnded}
                controlsList="nodownload noremoteplayback"
                disablePictureInPicture
                className="absolute inset-0 h-full w-full object-cover"
                data-testid={`banner-multi-video-${i}`}
              />
            </div>
          );
        }),
        document.body,
      )}
    </footer>
  );
};
