import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AudioLines,
  Captions,
  Clapperboard,
  Maximize,
  Move,
  Pause,
  PictureInPicture2,
  PlayCircle,
  SkipForward,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import PosterCoverflow from "@/components/PosterCoverflow";
import { PlayerOverlayControls } from "@/components/PlayerOverlayControls";
import TrailerPresentation from "@/components/TrailerPresentation";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { AudioLanguageSwitcher } from "@/components/AudioLanguageSwitcher";
import { buildYouTubeEmbedUrl } from "@/lib/youtubeEmbed";
import { API_BASE, API_HEADERS } from "@/lib/apiBase";
import { mergeCatalogStore, readCatalogStore } from "@/lib/catalogStore";
import { startFloatingVideoResize } from "@/lib/floatingVideoFrame";
import { dailyMovie, mergeDailyItems, useDailyCatalogue } from '@/lib/dailyCatalogue';

type MovieItem = {
  id: number;
  title: string;
  cover?: string;
  banner?: string;
  year?: number | null;
  format?: string;
  kind?: "movie" | "tv";
  genres?: string[];
  studio?: string;
  platform?: string;
  description?: string;
  externalUrl?: string | null;
  trailerId?: string | null;
};

const VERSION_ORDER = ["vostfr", "vf", "vo", "ensub", "endub"];
const CACHE_KEY = "ree3franc.cache.movies.v1";

const extractIds = (value: any): string[] => {
  if (!Array.isArray(value)) return [];
  return value.map((entry: any) => (typeof entry === "string" ? entry : entry?.id)).filter(Boolean);
};

/**
 * Seconde section Cinéma : films & séries (hors animés déjà présents au-dessus),
 * importés depuis les sources publiques, avec le même carrousel 3D, le même
 * lecteur flottant et les mêmes options de version (doublage / sous-titres).
 */
