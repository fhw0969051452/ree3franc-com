import { Link } from "react-router-dom";
import { groupRecentTrailers } from "@/lib/recentTrailers";
import { useEffect, useMemo, useState, useRef } from "react";
import { TRAILER_CARD_IMAGE } from "@/lib/searchMedia";
import { createPortal } from "react-dom";
import { Helmet } from "react-helmet-async";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { buildYouTubeEmbedUrl } from "@/lib/youtubeEmbed";
import { PageShell } from "@/components/PageShell";
import { ServicePromotions } from "@/components/ServicePromotions";
import { AudioLines, Clapperboard, Play, PlayCircle, Info, SkipForward, Sparkles, Volume2, VolumeX, Maximize, PictureInPicture2, Pause, Star, Globe, Loader2, Captions, Move } from "lucide-react";
import { cn } from "@/lib/utils";
import { HoverPreview } from "@/components/HoverPreview";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { TranslateCardButton } from "@/components/TranslateCardButton";
import { AudioLanguageSwitcher } from "@/components/AudioLanguageSwitcher";
import PosterCoverflow from "@/components/PosterCoverflow";
import TrailerPresentation from "@/components/TrailerPresentation";
import { CinemaMoviesSection } from "@/components/CinemaMoviesSection";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCardTranslator } from "@/hooks/useCardTranslator";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/contexts/AuthContext";
import { API_HEADERS } from "@/lib/apiBase";
import { cleanSearchMetadata } from "@/lib/seoI18n";
import { mergeCatalogStore, readCatalogStore } from "@/lib/catalogStore";
import { startFloatingVideoResize } from "@/lib/floatingVideoFrame";
import { dailyMovie, mergeDailyItems, useDailyCatalogue } from '@/lib/dailyCatalogue';


type PrimeSource = {
  provider: string;
  url: string;
  isNative: boolean;
  isPrimeBundle?: boolean;
  logo?: string;
};

type PrimeAnime = {
  id: number;
  title: string;
  cover?: string;
  banner?: string;
  color?: string;
  score?: number;
  year?: number;
  format?: string;
  episodes?: number;
  genres: string[];
  description: string;
  primeUrl?: string;
  trailerId?: string;
  isOnPrime?: boolean;
  sources?: PrimeSource[];
};

const PRIME_CACHE = "lovanet.cache.prime.anime.v2";
const PRIME_WATCH_KEY = "lovanet.prime.watch-tonight.v1";
const PRIME_RECENT_KEY = "lovanet.prime.recent.v1";
import { API_BASE as API } from "@/lib/apiBase";

// Human-friendly labels for the trailer version selector.
const TRAILER_VERSION_LABEL: Record<string, string> = {
  vostfr: "VOSTFR",
  vf: "VF (Doublage)",
  vo: "VO (Japonais)",
  ensub: "English (Sub)",
  endub: "English Dub",
};
const VERSION_ORDER = ["vostfr", "vf", "vo", "ensub", "endub"];
const PRIMARY_SITE = getSiteOrigin();

function loadNumberArray(key: string): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((value) => Number(value)).filter((value) => Number.isFinite(value)) : [];
  } catch {
    return [];
  }
}

function normalizeText(value: string | undefined | null) {
  return String(value || "").toLowerCase();
}

function inferMood(anime: PrimeAnime) {
  const genres = anime.genres.map((genre) => genre.toLowerCase());
  if (genres.some((genre) => ["romance", "slice of life", "comedy"].includes(genre))) return "feelgood";
  if (genres.some((genre) => ["horror", "psychological", "thriller", "mystery"].includes(genre))) return "dark";
  if (genres.some((genre) => ["action", "adventure", "mecha"].includes(genre))) return "action";
  if (genres.some((genre) => ["fantasy", "supernatural", "drama"].includes(genre))) return "epic";
  if (genres.includes("romance")) return "romance";
  return "all";
}

function smartBadges(anime: PrimeAnime) {
  const badges: string[] = [];
  if ((anime.year ?? 0) >= 2024) badges.push("Nouveauté");
  if ((anime.score ?? 0) >= 85) badges.push("Populaire");
  if ((anime.episodes ?? 0) >= 24) badges.push("Long format");
  if ((anime.format || "").toLowerCase().includes("movie")) badges.push("Film");
  const mood = inferMood(anime);
  if (mood === "feelgood") badges.push("Feel good");
  if (mood === "dark") badges.push("Sombre");
  if (mood === "epic") badges.push("Épique");
  if (mood === "romance") badges.push("Romance");
  return badges.slice(0, 4);
}

function shortDescription(value: string) {
  return String(value || "Aucune description disponible.").replace(/\s+/g, " ").trim();
}

