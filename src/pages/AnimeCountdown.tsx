import { useEffect, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useAutoTranslate } from "@/hooks/useAutoTranslate";
import { buildYouTubeEmbedUrl } from "@/lib/youtubeEmbed";
import { API_BASE as API, API_HEADERS } from "@/lib/apiBase";
import { ChevronDown, Zap, Heart, Play, Loader2, X, Languages, Move, VolumeX, AudioLines } from "lucide-react";
import { motion } from "framer-motion";
import NeonFooterBar from "@/components/NeonFooterBar";
import YoutubeBrandCover from "@/components/YoutubeBrandCover";
import TopVideoBanner from "@/components/TopVideoBanner";
import PosterCoverflow from "@/components/PosterCoverflow";
import { translateFree } from "@/lib/freeTranslate";
import { PageShell } from "@/components/PageShell";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import UpcomingTextColors from "@/components/UpcomingTextColors";
import TrailerPresentation from "@/components/TrailerPresentation";
import { Carousel3DSection } from "@/components/Carousel3DSection";

type Media = {
  id: number;
  title: { romaji?: string; english?: string };
  coverImage: { extraLarge?: string; large?: string; color?: string };
  bannerImage?: string;
  nextAiringEpisode?: { airingAt: number; episode: number; timeUntilAiring: number };
  genres?: string[];
  format?: string;
  episodes?: number;
  averageScore?: number;
  description?: string;
  studios?: { nodes?: { name?: string }[] };
  duration?: number;
  season?: string;
  seasonYear?: number;
  trailer?: { id?: string; site?: string } | null;
};

const QUERY = `
query ($page: Int, $perPage: Int) {
  Page(page: $page, perPage: $perPage) {
    media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) {
      id
      title { romaji english }
      coverImage { extraLarge large color }
      bannerImage
      nextAiringEpisode { airingAt episode timeUntilAiring }
      genres
      format
      episodes
      duration
      season
      seasonYear
      averageScore
      description(asHtml: false)
      studios(isMain: true) { nodes { name } }
      trailer { id site }
    }
  }
}`;

const TRAILER_VERSION_LABEL = {
  vostfr: "VOSTFR",
  vf: "VF (Doublage)",
  vo: "VO (Japonais)",
  ensub: "English (Sub)",
  endub: "English Dub",
};
const VERSION_ORDER = ["vostfr", "vf", "vo", "ensub", "endub"];