export const CinemaMoviesSection = () => {
  const [storedItems, setItems] = useState<MovieItem[]>([]);
  const daily = useDailyCatalogue();
  const items = useMemo(() => mergeDailyItems<MovieItem>(storedItems, daily.filter(i => i.rubric === 'films' || i.rubric === 'series').map(dailyMovie), i => i.title), [storedItems, daily]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState<"all" | "movie" | "tv">("all");
  const [genre, setGenre] = useState<string>("all");
  const [studio, setStudio] = useState<string>("all");
  const [platform, setPlatform] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [multiTrailers, setMultiTrailers] = useState<Record<string, any[]>>({});
  const [trailerLang, setTrailerLang] = useState("vostfr");
  const [forceFrSubs, setForceFrSubs] = useState(false);
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const [muted, setMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [floating, setFloating] = useState<{ x: number; y: number; w: number } | null>(null);
  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const playedRef = useRef<Set<number>>(new Set());

  /* ------------------------------ import -------------------------------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await readCatalogStore<MovieItem>("cinema.movies");
        if (!cancelled && stored.length) {
          setItems(stored as MovieItem[]);
          setLoading(false);
        }
      } catch {
        /* ignore */
      }
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        if (!cancelled && Array.isArray(parsed) && parsed.length) {
          setItems((current) => (current.length ? current : parsed));
          setLoading(false);
        }
      } catch {
        /* ignore */
      }

      try {
        const res = await fetch(`${API_BASE}/movies/catalog?limit=20000`, { headers: API_HEADERS });
        const data = await res.json().catch(() => null);
        const fresh: MovieItem[] = Array.isArray(data?.items) ? data.items : [];
        if (!cancelled && fresh.length) {
          try {
            const { all } = await mergeCatalogStore<MovieItem>("cinema.movies", fresh, (item) => item.title);
            setItems(all as MovieItem[]);
          } catch {
            setItems(fresh);
          }
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(fresh.slice(0, 4000)));
          } catch {
            /* ignore */
          }
        }
      } catch (error) {
        console.error("movies catalog sync error", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ------------------------------ filtres ------------------------------- */
  const genres = useMemo(() => {
    const counter = new Map<string, number>();
    for (const item of items) {
      for (const value of item.genres || []) counter.set(value, (counter.get(value) || 0) + 1);
    }
    return Array.from(counter.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40);
  }, [items]);

  const studios = useMemo(() => {
    const counter = new Map<string, number>();
    for (const item of items) {
      const value = (item.studio || "").trim();
      if (value) counter.set(value, (counter.get(value) || 0) + 1);
    }
    return Array.from(counter.entries())
      .filter(([, count]) => count > 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16);
  }, [items]);

  const platforms = useMemo(() => {
    const counter = new Map<string, number>();
    for (const item of items) {
      const value = (item.platform || "").trim();
      if (value) counter.set(value, (counter.get(value) || 0) + 1);
    }
    return Array.from(counter.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 24);
  }, [items]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((item) => {
      if (format !== "all" && item.kind !== format) return false;
      if (genre !== "all" && !(item.genres || []).includes(genre)) return false;
      if (studio !== "all" && (item.studio || "") !== studio) return false;
      if (platform !== "all" && (item.platform || "") !== platform) return false;
      if (needle && !`${item.title} ${item.studio || ""} ${item.platform || ""}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [items, query, format, genre, studio, platform]);

  const selected = useMemo(() => items.find((item) => item.id === selectedId) || null, [items, selectedId]);

  /* --------------------------- bandes-annonces -------------------------- */
  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    const q = `${selected.title}${selected.year ? ` ${selected.year}` : ""}`;
    fetch(`${API_BASE}/prime/multilingual-trailers?q=${encodeURIComponent(q)}`, { headers: API_HEADERS })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const results = data?.results || {};
        setMultiTrailers(results);
        const first = VERSION_ORDER.find((code) => extractIds(results[code]).length > 0);
        setTrailerLang(first || "vo");
      })
      .catch(() => {
        if (!cancelled) setMultiTrailers({});
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  useEffect(() => {
    setCandidateIndex(0);
    setUnavailable(false);
  }, [trailerLang, selectedId]);

  const availableLangs = useMemo(() => {
    const langs = VERSION_ORDER.filter((code) => extractIds(multiTrailers[code]).length > 0);
    return langs.length ? langs : ["vo"];
  }, [multiTrailers]);

  const trailerSources = useMemo<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const code of Object.keys(multiTrailers || {})) {
      const first: any = Array.isArray(multiTrailers[code]) ? multiTrailers[code][0] : null;
      if (first && typeof first !== "string" && first.source) out[code] = first.source;
    }
    return out;
  }, [multiTrailers]);

  const candidates = useMemo(() => extractIds(multiTrailers[trailerLang]), [multiTrailers, trailerLang]);
  const activeTrailerId = candidates.length
    ? candidates[Math.min(candidateIndex, candidates.length - 1)]
    : selected?.trailerId || undefined;

  const handleUnavailable = () => {
    if (candidateIndex + 1 < candidates.length) {
      setUnavailable(false);
      setCandidateIndex(candidateIndex + 1);
    } else {
      setUnavailable(true);
    }
  };

  /* ------------------------------ lecteur ------------------------------- */
  const openFromCard = (item: MovieItem) => {
    setSelectedId(item.id);
    playedRef.current.add(item.id);
    setUnavailable(false);
    setCandidateIndex(0);
    setIsPlaying(true);
    const w = Math.min(560, window.innerWidth - 24);
    const h = w * (9 / 16);
    setFloating({
      x: Math.max(12, (window.innerWidth - w) / 2),
      y: Math.max(12, (window.innerHeight - h) / 2),
      w,
    });
  };

  const toggleFloating = () => {
    if (floating) {
      setFloating(null);
      return;
    }
    const w = Math.min(720, window.innerWidth - 24);
    const h = w * (9 / 16);
    setFloating({
      x: Math.max(12, (window.innerWidth - w) / 2),
      y: Math.max(64, (window.innerHeight - h) / 2),
      w,
    });
  };

  const startDrag = (event: React.PointerEvent) => {
    if (!floating) return;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = floating;
    const h = origin.w * (9 / 16);
    const move = (ev: PointerEvent) => {
      setFloating({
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

  const startResize = (event: React.PointerEvent) => {
    startFloatingVideoResize(event, floating, setFloating);
  };

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo?.();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo?.();
      setIsPlaying(true);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else containerRef.current.requestFullscreen();
  };

  const openPiP = async () => {
    if (!activeTrailerId) return;
    try {
      const dpip = (window as any).documentPictureInPicture;
      if (!dpip?.requestWindow) return;
      const pipWindow = await dpip.requestWindow({ width: 640, height: 360 });
      pipWindow.document.head.innerHTML = `<style>body{margin:0;background:#000;display:flex;height:100vh;}iframe{width:100%;height:100%;border:0;}</style>`;
      pipWindow.document.body.innerHTML = `<iframe src="${buildYouTubeEmbedUrl(activeTrailerId, { autoplay: true, muted: false, controls: true, playsInline: true })}" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
      playerRef.current?.pauseVideo?.();
      setIsPlaying(false);
    } catch (error) {
      console.warn("PiP failed", error);
    }
  };

  const goNextRandom = () => {
    const pool = filtered.length ? filtered : items;
    if (!pool.length) return;
    let candidatesPool = pool.filter((item) => !playedRef.current.has(item.id));
    if (!candidatesPool.length) {
      playedRef.current.clear();
      candidatesPool = pool;
    }
    const next = candidatesPool[Math.floor(Math.random() * candidatesPool.length)];
    playedRef.current.add(next.id);
    setSelectedId(next.id);
    setUnavailable(false);
    setCandidateIndex(0);
    setIsPlaying(true);
  };

  const playerBlock = selected ? (
    <>
      {floating && (
        <div
          className="fixed z-[81] flex items-center gap-2"
          style={{ left: floating.x, top: Math.max(0, floating.y - 40), width: floating.w }}
        >
          <button
            type="button"
            onPointerDown={startDrag}
            className="rgb-color-exclusion flex min-w-0 flex-1 cursor-grab touch-none select-none items-center gap-2 rounded-full border border-cyan-300/60 bg-cyan-500/20 px-3 py-2 text-left font-display text-[11px] text-cyan-100 backdrop-blur-md active:cursor-grabbing"
            data-testid="movies-floating-player-drag"
          >
            <Move className="h-4 w-4 shrink-0" /> <span className="truncate">{selected.title}</span>
          </button>
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="rgb-color-exclusion h-8 w-8 rounded-full border-cyan-300/60 bg-cyan-500/20 text-cyan-100"
            onClick={togglePlay}
            aria-label={isPlaying ? "Mettre en pause" : "Lire"}
          >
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
            data-testid="movies-floating-mute-button"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <AudioLines className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="h-8 w-8 rounded-full text-white"
            onClick={() => setFloating(null)}
            data-testid="movies-floating-player-close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      <div
        ref={containerRef}
        data-testid="movies-main-player"
        className="relative mx-auto aspect-video w-full max-w-[1600px] overflow-hidden rounded-[2rem] border border-sky-500/30 bg-black shadow-[0_40px_120px_-40px_hsl(211_100%_50%/0.5)]"
        style={
          floating
            ? { position: "fixed", left: floating.x, top: floating.y, width: floating.w, maxWidth: floating.w, zIndex: 80 }
            : undefined
        }
      >
        <div className="group relative flex h-full w-full items-center justify-center bg-black">
          {!unavailable && activeTrailerId ? (
            <>
              <YouTubeEmbed
                key={`movies-${trailerLang}-${candidateIndex}-${activeTrailerId}-${forceFrSubs ? "frsub" : "nosub"}`}
                videoId={activeTrailerId}
                title={selected.title}
                captionLang={forceFrSubs || trailerLang === "vostfr" ? "fr" : undefined}
                autoplay
                muted={muted}
                hideControls
                onPlayerReady={(player: any) => {
                  playerRef.current = player;
                  setIsPlaying(true);
                }}
                onUnavailable={handleUnavailable}
                onExhausted={handleUnavailable}
                onPlayerStateChange={(state: number) => {
                  if (state === 1) setIsPlaying(true);
                  else if (state === 2) setIsPlaying(false);
                }}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
              <div className="absolute inset-0 z-10 cursor-pointer" onClick={togglePlay} />
              <PlayerOverlayControls
                isPlaying={isPlaying}
                isMuted={muted}
                onTogglePlay={togglePlay}
                onToggleMute={() => {
                  if (muted) playerRef.current?.unMute?.();
                  else playerRef.current?.mute?.();
                  setMuted((value) => !value);
                }}
              />
            </>
          ) : (
            <div className="relative flex h-full w-full items-end overflow-hidden bg-black" data-testid="movies-player-fallback">
              {selected.cover ? (
                <img src={selected.cover} alt={selected.title} className="absolute inset-0 h-full w-full object-cover opacity-70" loading="lazy" />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Clapperboard className="h-24 w-24 text-white/10" />
                </div>
              )}
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,rgba(0,0,0,0.9))]" />
              <div className="relative z-10 space-y-2 p-6">
                <h3 className="font-display text-2xl font-black text-white">{selected.title}</h3>
                <p className="text-sm text-white/70">Bande-annonce indisponible pour ce titre.</p>
              </div>
            </div>
          )}
          {floating && (
            <Button
              type="button"
              size="icon"
              variant="glass"
              className="chrome-rgb-pill absolute bottom-2 right-2 z-30 h-10 w-10 touch-none cursor-nwse-resize rounded-full"
              onPointerDown={startResize}
              aria-label="Redimensionner le lecteur"
              title="Glisser pour redimensionner"
              data-testid="movies-floating-player-resize"
            >
              <Maximize className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </>
  ) : null;

  return (
    <section className="container mx-auto px-4 pb-20 lg:px-8" data-testid="cinema-movies-section">
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2 text-xs">
        {loading && <span className="text-muted-foreground">Import des films et séries…</span>}
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Trouver"
          className="h-10 w-[190px] rounded-full pl-4 text-sm"
          data-testid="movies-search-input"
        />
        <select
          value={format}
          onChange={(event) => setFormat(event.target.value as any)}
          className="rounded-full border border-border bg-secondary px-3 py-2"
          aria-label="Filtrer par format"
          data-testid="movies-format-select"
        >
          <option value="all">Tous les formats</option>
          <option value="movie">Films</option>
          <option value="tv">Séries</option>
        </select>
        <select
          value={genre}
          onChange={(event) => setGenre(event.target.value)}
          className="rounded-full border border-border bg-secondary px-3 py-2"
          aria-label="Filtrer par catégorie"
          data-testid="movies-genre-select"
        >
          <option value="all">Chaque catégorie</option>
          {genres.map(([value, count]) => (
            <option key={value} value={value}>
              {value} ({count})
            </option>
          ))}
        </select>
        {platforms.length > 0 && (
          <select
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
            className="rounded-full border border-border bg-secondary px-3 py-2"
            aria-label="Filtrer par plateforme"
            data-testid="movies-platform-select"
          >
            <option value="all">Chaque plateforme</option>
            {platforms.map(([value, count]) => (
              <option key={value} value={value}>
                {value} ({count})
              </option>
            ))}
          </select>
        )}
      </div>

      {studios.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2" data-testid="movies-studio-chips-row">
          <button
            type="button"
            onClick={() => setStudio("all")}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
              studio === "all"
                ? "border-sky-400/60 bg-sky-500/25 text-sky-100"
                : "border-white/12 bg-white/[0.04] text-white/70 hover:text-white",
            )}
          >
            Total ({items.length})
          </button>
          {studios.map(([value, count]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStudio((current) => (current === value ? "all" : value))}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                studio === value
                  ? "border-fuchsia-300/60 bg-fuchsia-500/25 text-fuchsia-100"
                  : "border-white/12 bg-white/[0.04] text-white/78 hover:border-white/25 hover:text-white",
              )}
            >
              <span className="max-w-[160px] truncate">{value}</span>
              <span className="rounded-full bg-black/40 px-1.5 py-0.5 text-[9px] font-bold text-white/80">{count}</span>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div className="mb-4 flex flex-wrap items-center gap-2" data-testid="movies-external-player-controls">
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="chrome-rgb-pill h-10 w-10 rounded-full"
            onClick={togglePlay}
            aria-label={isPlaying ? "Mettre en pause" : "Lire"}
          >
            {isPlaying ? <Pause className="h-5 w-5" /> : <PlayCircle className="h-5 w-5" />}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="sound-orb-btn rgb-color-exclusion h-10 w-10 rounded-full"
            onClick={() => {
              if (muted) playerRef.current?.unMute?.();
              else playerRef.current?.mute?.();
              setMuted((value) => !value);
            }}
            aria-label={muted ? "Activer le son" : "Couper le son"}
            data-testid="movies-mute-toggle-button"
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <AudioLines className="h-5 w-5" />}
          </Button>
          <p className="chrome-rgb-text min-w-0 flex-1 truncate px-2 font-display text-sm font-bold sm:text-base" data-testid="movies-external-player-title">
            {selected.title}
          </p>
          {availableLangs.length > 1 && (
            <AudioLanguageSwitcher
              activeLang={trailerLang}
              languages={availableLangs}
              sources={trailerSources}
              className="chrome-rgb-pill h-10"
              onLanguageChange={(lang: string) => {
                setTrailerLang(lang);
                setUnavailable(false);
                setIsPlaying(true);
              }}
            />
          )}
          <Button
            type="button"
            variant="glass"
            className={cn("chrome-rgb-pill h-8 rounded-full px-3 text-xs", forceFrSubs && "is-active")}
            onClick={() => setForceFrSubs((value) => !value)}
            aria-pressed={forceFrSubs}
            data-testid="movies-subtitle-toggle"
          >
            <Captions className="mr-1 h-3.5 w-3.5" /> ST FR
          </Button>
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="chrome-rgb-pill h-10 w-10 rounded-full"
            onClick={openPiP}
            aria-label="Image dans l’image"
          >
            <PictureInPicture2 className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="chrome-rgb-pill h-10 w-10 rounded-full"
            onClick={toggleFullscreen}
            aria-label="Plein écran"
          >
            <Maximize className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="glass"
            className="chrome-rgb-pill h-10 w-10 rounded-full"
            onClick={toggleFloating}
            aria-label={floating ? "Replacer le lecteur" : "Détacher et déplacer le lecteur"}
            data-testid="movies-floating-toggle-button"
          >
            <Move className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            className="chrome-rgb-pill rounded-full px-4"
            onClick={goNextRandom}
            data-testid="movies-next-button"
          >
            Suivant Aléatoire <SkipForward className="ml-1 h-4 w-4" />
          </Button>
        </div>
      )}

      {floating ? createPortal(playerBlock, document.body) : playerBlock}

      {selected && (
        <div className="cinema-description-panel mx-auto mt-8 max-w-5xl rounded-[2rem] p-6 sm:p-8">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline" className="cinema-chrome-pill">{selected.format || "Film"}</Badge>
            {selected.year && <Badge variant="outline" className="cinema-chrome-pill">{selected.year}</Badge>}
            {(selected.genres || []).map((value) => (
              <Badge key={`${selected.id}-${value}`} variant="outline" className="cinema-chrome-pill">{value}</Badge>
            ))}
          </div>
          <h3 className="mt-4 font-display text-2xl font-black sm:text-3xl">{selected.title}</h3>
          {selected.description && (
            <p className="mt-3 max-w-4xl text-base leading-relaxed text-white/72">{selected.description}</p>
          )}
        </div>
      )}

      {filtered.length > 0 && (
        <div className="mt-10" data-testid="movies-carousel-3d">
          <TrailerPresentation items={filtered} scope="cinema" anime={false} onSelect={openFromCard}>
          <PosterCoverflow items={filtered} activeId={selectedId} onSelect={(item: any) => openFromCard(item)} />
          </TrailerPresentation>
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="py-8 text-center text-sm text-white/60">Aucun film ou série pour ce filtre.</div>
      )}
    </section>
  );
};

export default CinemaMoviesSection;