// Fisher-Yates shuffle
function shuffleArray<T>(array: T[]): T[] {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

const PrimeVideo = () => {
  const [muted, setMuted] = useState(true);
  const [mainVideoUnavailable, setMainVideoUnavailable] = useState(false);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [autoplayNext, setAutoplayNext] = useState(true);
  const [orientation, setOrientation] = useState<"cinema" | "vertical">("cinema");

  const [isPlaying, setIsPlaying] = useState(true);
  const [pipOpen, setPipOpen] = useState(false);
  const playerRef = useRef<any>(null);
  const autoplayNextRef = useRef(true);
  useEffect(() => { autoplayNextRef.current = autoplayNext; }, [autoplayNext]);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const pipWindowRef = useRef<Window | null>(null);
  const [primeFormat, setPrimeFormat] = useState<string>("all");
  const [floatingPlayer, setFloatingPlayer] = useState<{ x: number; y: number; w: number } | null>(null);

  /** Ouvre le lecteur en mode flottant au-dessus de la carte cliquée. */
  const openFloatingFromCard = (anime: any) => {
    setSelectedPrimeId(anime.id);
    setMainVideoUnavailable(false);
    setCandidateIndex(0);
    setIsPlaying(true);
    setOrientation("cinema");
    const w = Math.min(560, window.innerWidth - 24);
    const h = w * (9 / 16);
    // Centré dans la fenêtre visible (jamais masqué en haut par le menu).
    const x = Math.max(12, (window.innerWidth - w) / 2);
    const y = Math.max(12, (window.innerHeight - h) / 2);
    setFloatingPlayer({ x, y, w });
  };

  const toggleFloatingPlayer = () => {
    if (floatingPlayer) {
      setFloatingPlayer(null);
      return;
    }
    const w = Math.min(720, window.innerWidth - 24);
    const h = w * (9 / 16);
    setOrientation("cinema");
    setFloatingPlayer({
      x: Math.max(12, (window.innerWidth - w) / 2),
      y: Math.max(64, (window.innerHeight - h) / 2),
      w,
    });
  };

  const startFloatingDrag = (event: React.PointerEvent) => {
    if (!floatingPlayer) return;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = floatingPlayer;
    const h = origin.w * (9 / 16);
    const move = (ev: PointerEvent) => {
      setFloatingPlayer({
        ...origin,
        x: Math.min(Math.max(0, origin.x + ev.clientX - startX), Math.max(0, window.innerWidth - origin.w)),
        y: Math.min(Math.max(0, origin.y + ev.clientY - startY), Math.max(0, window.innerHeight - h)),
      });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const startFloatingResize = (event: React.PointerEvent) => {
    startFloatingVideoResize(event, floatingPlayer, setFloatingPlayer);
  };

  
  const [multiTrailers, setMultiTrailers] = useState<Record<string, any[]>>({});
  const [trailerLang, setTrailerLang] = useState<string>("vostfr");
  const [forceFrSubs, setForceFrSubs] = useState<boolean>(false);
  const [activeLang, setActiveLang] = useState<string>("ja");

  const [storedPrimeAnime, setPrimeAnime] = useState<PrimeAnime[]>([]);
  const daily = useDailyCatalogue();
  const primeAnime = useMemo(() => mergeDailyItems<PrimeAnime>(storedPrimeAnime, daily.filter(i => i.rubric.endsWith('-anime')).map(dailyMovie), i => i.title), [storedPrimeAnime, daily]);
  const [primeLoading, setPrimeLoading] = useState(true);
  const [primeGenre, setPrimeGenre] = useState<string>("all");
  const [primeMood, setPrimeMood] = useState<string>("all");
  const [primeQuery, setPrimeQuery] = useState("");
  const [primeProvider, setPrimeProvider] = useState<string>("all");
  const [primeNativeOnly, setPrimeNativeOnly] = useState(false);
  
  const [cardLangById, setCardLangById] = useState<Record<number, string>>({});
  const cardTranslator = useCardTranslator("fr");
  const globalTranslator = useCardTranslator("fr");
  const { locale: siteLocale } = useLocale();
  const [globalLang, setGlobalLang] = useState<string | null>(siteLocale === "en" ? null : siteLocale);
  // Follow the menu language automatically so titles and summaries read in every locale.
  useEffect(() => { setGlobalLang(siteLocale === "en" ? null : siteLocale); }, [siteLocale]);
  
  const [selectedPrimeId, setSelectedPrimeId] = useState<number | null>(null);
    const { favorites: watchTonightIds, toggleFavorite: toggleWatchTonight } = useAuth();
  const [recentPrimeIds, setRecentPrimeIds] = useState<number[]>(() => loadNumberArray(PRIME_RECENT_KEY));
  const [quickPlayList, setQuickPlayList] = useState<PrimeAnime[]>([]);

  const [visibleCount, setVisibleCount] = useState(48);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const recentTrailerGroups = useMemo(() => groupRecentTrailers(daily), [daily]);
  const primeGenres = useMemo(() => Array.from(new Set(primeAnime.flatMap((anime) => anime.genres))).sort(), [primeAnime]);

  const primeProviders = useMemo(() => {
    const counter = new Map<string, number>();
    for (const anime of primeAnime) {
      for (const src of anime.sources || []) {
        counter.set(src.provider, (counter.get(src.provider) || 0) + 1);
      }
    }
    return Array.from(counter.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([provider, count]) => ({ provider, count }));
  }, [primeAnime]);

  const filteredPrime = useMemo(() => {
    const query = normalizeText(primeQuery);
    return primeAnime.filter((anime) => {
      if (primeGenre !== "all" && !anime.genres.includes(primeGenre)) return false;

      if (primeFormat !== "all") {
        const formatStr = String(anime.format || "").toUpperCase();
        if (primeFormat === "tv" && !(formatStr === "TV" || formatStr === "TV_SHORT")) return false;
        if (primeFormat === "movie" && formatStr !== "MOVIE") return false;
      }

      if (primeMood !== "all" && inferMood(anime) !== primeMood) return false;
      if (primeNativeOnly && !anime.isOnPrime) return false;
      if (primeProvider !== "all") {
        const hasProvider = (anime.sources || []).some((s) => s.provider === primeProvider);
        if (!hasProvider) return false;
      }
      if (query) {
        const haystack = `${normalizeText(anime.title)}|${normalizeText(anime.description)}|${normalizeText(anime.genres.join(" "))}`;
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [primeAnime, primeGenre, primeFormat, primeMood, primeQuery, primeProvider, primeNativeOnly]);

  useEffect(() => {
    setVisibleCount(48);
  }, [primeGenre, primeMood, primeQuery, primeProvider, primeNativeOnly, primeFormat]);

  

  const playedIdsRef = useRef<Set<number>>(new Set());

  

  useEffect(() => {
    try {
      localStorage.setItem(PRIME_RECENT_KEY, JSON.stringify(recentPrimeIds));
    } catch {
      // ignore localStorage sync failures
    }
  }, [recentPrimeIds]);

  useEffect(() => {
    // Hydratation : magasin local persistant d'abord, puis cache rapide.
    (async () => {
      try {
        const stored = await readCatalogStore<PrimeAnime>("cinema.master");
        if (stored.length) {
          setPrimeAnime(stored as PrimeAnime[]);
          setPrimeLoading(false);
          return;
        }
      } catch {
        // ignore local store failures
      }
      try {
        const raw = localStorage.getItem(PRIME_CACHE);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length) {
            setPrimeAnime(parsed);
            setPrimeLoading(false);
          }
        }
      } catch {
        // ignore cache hydration failures
      }
    })();

    const fetchPrime = async () => {
      try {
        const response = await fetch(`${API}/prime/catalog?limit=4000`).catch(() => null);
        if (!response || !response.ok) {
          throw new Error(`prime-catalog-http-${response?.status || "offline"}`);
        }
        const json = await response.json().catch(() => null);
        const snapshot = Array.isArray(json?.items) ? json.items : [];
        if (snapshot.length) {
          // Fusion avec les titres déjà importés : les nouveautés passent en tête.
          try {
            const { all, fresh } = await mergeCatalogStore<PrimeAnime>(
              "cinema.master",
              snapshot as PrimeAnime[],
              (item) => item.title,
            );
            setPrimeAnime(all as PrimeAnime[]);
            if (fresh.length) console.info(`Cinéma : ${fresh.length} nouveaux titres importés`);
          } catch {
            setPrimeAnime(snapshot);
          }
          try {
            localStorage.setItem(PRIME_CACHE, JSON.stringify(snapshot.slice(0, 2000)));
          } catch {
            // ignore cache persistence failures
          }
        }
      } catch (error) {
        console.error("Prime catalog sync error", error);
      } finally {
        setPrimeLoading(false);
      }
    };

    fetchPrime();
    const intervalId = setInterval(fetchPrime, 1000 * 60 * 10);
    const onFocus = () => fetchPrime();
    const onVisibility = () => {
      if (document.visibilityState === "visible") fetchPrime();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Init selections
  useEffect(() => {
    if (!primeAnime.length) return;
    
    // Quick play list (10 random)
    if (quickPlayList.length === 0) {
      setQuickPlayList(shuffleArray(primeAnime).slice(0, 10));
    }
    
    // Auto-select first item if none selected
    if (!selectedPrimeId) {
      // Prefer an anime with a trailer
      const withTrailer = shuffleArray(primeAnime.filter(a => a.trailerId));
      if (withTrailer.length > 0) {
        setSelectedPrimeId(withTrailer[0].id);
        playedIdsRef.current.add(withTrailer[0].id);
      } else {
        setSelectedPrimeId(primeAnime[0].id);
        playedIdsRef.current.add(primeAnime[0].id);
      }
    }
  }, [primeAnime, selectedPrimeId, quickPlayList.length]);

  const selectedPrime = primeAnime.find((anime) => anime.id === selectedPrimeId) || null;
  const mapPrimeById = useMemo(() => new Map(primeAnime.map((anime) => [anime.id, anime])), [primeAnime]);
  const watchTonight = useMemo(() => watchTonightIds.map((id) => mapPrimeById.get(id)).filter(Boolean) as PrimeAnime[], [mapPrimeById, watchTonightIds]);
  const resumeLater = useMemo(() => recentPrimeIds.map((id) => mapPrimeById.get(id)).filter(Boolean) as PrimeAnime[], [mapPrimeById, recentPrimeIds]);

  const visibleAnimeForTranslation = useMemo(() => {
    const list = [
      ...quickPlayList,
      ...watchTonight,
      ...resumeLater,
      ...filteredPrime.slice(0, visibleCount),
    ];
    if (selectedPrime) list.push(selectedPrime);
    
    const uniqueMap = new Map();
    for (const a of list) {
      if (!uniqueMap.has(a.id)) uniqueMap.set(a.id, a);
    }
    return Array.from(uniqueMap.values()) as PrimeAnime[];
  }, [quickPlayList, watchTonight, resumeLater, filteredPrime, visibleCount, selectedPrime]);

  useEffect(() => {
    if (!selectedPrimeId || !selectedPrime) return;
    
    // Fetch multilingual trailers
    fetch(`${API}/prime/multilingual-trailers?q=${encodeURIComponent(selectedPrime.title)}`, { headers: API_HEADERS })
      .then(res => res.json())
      .then(data => {
        if (data.results) {
          setMultiTrailers(data.results);
          // Choose a French-first default version: VOSTFR, then VF, then any
          // available version (VO / EN). We never fall back to an English-subbed
          // trailer for the French option — the backend classifies versions.
          const order = ["vostfr", "vf", "vo", "ensub", "endub"];
          const firstAvailable = order.find((code) => Array.isArray(data.results[code]) && data.results[code].length > 0);
          if (firstAvailable) {
            setTrailerLang(firstAvailable);
          } else if (Object.keys(data.results).length > 0) {
            setTrailerLang(Object.keys(data.results)[0]);
          } else {
            setTrailerLang("vo");
          }
        } else {
          setMultiTrailers({});
        }
      })
      .catch(() => setMultiTrailers({}));
  }, [selectedPrimeId, selectedPrime, globalLang]);

  // Robustly extract a real YouTube video id for a language bucket.
  // The backend may return objects ({ id }) or raw id strings.
  const extractLangId = (arr: any): string | undefined => {
    if (Array.isArray(arr) && arr.length > 0) {
      const first: any = arr[0];
      const id = typeof first === "string" ? first : first?.id;
      if (id) return id as string;
    }
    return undefined;
  };

  // Versions we can actually play, in a French-first order: VOSTFR, VF, VO,
  // English sub, English dub. Only versions with a real, classified video id
  // are offered — so the French option is never an English-subbed trailer.
  const availableTrailerLangs = useMemo<string[]>(() => {
    const langs: string[] = [];
    for (const code of VERSION_ORDER) {
      if (extractLangId(multiTrailers[code])) langs.push(code);
    }
    // The title's own AniList trailer is the original (VO) as a last resort.
    if (!langs.includes("vo") && selectedPrime?.trailerId) langs.push("vo");
    return langs.length ? langs : ["vo"];
  }, [multiTrailers, selectedPrime]);

  // Ordered list of candidate video ids for the selected version. On region
  // blocks / unavailable videos we auto-advance to the next candidate.
  const extractLangIds = (arr: any): string[] => {
    if (!Array.isArray(arr)) return [];
    return arr.map((x: any) => (typeof x === "string" ? x : x?.id)).filter(Boolean);
  };

  const activeTrailerCandidates = useMemo<string[]>(() => {
    const ids = extractLangIds(multiTrailers[trailerLang]);
    // Only the original (VO) may fall back to the title's own trailer.
    if (trailerLang === "vo" && selectedPrime?.trailerId && !ids.includes(selectedPrime.trailerId)) {
      ids.push(selectedPrime.trailerId);
    }
    return ids;
  }, [multiTrailers, trailerLang, selectedPrime]);

  // Source label (e.g. "Crunchyroll FR") per version, for the switcher.
  const trailerSources = useMemo<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const code of Object.keys(multiTrailers || {})) {
      const arr: any = multiTrailers[code];
      const first = Array.isArray(arr) ? arr[0] : null;
      if (first && typeof first !== "string" && first.source) out[code] = first.source;
    }
    if (!out.vo && selectedPrime?.trailerId) out.vo = "Bande-annonce officielle";
    return out;
  }, [multiTrailers, selectedPrime]);

  // Reset the candidate cursor whenever the version or the selected title changes.
  useEffect(() => {
    setCandidateIndex(0);
    setMainVideoUnavailable(false);
  }, [trailerLang, selectedPrimeId]);

  const activeTrailerId = useMemo<string | undefined>(() => {
    if (activeTrailerCandidates.length === 0) return selectedPrime?.trailerId;
    return activeTrailerCandidates[Math.min(candidateIndex, activeTrailerCandidates.length - 1)];
  }, [activeTrailerCandidates, candidateIndex, selectedPrime]);

  // Advance to the next candidate when a trailer is region-blocked/unavailable.
  const handleTrailerUnavailable = () => {
    if (candidateIndex + 1 < activeTrailerCandidates.length) {
      setMainVideoUnavailable(false);
      setCandidateIndex(candidateIndex + 1);
    } else {
      setMainVideoUnavailable(true);
    }
  };

  // Keep the selected version valid for the currently available versions.
  useEffect(() => {
    if (!availableTrailerLangs.includes(trailerLang)) {
      setTrailerLang(availableTrailerLangs[0]);
    }
  }, [availableTrailerLangs, trailerLang]);

  useEffect(() => {
    if (globalLang) {
      const textsToTranslate = new Set<string>();
      for (const anime of visibleAnimeForTranslation) {
        if (anime.title) textsToTranslate.add(anime.title);
        if (anime.description) textsToTranslate.add(shortDescription(anime.description));
      }
      globalTranslator.translate(Array.from(textsToTranslate), globalLang);
    }
  }, [globalLang, visibleAnimeForTranslation]);

  const mapGlobalText = (text?: string | null) => {
    if (!text) return "";
    if (globalLang) return globalTranslator.getText(text);
    return text;
  };

  const translateCard = async (anime: PrimeAnime, targetLang: string) => {
    await cardTranslator.translate([anime.title, shortDescription(anime.description)], targetLang);
    setCardLangById((current) => ({ ...current, [anime.id]: targetLang }));
  };

  const resetCard = (animeId: number) => {
    setCardLangById((current) => {
      const clone = { ...current };
      delete clone[animeId];
      return clone;
    });
  };

  const displayCardTitle = (anime: PrimeAnime) => {
    if (cardLangById[anime.id]) return cardTranslator.getText(anime.title);
    if (globalLang) return globalTranslator.getText(anime.title);
    return anime.title;
  };

  const displayCardDescription = (anime: PrimeAnime) => {
    const original = shortDescription(anime.description);
    if (cardLangById[anime.id]) return cardTranslator.getText(original);
    if (globalLang) return globalTranslator.getText(original);
    return original;
  };

  const selectPrimeAnime = (anime: PrimeAnime) => {
    setMainVideoUnavailable(false);
    setSelectedPrimeId(anime.id);
    playedIdsRef.current.add(anime.id);
    setRecentPrimeIds((current) => [anime.id, ...current.filter((id) => id !== anime.id)].slice(0, 10));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNextRandom = () => {
    if (!primeAnime.length) return;
    
    // Find unplayed videos with trailers
    let candidates = primeAnime.filter(a => a.trailerId && !playedIdsRef.current.has(a.id));
    
    // If all played, reset played list
    if (candidates.length === 0) {
      playedIdsRef.current.clear();
      candidates = primeAnime.filter(a => a.trailerId);
    }
    
    if (candidates.length > 0) {
      const nextAnime = candidates[Math.floor(Math.random() * candidates.length)];
      selectPrimeAnime(nextAnime);
    }
  };

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!/^https:\/\/(www\.)?youtube(-nocookie)?\.com$/.test(event.origin)) return;
      if (typeof event.data !== "string") return;
      try {
        const data = JSON.parse(event.data);
        if (data?.event === "onStateChange" && data?.info === 0 && autoplayNextRef.current) {
          goNextRandom();
        }
      } catch {
        // ignore invalid messages
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [autoplayNext, primeAnime]);

  

  const mainVideoBackdrop = selectedPrime?.banner || selectedPrime?.cover;


  const togglePlay = () => {
    if (playerRef.current) {
      if (isPlaying) {
        playerRef.current.pauseVideo?.();
        setIsPlaying(false);
      } else {
        playerRef.current.playVideo?.();
        setIsPlaying(true);
      }
    }
  };

  const toggleFullscreen = () => {
    if (playerContainerRef.current) {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        playerContainerRef.current.requestFullscreen();
      }
    }
  };

  const openPiP = async () => {
    if (!selectedPrime?.trailerId) return;
    try {
      if ((window as any).documentPictureInPicture?.requestWindow) {
        const dpip = (window as any).documentPictureInPicture;
        const pipWindow = await dpip.requestWindow({ width: 640, height: 360 });
        pipWindowRef.current = pipWindow;
        pipWindow.document.head.innerHTML = `<style>
          body{margin:0;background:#000;display:flex;height:100vh;}
          iframe{width:100%;height:100%;border:0;}
        </style>`;
        pipWindow.document.body.innerHTML = `<iframe src="${buildYouTubeEmbedUrl(selectedPrime.trailerId, { autoplay: true, muted: false, controls: true, playsInline: true })}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
        setPipOpen(true);
        pipWindow.addEventListener("pagehide", () => {
          pipWindowRef.current = null;
          setPipOpen(false);
        });
        if (isPlaying) {
          playerRef.current?.pauseVideo?.();
          setIsPlaying(false);
        }
      } else {
        alert("Picture-in-Picture n'est pas supporté par votre navigateur (essayez un navigateur basé sur Chromium).");
      }
    } catch (e) {
      console.warn("PiP failed", e);
    }
  };


  if (primeLoading && primeAnime.length === 0) {
    return (
      <PageShell>
        <section className="container mx-auto px-4 py-24 text-center text-muted-foreground">
          Chargement de la bibliothèque Prime…
        </section>
      </PageShell>
    );
  }

  return (
    <PageShell className="page-nav-glass cinema-neutral-theme">
      {filteredPrime.length > 0 && (
        <Helmet>
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ItemList",
              "@id": `${PRIMARY_SITE}/cinema#anime-list`,
              name: "Cinéma Central 20158",
              numberOfItems: filteredPrime.length,
              itemListElement: filteredPrime.slice(0, 60).map((anime, i) => {
                const image = anime.banner || anime.cover || `${PRIMARY_SITE}/lovanet-og.svg`;
                const url = `${PRIMARY_SITE}/cinema?id=${anime.id}`;
                return {
                  "@type": "ListItem",
                  position: i + 1,
                  url,
                  item: anime.trailerId
                    ? {
                        "@type": "VideoObject",
                        "@id": `${url}#trailer`,
                        name: cleanSearchMetadata(`${anime.title} — Bande-annonce`),
                        description: cleanSearchMetadata((anime.description || anime.title).slice(0, 500)),
                        thumbnailUrl: TRAILER_CARD_IMAGE,
                        uploadDate: anime.year ? `${anime.year}-01-01` : "2020-01-01",
                        embedUrl: `https://www.youtube.com/embed/${anime.trailerId}`,
                        contentUrl: `https://www.youtube.com/watch?v=${anime.trailerId}`,
                        url,
                      }
                    : {
                        "@type": "ImageObject",
                        "@id": `${url}#image`,
                        name: cleanSearchMetadata(anime.title),
                        description: cleanSearchMetadata((anime.description || anime.title).slice(0, 500)),
                        contentUrl: image,
                        url,
                      },
                };
              }),
            })}
          </script>
        </Helmet>
      )}

      {selectedPrime && (
        <section className="w-full pb-8 pt-24 sm:pt-28" data-testid="prime-main-player-section">
          <div className="container mx-auto mb-4 flex flex-wrap items-center gap-2 px-4 lg:px-8" data-testid="prime-external-player-controls">
              <Button type="button" size="icon" variant="glass" className="chrome-rgb-pill h-10 w-10 rounded-full" onClick={togglePlay} aria-label={isPlaying ? "Mettre en pause" : "Lire"} title={isPlaying ? "Mettre en pause" : "Lire"} data-testid="prime-external-play-button">
                {isPlaying ? <Pause className="h-5 w-5" /> : <PlayCircle className="h-5 w-5" />}
              </Button>
              <Button type="button" size="icon" variant="glass" className="sound-orb-btn rgb-color-exclusion h-10 w-10 rounded-full" onClick={() => {
                if (muted) playerRef.current?.unMute?.();
                else playerRef.current?.mute?.();
                setMuted((value) => !value);
              }} aria-label={muted ? "Activer le son" : "Couper le son"} title={muted ? "Activer le son" : "Couper le son"} data-testid="prime-mute-toggle-button">
                {muted ? <VolumeX className="h-5 w-5" /> : <AudioLines className="h-5 w-5" />}
              </Button>
              <p className="chrome-rgb-text min-w-0 flex-1 truncate px-2 font-display text-sm font-bold sm:text-base" data-testid="prime-external-player-title">{mapGlobalText(selectedPrime.title)}</p>
              {globalLang ? (
                <Button type="button" variant="glass" className="chrome-rgb-pill rounded-full text-[11px] font-semibold uppercase tracking-wider h-8 px-3" onClick={() => setGlobalLang(null)}>
                  <Globe className="w-3.5 h-3.5 mr-1.5" /> Rétablir l'original
                </Button>
              ) : (
                <Button type="button" variant="glass" className="chrome-rgb-pill rounded-full text-[11px] font-semibold uppercase tracking-wider h-8 px-3" onClick={() => setGlobalLang("fr")} disabled={globalTranslator.loading}>
                  {globalTranslator.loading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Globe className="w-3.5 h-3.5 mr-1.5" />}
                  Traduire le catalogue
                </Button>
              )}
              
              {selectedPrime && availableTrailerLangs.length > 1 && (
                <AudioLanguageSwitcher 
                  activeLang={trailerLang}
                  languages={availableTrailerLangs}
                  sources={trailerSources}
                  className="chrome-rgb-pill h-10"
                  onLanguageChange={(lang) => {
                    setActiveLang(lang);
                    // Switch language -> reload the embed with that version's trailer.
                    setTrailerLang(lang);
                    setMainVideoUnavailable(false);
                    setIsPlaying(true);
                  }}
                />
              )}
              <Button
                type="button"
                variant="glass"
                className={cn("chrome-rgb-pill rounded-full text-xs h-8 px-3", forceFrSubs && "is-active")}
                onClick={() => setForceFrSubs((value) => !value)}
                title="Forcer les sous-titres français si disponibles"
                aria-pressed={forceFrSubs}
                data-testid="prime-subtitle-toggle"
              >
                <Captions className="w-3.5 h-3.5 mr-1" /> ST FR
              </Button>
              
              <Button type="button" size="icon" variant="glass" className="chrome-rgb-pill h-10 w-10 rounded-full" onClick={openPiP} aria-label="Ouvrir l’image dans l’image" title="Image dans l’image">
                <PictureInPicture2 className="h-5 w-5" />
              </Button>
              <Button type="button" size="icon" variant="glass" className="chrome-rgb-pill h-10 w-10 rounded-full" onClick={toggleFullscreen} aria-label="Plein écran" title="Plein écran">
                <Maximize className="h-5 w-5" />
              </Button>
              <Button type="button" size="icon" variant="glass" className="chrome-rgb-pill h-10 w-10 rounded-full" onClick={toggleFloatingPlayer} aria-label={floatingPlayer ? "Replacer le lecteur" : "Détacher et déplacer le lecteur"} title={floatingPlayer ? "Replacer le lecteur" : "Détacher et déplacer le lecteur"} data-testid="prime-floating-toggle-button">
                <Move className="h-5 w-5" />
              </Button>
              <div className="inline-flex gap-1 p-0 bg-transparent border-0">
                <button onClick={() => setOrientation("cinema")} className={cn("chrome-rgb-pill px-3 py-1.5 text-[11px] rounded-full font-semibold", orientation === "cinema" && "is-active")} data-testid="prime-orientation-cinema-button">
                  ▭ Cinéma
                </button>
                <button onClick={() => setOrientation("vertical")} className={cn("chrome-rgb-pill px-3 py-1.5 text-[11px] rounded-full font-semibold", orientation === "vertical" && "is-active")} data-testid="prime-orientation-vertical-button">
                  ▯ Vertical
                </button>
              </div>
          </div>

          {(() => {
            const primePlayerBlock = (
            <>
          {floatingPlayer && (
            <div
              className="fixed z-[81] flex items-center gap-2"
              style={{ left: floatingPlayer.x, top: Math.max(0, floatingPlayer.y - 40), width: floatingPlayer.w }}
            >
              <button
                type="button"
                onPointerDown={startFloatingDrag}
                className="chrome-rgb-pill flex min-w-0 flex-1 cursor-grab touch-none select-none items-center gap-2 rounded-full px-3 py-2 text-left font-display text-[11px] active:cursor-grabbing"
                data-testid="prime-floating-player-drag"
              >
                <Move className="h-4 w-4 shrink-0" /> <span className="truncate">{mapGlobalText(selectedPrime.title)}</span>
              </button>
              <Button type="button" size="icon" variant="glass" className="chrome-rgb-pill h-8 w-8 rounded-full" onClick={togglePlay} aria-label={isPlaying ? "Mettre en pause" : "Lire"}>
                {isPlaying ? <Pause className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
              </Button>
              <Button
                type="button"
                size="icon"
                variant="glass"
                className="sound-orb-btn rgb-color-exclusion h-8 w-8 rounded-full"
                onClick={() => {
                  if (muted) playerRef.current?.unMute?.();
                  else playerRef.current?.mute?.();
                  setMuted((value) => !value);
                }}
                aria-label={muted ? "Activer le son" : "Couper le son"}
                title={muted ? "Activer le son" : "Couper le son"}
                data-testid="prime-floating-mute-button"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <AudioLines className="h-4 w-4" />}
              </Button>
              <Button type="button" size="icon" variant="glass" className="h-8 w-8 rounded-full text-white" onClick={() => setFloatingPlayer(null)} data-testid="prime-floating-player-close">
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div
            ref={playerContainerRef}
            data-testid="prime-main-player"
            className={cn("mx-auto w-full max-w-[1600px] rounded-[2rem] overflow-hidden bg-black border border-sky-500/30 shadow-[0_40px_120px_-40px_hsl(211_100%_50%/0.5)] relative transition-all duration-300", floatingPlayer || orientation === "cinema" ? "aspect-video" : "aspect-[9/16] max-w-md")}
            style={floatingPlayer ? { position: "fixed", left: floatingPlayer.x, top: floatingPlayer.y, width: floatingPlayer.w, maxWidth: floatingPlayer.w, zIndex: 80 } : undefined}
          >
            <div className="relative h-full w-full bg-black flex items-center justify-center group">
              {(!mainVideoUnavailable && activeTrailerId) ? (
                <>
                  <YouTubeEmbed
                    key={`prime-main-${trailerLang}-${candidateIndex}-${activeTrailerId}-${forceFrSubs ? "frsub" : "nosub"}`}
                    videoId={activeTrailerId}
                    title={selectedPrime.title}
                    captionLang={(forceFrSubs || trailerLang === "vostfr") ? "fr" : undefined}
                    autoplay
                    muted={muted}
                    hideControls
                    onPlayerReady={(player) => { playerRef.current = player; setIsPlaying(true); }}
                    onUnavailable={handleTrailerUnavailable}
                    onExhausted={handleTrailerUnavailable}
                    onPlayerStateChange={(state) => {
                      if (state === 0 && autoplayNextRef.current) goNextRandom();
                      else if (state === 1) setIsPlaying(true);
                      else if (state === 2) setIsPlaying(false);
                    }}
                    className="absolute inset-0 h-full w-full pointer-events-none"
                  />
                  <div className="absolute inset-0 z-10 cursor-pointer" onClick={togglePlay} />

                </>
              ) : (
                <div className="relative flex h-full w-full items-end overflow-hidden bg-black" data-testid="prime-main-player-fallback">
                  {mainVideoBackdrop ? <img src={mainVideoBackdrop} alt={selectedPrime.title} className="absolute inset-0 h-full w-full object-cover opacity-70" loading="eager" /> : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Clapperboard className="w-24 h-24 text-white/10" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.9))]" />
                  <div className="relative z-10 space-y-3 p-6 sm:p-8">
                    <Badge className="rounded-full border border-white/10 bg-[rgba(8,12,24,0.5)] px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-white/84">Lecture non disponible</Badge>
                    <h2 className="max-w-3xl font-display text-3xl font-black text-white">{mapGlobalText(selectedPrime.title)}</h2>
                    <p className="max-w-2xl text-base leading-7 text-white/72">Le trailer n’est pas disponible pour ce titre. Vous pouvez passer au suivant aléatoirement.</p>
                  </div>
                </div>
              )}
              {floatingPlayer && (
                <Button
                  type="button"
                  size="icon"
                  variant="glass"
                  className="chrome-rgb-pill absolute bottom-2 right-2 z-30 h-10 w-10 touch-none cursor-nwse-resize rounded-full"
                  onPointerDown={startFloatingResize}
                  aria-label="Redimensionner le lecteur"
                  title="Glisser pour redimensionner"
                  data-testid="prime-floating-player-resize"
                >
                  <Maximize className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
            </>
            );
            return floatingPlayer ? createPortal(primePlayerBlock, document.body) : primePlayerBlock;
          })()}

          <div className="mt-4 max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground flex-1 px-1 line-clamp-1">{mapGlobalText(selectedPrime.title)}</div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="glass" className="rounded-full text-sm" onClick={togglePlay} aria-label={isPlaying ? "Mettre en pause" : "Lire"} data-testid="prime-pause-button">
                {isPlaying ? <Pause className="w-4 h-4" /> : <PlayCircle className="w-4 h-4" />} {isPlaying ? "Pause" : "Lecture"}
              </Button>
              <Button type="button" variant="glass" aria-pressed={autoplayNext} className={cn("rounded-full text-sm", autoplayNext ? "border-sky-500/60 text-sky-300" : "")} onClick={() => setAutoplayNext((value) => !value)} data-testid="prime-autoplay-toggle-button">
                <Play className="w-4 h-4 fill-current" /> Lecture auto {autoplayNext ? "ON" : "OFF"}
              </Button>
              <Button type="button" className="rgb-color-exclusion rounded-full border-cyan-300/60 bg-cyan-500/25 text-cyan-100 shadow-lg shadow-cyan-500/20" onClick={goNextRandom} data-testid="prime-next-button">
                Suivant <SkipForward className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="cinema-description-panel mt-8 max-w-5xl mx-auto rounded-[2rem] p-6 sm:p-8">
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2" data-testid="prime-hero-badges-row">
                <Badge className="cinema-chrome-pill">Prime sélection</Badge>
                <Badge variant="outline" className="cinema-chrome-pill">{selectedPrime.format || "Anime"}</Badge>
                {selectedPrime.year && <Badge variant="outline" className="cinema-chrome-pill">{selectedPrime.year}</Badge>}
                {typeof selectedPrime.score === "number" && <Badge variant="outline" className="cinema-chrome-pill">{selectedPrime.score}/100</Badge>}
              </div>

              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="chrome-rgb-text font-display text-3xl sm:text-4xl font-black flex-1" data-testid="prime-hero-anime-title">{displayCardTitle(selectedPrime)}</h3>
                  <TranslateCardButton
                    size="sm"
                    align="end"
                    className="cinema-chrome-control"
                    activeLang={cardLangById[selectedPrime.id] || null}
                    loading={cardTranslator.loading}
                    onTranslate={(lang) => translateCard(selectedPrime, lang)}
                    onClear={() => resetCard(selectedPrime.id)}
                  />
                </div>
                <p className="mt-4 text-base leading-relaxed text-white/72 max-w-4xl" data-testid="prime-hero-anime-description">{displayCardDescription(selectedPrime)}</p>
              </div>

              <div className="flex flex-wrap gap-2" data-testid="prime-smart-badges-row">
                {smartBadges(selectedPrime).map((badge) => (
                  <span key={`${selectedPrime.id}-${badge}`} className="cinema-chrome-pill px-3 py-1.5 text-[11px]">
                    {badge}
                  </span>
                ))}
                {(selectedPrime.genres || []).slice(0, 4).map((genre) => (
                  <span key={`${selectedPrime.id}-${genre}`} className="cinema-chrome-pill px-3 py-1.5 text-[11px]">
                    {genre}
                  </span>
                ))}
              </div>

              {selectedPrime.sources && selectedPrime.sources.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2" data-testid="prime-hero-sources-row">
                  <span className="chrome-rgb-text text-[10px] uppercase tracking-[0.22em] self-center mr-1">Disponible sur ·</span>
                  {selectedPrime.sources.map((src) => (
                    <a
                      key={`hero-src-${src.provider}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "cinema-chrome-pill inline-flex items-center gap-1.5 px-4 py-2 text-[11px] font-semibold transition-colors",
                        src.isNative && "is-active"
                      )}
                      data-testid={`prime-hero-source-${src.provider.replace(/\s+/g, "-").toLowerCase()}`}
                    >
                      {src.provider}
                    </a>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <Button type="button" variant="glass" className="cinema-chrome-pill" onClick={() => toggleWatchTonight(selectedPrime.id)} data-testid="prime-watch-tonight-toggle-button">
                  {watchTonightIds.includes(selectedPrime.id) ? "Retirer de ce soir" : "À regarder ce soir"}
                </Button>
                {selectedPrime.primeUrl && (
                  <Button asChild variant="glass" className="cinema-chrome-pill" data-testid="prime-hero-open-external-button">
                    <a href={selectedPrime.primeUrl} target="_blank" rel="noopener noreferrer">
                      Ouvrir Prime
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* QUICK PLAY STRIP */}
      {quickPlayList.length > 0 && (
        <section className="container mx-auto px-4 lg:px-8 pb-8" data-testid="prime-quick-play-section">
          <div className="mb-4 flex items-center justify-end gap-3">
            <Button variant="ghost" size="sm" onClick={() => setQuickPlayList(shuffleArray(primeAnime).slice(0, 10))} className="text-xs text-sky-400 hover:text-sky-300">
              Rafraîchir
            </Button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-4 snap-x">
            {quickPlayList.map((anime) => {
              const active = selectedPrimeId === anime.id;
              return (
                <button
                  key={`quickplay-${anime.id}`}
                  onClick={() => selectPrimeAnime(anime)}
                  className={cn(
                    "group relative min-w-[160px] w-[160px] sm:min-w-[200px] sm:w-[200px] rounded-2xl overflow-hidden border snap-start transition-all duration-300 text-left",
                    active ? "border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.3)] scale-[1.02]" : "border-white/10 hover:border-white/30"
                  )}
                >
                  <div className="aspect-video bg-black relative">
                    {(anime.banner || anime.cover) ? (
                      <img src={anime.banner || anime.cover} alt={anime.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-zinc-900"><Clapperboard className="text-white/20" /></div>
                    )}
                    {active && <div className="absolute inset-0 bg-sky-500/20 mix-blend-overlay" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-sm font-bold text-white line-clamp-2 leading-tight">{mapGlobalText(anime.title)}</p>
                    </div>
                    {anime.trailerId && (
                      <div className="absolute top-2 right-2 bg-black/60 rounded-full p-1.5 backdrop-blur-md">
                        <Play className="w-3 h-3 text-white ml-0.5" />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {!!watchTonight.length && (
        <section className="container mx-auto px-4 lg:px-8 pb-6" data-testid="prime-watch-tonight-section">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-white">À regarder ce soir</h3>
            <span className="text-xs text-muted-foreground">{watchTonight.length} sélection{watchTonight.length > 1 ? "s" : ""}</span>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {watchTonight.map((anime) => (
              <button
                key={`watch-tonight-${anime.id}`}
                type="button"
                onClick={() => selectPrimeAnime(anime)}
                className="flex min-w-[220px] items-center gap-3 rounded-[1.2rem] border border-white/10 bg-card/60 px-3 py-3 text-left transition-colors hover:border-sky-400/60"
                data-testid={`prime-watch-tonight-chip-${anime.id}`}
              >
                <div className="h-14 w-11 overflow-hidden rounded-lg border border-white/10 bg-black/30">
                  {anime.cover ? <img src={anime.cover} alt={anime.title} className="h-full w-full object-cover" loading="lazy" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-semibold text-white">{mapGlobalText(anime.title)}</p>
                  <p className="mt-1 text-xs text-white/60">{anime.format || "Anime"} · {anime.year || "—"}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {!!recentTrailerGroups.length && (
        <section className="container mx-auto px-4 lg:px-8 pb-6" data-testid="prime-recent-trailers-section">
          <h3 className="mb-3 font-display text-lg font-bold text-white">Reprendre une nouveauté</h3>
          <div className="space-y-4">
            {recentTrailerGroups.map((group) => (
              <div key={group.key}>
                <p className="mb-2 text-xs uppercase tracking-[0.2em] text-white/80">{group.label}</p>
                <div className="flex gap-3 overflow-x-auto pb-2">
                  {group.items.slice(0, 16).map((item) => (
                    <Link key={item.id} to={`/lecture/${item.rubric}/${item.id}`} className="site-mode-pearl-panel w-36 shrink-0 overflow-hidden rounded-xl border" data-testid={`prime-recent-trailer-${item.id}`}>
                      {item.cover ? <img src={item.cover} alt={item.title} loading="lazy" referrerPolicy="no-referrer" className="aspect-[2/3] w-full object-cover" /> : <div className="aspect-[2/3]" />}
                      <p className="line-clamp-2 p-2 text-xs font-semibold text-white">{item.title}</p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {!!resumeLater.length && (
        <section className="container mx-auto px-4 lg:px-8 pb-6" data-testid="prime-resume-later-section">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-display text-lg font-bold text-white">Reprendre plus tard</h3>
            <span className="text-xs text-muted-foreground">Historique local</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {resumeLater.slice(0, 8).map((anime) => (
              <button
                key={`resume-${anime.id}`}
                type="button"
                onClick={() => selectPrimeAnime(anime)}
                className="rounded-full border border-white/10 bg-card/60 px-3 py-2 text-xs text-white/82 transition-colors hover:border-sky-400/60"
                data-testid={`prime-resume-chip-${anime.id}`}
              >
                {mapGlobalText(anime.title)}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="container mx-auto px-4 lg:px-8 pb-16" data-testid="prime-anime-library-section">
        <div className="flex flex-wrap items-center justify-end gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {primeLoading && <span className="text-muted-foreground">Synchronisation…</span>}
            <div className="relative min-w-[190px]">
              <Input value={primeQuery} onChange={(event) => setPrimeQuery(event.target.value)} placeholder="Trouver" className="h-10 rounded-full pl-4 text-sm" data-testid="prime-search-input" />
            </div>
            
            <select value={primeFormat} onChange={(event) => setPrimeFormat(event.target.value)} className="bg-secondary border border-border rounded-full px-3 py-2" aria-label="Filtrer par format" data-testid="prime-format-select">
              <option value="all">Tous les formats</option>
              <option value="tv">Séries TV</option>
              <option value="movie">Films</option>
            </select>

            <select value={primeGenre} onChange={(event) => setPrimeGenre(event.target.value)} className="bg-secondary border border-border rounded-full px-3 py-2" aria-label="Filtrer par genre" data-testid="prime-genre-select">
              <option value="all">Tous les genres</option>
              {primeGenres.map((genre) => (
                <option key={genre} value={genre}>{genre}</option>
              ))}
            </select>
            <select value={primeMood} onChange={(event) => setPrimeMood(event.target.value)} className="bg-secondary border border-border rounded-full px-3 py-2" aria-label="Filtrer par ambiance" data-testid="prime-mood-select">
              <option value="all">Chaque ambiance</option>
              <option value="action">Action</option>
              <option value="feelgood">Feel good</option>
              <option value="dark">Sombre</option>
              <option value="epic">Épique</option>
              <option value="romance">Romance</option>
            </select>
            <button
              type="button"
              onClick={() => setPrimeNativeOnly((v) => !v)}
              aria-pressed={primeNativeOnly}
              className={cn(
                "rounded-full border px-3 py-2 text-xs font-semibold transition-colors",
                primeNativeOnly
                  ? "border-sky-400/60 bg-sky-500/25 text-sky-100 shadow-[0_0_18px_-6px_rgba(56,189,248,0.9)]"
                  : "border-border bg-secondary text-muted-foreground hover:text-white"
              )}
              data-testid="prime-native-only-toggle"
            >
              {primeNativeOnly ? "✓ " : ""}Native Amazon Prime
            </button>
          </div>
        </div>

        {primeProviders.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2" data-testid="prime-provider-chips-row">
            <span className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Plateformes ·</span>
            <button
              type="button"
              onClick={() => setPrimeProvider("all")}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                primeProvider === "all"
                  ? "border-sky-400/60 bg-sky-500/25 text-sky-100"
                  : "border-white/12 bg-white/[0.04] text-white/70 hover:text-white"
              )}
              data-testid="prime-provider-chip-all"
            >
              Total ({primeAnime.length})
            </button>
            {primeProviders.map(({ provider, count }) => (
              <button
                key={provider}
                type="button"
                onClick={() => setPrimeProvider((cur) => (cur === provider ? "all" : provider))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                  primeProvider === provider
                    ? "border-fuchsia-300/60 bg-fuchsia-500/25 text-fuchsia-100"
                    : "border-white/12 bg-white/[0.04] text-white/78 hover:text-white hover:border-white/25"
                )}
                data-testid={`prime-provider-chip-${provider.replace(/\s+/g, "-").toLowerCase()}`}
              >
                <span>{provider}</span>
                <span className="rounded-full bg-black/40 px-1.5 py-0.5 text-[9px] font-bold text-white/80 font-medium">{count}</span>
              </button>
            ))}
          </div>
        )}

        {filteredPrime.length > 0 && (
          <div className="mb-12" data-testid="prime-carousel-3d">
            <TrailerPresentation items={filteredPrime} scope="cinema-anime" onSelect={openFloatingFromCard}>
            <PosterCoverflow
              items={filteredPrime}
              activeId={selectedPrimeId}
              onSelect={(anime: any) => openFloatingFromCard(anime)}
            />
            </TrailerPresentation>
          </div>
        )}

        {!primeLoading && filteredPrime.length === 0 && (
          <div className="py-8 text-center text-sm text-white/60 mb-12">Aucun titre disponible pour ce filtre.</div>
        )}
      </section>

      <CinemaMoviesSection />
      <ServicePromotions videoBackdrop />
    </PageShell>
  );
};

export default PrimeVideo;