function formatCountdown(seconds: number) {
  if (seconds <= 0) return "En diffusion";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${d}j ${h.toString().padStart(2, "0")}h ${m.toString().padStart(2, "0")}m ${s.toString().padStart(2, "0")}s`;
}

/**
 * Premium Upcoming Anime Page — with AI interactions, reward system, and futuristic banner
 */
export default function AnimeCountdown() {
  const [items, setItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [selectedAnime, setSelectedAnime] = useState<Media | null>(null);
  const [expandedPlayback, setExpandedPlayback] = useState<Record<number, boolean>>({});
  const [translationLang, setTranslationLang] = useState<string>("fr");
  const [translatedDescriptions, setTranslatedDescriptions] = useState<Record<number, string>>({});
  const TRANSLATION_OPTIONS = [
    { code: "fr", label: "Français" },
    { code: "en", label: "English" },
    { code: "ja", label: "日本語" },
    { code: "es", label: "Español" },
    { code: "de", label: "Deutsch" },
  ];

  const stripHtml = (s?: string) =>
    (s || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim();

  // AI Presenter messages
  // Plus aucune pastille (Tendance, Top-rated, etc.) sur les cartes.
  const smartBadges = (_m: Media): string[] => [];


  const translateText = useCallback(async (text: string, targetLanguage: string) => {
    if (!text) return text;
    try {
      const map = await translateFree([text], targetLanguage);
      return map[text.trim()] || text;
    } catch (err) {
      console.error("Translation failed:", err);
      return text;
    }
  }, []);

  const handleTranslateDescription = useCallback(async (item: Media, lang: string) => {
    const original = item.description || "";
    if (!original) return;
    if (lang === "fr") {
      setTranslationLang("fr");
      return;
    }
    setTranslationLang(lang);
    const translated = await translateText(original, lang);
    setTranslatedDescriptions((prev) => ({ ...prev, [item.id]: translated }));
  }, [translateText]);

  const [floatingPlayer, setFloatingPlayer] = useState<{ x: number; y: number; w: number } | null>(null);
  const [floatingMedia, setFloatingMedia] = useState<Media | null>(null);
  const [floatingMuted, setFloatingMuted] = useState(true);

  const openFloatingFromCard = useCallback((media: Media) => {
    setFloatingMedia(media);
    const w = Math.min(640, window.innerWidth - 24);
    const h = w * (9 / 16);
    setFloatingPlayer({
      x: Math.max(12, (window.innerWidth - w) / 2),
      y: Math.max(64, (window.innerHeight - h) / 2),
      w,
    });
  }, []);

  const startFloatingDrag = useCallback((event: React.PointerEvent) => {
    event.preventDefault();
    setFloatingPlayer((current) => {
      if (!current) return current;
      const startX = event.clientX;
      const startY = event.clientY;
      const origin = current;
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
      return current;
    });
  }, []);

  const fetchData = async () => {
    try {
      const pageNums = Array.from({ length: 20 }, (_, i) => i + 1);
      const dedup = new Map<number, Media>();
      for (let i = 0; i < pageNums.length; i += 4) {
        const batch = pageNums.slice(i, i + 4);
        const results = await Promise.all(
          batch.map((p) =>
            fetch("https://graphql.anilist.co", {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({ query: QUERY, variables: { page: p, perPage: 50 } }),
            }).then((r) => r.json()).catch(() => null)
          )
        );
        let stop = false;
        for (const j of results) {
          const list = j?.data?.Page?.media ?? [];
          if (!list.length) stop = true;
          for (const m of list) {
            if (m.nextAiringEpisode?.airingAt && !dedup.has(m.id)) dedup.set(m.id, m);
          }
        }
        const snapshot = Array.from(dedup.values()).sort(
          (a, b) => (a.nextAiringEpisode?.airingAt ?? 0) - (b.nextAiringEpisode?.airingAt ?? 0)
        );
        setItems(snapshot);
        setLoading(false);
        if (stop) break;
        await new Promise((r) => setTimeout(r, 120));
      }
      const list = Array.from(dedup.values());
      list.sort(
        (a, b) =>
          (a.nextAiringEpisode?.airingAt ?? 0) - (b.nextAiringEpisode?.airingAt ?? 0)
      );
      if (list.length) {
        setItems(list);
        try {
          localStorage.setItem("lovanet.cache.countdown.v2", JSON.stringify(list));
          localStorage.removeItem("lovanet.cache.countdown");
        } catch {
          // ignore cache write failure
        }
      }
    } catch (e) {
      console.error("AniList fetch error", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const c = localStorage.getItem("lovanet.cache.countdown.v2");
      if (c) { setItems(JSON.parse(c)); setLoading(false); }
    } catch {
      // ignore cache read failure
    }
    try {
      const e = localStorage.getItem("lovanet.cache.countdown.expanded");
      if (e) setExpanded(JSON.parse(e));
    } catch {
      // ignore cache read failure
    }
    fetchData();
    const sync = setInterval(fetchData, 1000 * 60 * 3);
    const tick = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    const onFocus = () => fetchData();
    const onVisibility = () => { if (document.visibilityState === "visible") fetchData(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(sync);
      clearInterval(tick);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("lovanet.cache.countdown.expanded", JSON.stringify(expanded));
    } catch {}
  }, [expanded]);
  

  return (
    <PageShell className="min-h-screen pb-20 relative overflow-hidden transition-colors nav-theme-shell">
      <span className="nav-cloud nav-cloud-1" aria-hidden="true" />
      <span className="nav-cloud nav-cloud-2" aria-hidden="true" />
      <span className="nav-cloud nav-cloud-3" aria-hidden="true" />

      {/* Premium Animated Banner with Videos & Decorations */}
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.35)] nav-bar-shell glass3d-panel">
        <div className="relative px-4 md:px-10 py-8">
          <TopVideoBanner
            videos={items
              .filter((m) => m.trailer?.id && m.trailer?.site === "youtube")
              .slice(0, 12)
              .map((m) => ({ id: m.trailer!.id!, title: m.title.english || m.title.romaji }))
            }
          />
        </div>
      </div>



      <header className="relative px-4 md:px-10 pt-10 pb-6 nav-bar-shell nav-theme-shell glass3d-panel">
        <div className="text-center">
          <h1
            className="text-3xl md:text-5xl font-black tracking-wide"
            style={{ color: "#ffffff" }}
          >
            Bientôt -o- Nouveautés
          </h1>
        </div>

      </header>

      <section className="relative px-4 md:px-10 nav-bar-shell nav-theme-shell glass3d-panel p-6">
        {loading && <p className="text-center" style={{ color: "rgba(255,255,255,0.85)" }}>Chargement…</p>}
        {items.length > 0 && (
          <div className="mb-6" data-testid="countdown-carousel-3d">
            <PosterCoverflow
              items={items}
              activeId={floatingMedia?.id}
              onSelect={(media: any) => openFloatingFromCard(media)}
            />
          </div>
        )}
        <UpcomingTextColors>
        <TrailerPresentation items={items} scope="upcoming" onSelect={openFloatingFromCard}>
          {items.length > 0 && <UpcomingAutoReader items={items.slice(0, 20)} />}
        </TrailerPresentation>
        {items.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="upcoming-article-grid">
            {items.slice(0, 30).map((m) => {
              const t = m.title.english || m.title.romaji;
              return (
                <article key={m.id} className="upcoming-glass-card flex gap-3 rounded-lg p-3">
                  <img src={m.coverImage.large || m.coverImage.extraLarge} alt={t} loading="lazy" className="h-28 w-20 shrink-0 rounded-xl object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <h2 className="upcoming-static-text line-clamp-2 text-sm font-bold">{t}</h2>
                    {m.nextAiringEpisode && (
                      <p className="upcoming-static-text text-xs">Ép. {m.nextAiringEpisode.episode} · {new Date(m.nextAiringEpisode.airingAt * 1000).toLocaleDateString()}</p>
                    )}
                    <Button asChild variant="glass" size="sm" className="chrome-rgb-pill rgb-color-exclusion mt-auto w-fit">
                      <Link to={`/prochainement/${m.id}`} data-testid="upcoming-article-open"><span className="upcoming-static-text">Lire la fiche</span></Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        </UpcomingTextColors>
      </section>

      {floatingPlayer && floatingMedia && createPortal(
        <>
          <div
            className="fixed z-[81] flex items-center gap-2"
            style={{ left: floatingPlayer.x, top: Math.max(0, floatingPlayer.y - 40), width: floatingPlayer.w }}
          >
            <button
              type="button"
              onPointerDown={startFloatingDrag}
              className="rgb-color-exclusion flex min-w-0 flex-1 cursor-grab touch-none select-none items-center gap-2 rounded-full border border-cyan-300/60 bg-cyan-500/20 px-3 py-2 text-left font-display text-[11px] text-cyan-100 backdrop-blur-md active:cursor-grabbing"
              data-testid="countdown-floating-player-drag"
            >
              <Move className="h-4 w-4 shrink-0" />
              <span className="truncate">{floatingMedia.title.english || floatingMedia.title.romaji}</span>
            </button>
            <button
              type="button"
              onClick={() => setFloatingMuted((value) => !value)}
              className="sound-orb-btn rgb-color-exclusion inline-flex h-8 w-8 items-center justify-center rounded-full"
              aria-label={floatingMuted ? "Activer le son" : "Couper le son"}
              data-testid="countdown-floating-mute-button"
            >
              {floatingMuted ? <VolumeX className="h-4 w-4" /> : <AudioLines className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setFloatingPlayer(null)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white"
              aria-label="Fermer le lecteur"
              data-testid="countdown-floating-player-close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div
            className="fixed overflow-hidden rounded-[1.5rem] border border-cyan-400/30 bg-black shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]"
            style={{ left: floatingPlayer.x, top: floatingPlayer.y, width: floatingPlayer.w, height: floatingPlayer.w * (9 / 16), zIndex: 80 }}
            data-testid="countdown-floating-player"
          >
            {floatingMedia.trailer?.id ? (
              <iframe
                key={`${floatingMedia.id}-${floatingMuted ? "m" : "s"}`}
                src={buildYouTubeEmbedUrl(floatingMedia.trailer.id, { autoplay: true, muted: floatingMuted, controls: false, playsInline: true })}
                title={floatingMedia.title.english || floatingMedia.title.romaji}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-black text-sm text-white/70">
                Trailer indisponible pour ce titre.
              </div>
            )}
          </div>
        </>,
        document.body,
      )}


      <NeonFooterBar />
    </PageShell>
  );
}

function UpcomingAutoReader({ items }: { items: any[] }) {
  const [index, setIndex] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || items.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), 8000);
    return () => window.clearInterval(id);
  }, [hold, items.length]);
  const current = items[index % items.length];
  const text = useAutoTranslate(String(current?.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  if (!current) return null;
  const title = current.title?.english || current.title?.romaji || "";
  return (
    <div className="mb-8" data-testid="upcoming-auto-reader">
      <Carousel3DSection
        items={items}
        activeId={current.id}
        spacing={0.75}
        paused={hold}
        hint="Les fiches défilent toutes seules — survolez pour lire"
        onSelect={(item) => setIndex(Math.max(0, items.findIndex((x) => x.id === item.id)))}
      />
      <article
        key={current.id}
        onMouseEnter={() => setHold(true)}
        onMouseLeave={() => setHold(false)}
        className="upcoming-glass-card mx-auto mt-4 flex max-w-4xl flex-col gap-4 rounded-2xl p-4 backdrop-blur-xl sm:flex-row"
        data-testid="upcoming-auto-reader-banner"
        aria-live="polite"
      >
        <img src={current.coverImage?.extraLarge || current.coverImage?.large} alt={title} className="h-56 w-40 shrink-0 self-center rounded-xl object-cover" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 className="upcoming-static-text text-xl font-bold">{title}</h2>
          {current.nextAiringEpisode && (
            <p className="upcoming-static-text text-sm">Ép. {current.nextAiringEpisode.episode} · {new Date(current.nextAiringEpisode.airingAt * 1000).toLocaleDateString()}</p>
          )}
          {text && <p className="upcoming-static-text max-h-40 overflow-y-auto text-sm leading-relaxed">{text}</p>}
          <div className="mt-auto flex items-center gap-3">
            <Button asChild variant="glass" size="sm" className="chrome-rgb-pill rgb-color-exclusion w-fit">
              <Link to={`/prochainement/${current.id}`}><span className="upcoming-static-text">Lire la fiche</span></Link>
            </Button>
            <span className="upcoming-static-text text-xs">{index + 1} / {items.length}</span>
          </div>
        </div>
      </article>
    </div>
  );
}
