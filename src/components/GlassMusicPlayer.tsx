import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, VolumeX, AudioLines,
  Loader2, ListMusic, Disc3, ListPlus, Upload, Move, Waves, Zap, Settings2, Grip,
} from "lucide-react";

/** Tons d'ambiance : doux (calme) ou fort (énergique), appliqués aux genres du catalogue. */
type MusicTone = "doux" | "fort";
const TONE_GENRES: Record<MusicTone, string[]> = {
  doux: ["ambiance", "lofi", "jazz", "classique", "cinema", "celtique"],
  fort: ["dubstep", "electro", "rock", "pop", "rock-orchestre", "opera-rock", "metal-orchestre", "voix-feminine", "voix-masculine"],
};

/** Genres chargés lorsqu'un ton est choisi : on puise dans tout le ton, pas dans un seul genre. */
const TONE_FETCH: Record<MusicTone, string[]> = {
  doux: ["ambiance", "lofi", "classique"],
  fort: ["rock-orchestre", "opera-rock", "metal-orchestre", "voix-feminine", "voix-masculine", "rock"],
};
import { prefetchMedia, resolveMediaUrl } from "@/lib/offlineMedia";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { useToast } from "@/hooks/use-toast";
import {
  MUSIC_GENRES, MusicTrack, fetchGenreTracks, fetchCloudTracks, getStoredCloudTracks, prefetchAllGenres,
  makeLocalTrack, uploadCloudTrack,
} from "@/lib/musicLibrary";
import { SITE_AMBIENCE } from "@/lib/siteModeAmbience";
import { updateStudioAudio } from "@/lib/studioAudioBus";
import { Button } from "@/components/ui/button";
import StudioMixerPanel from "@/components/StudioMixerPanel";
import { createMixer, type MixerEngine } from "@/lib/studioMixer";
import {
  DEFAULT_FLOATING_PLAYER_SIZE, DEFAULT_PLAYER_APPEARANCE, PLAYER_SKINS, readPlayerAppearance, savePlayerAppearance,
  type PlayerAppearance, type PlayerLayout, type PlayerSkin,
} from "@/lib/studioPlayerAppearance";



function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec <= 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function shuffledIds(ids: string[]) {
  const result = [...ids];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export default function GlassMusicPlayer({ className = "", ambienceCategory, defaultLayout, emptyCatalogue = false }: { className?: string; ambienceCategory?: string; defaultLayout?: PlayerLayout; emptyCatalogue?: boolean }) {
  const isAdmin = useIsAdmin();
  const { toast } = useToast();

  const [genre, setGenre] = useState(ambienceCategory ? SITE_AMBIENCE[ambienceCategory]?.[0] ?? "ambiance" : MUSIC_GENRES[0].id);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [remote, setRemote] = useState<MusicTrack[]>([]);
  const [cloud, setCloud] = useState<MusicTrack[]>([]);
  const [local, setLocal] = useState<MusicTrack[]>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [visualizerPaused, setVisualizerPaused] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [appearance, setAppearance] = useState<PlayerAppearance>(() => {
    const saved = readPlayerAppearance();
    return defaultLayout ? { ...saved, layout: defaultLayout } : saved;
  });
  const [tone, setTone] = useState<MusicTone | null>(null);
  const [mixedPlaylist, setMixedPlaylist] = useState(false);
  const [playlistOrder, setPlaylistOrder] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const mixerRef = useRef<MixerEngine | null>(null);

  const ambientGenres = ambienceCategory ? SITE_AMBIENCE[ambienceCategory] ?? ["ambiance"] : null;
  const tracks = useMemo(() => {
    const list = emptyCatalogue ? [...local] : [...local, ...cloud, ...remote];
    return ambienceCategory ? list.filter(t => (SITE_AMBIENCE[ambienceCategory] ?? ["ambiance"]).includes(t.genre) || t.source === "local") : list;
  }, [local, cloud, remote, ambienceCategory, emptyCatalogue]);
  useEffect(() => {
    if (!ambienceCategory) return;
    audioRef.current?.pause(); setPlaying(false); setIndex(0); setTone(null); setPage(1); setQuery(""); setSearch("");
    setGenre(SITE_AMBIENCE[ambienceCategory]?.[0] ?? "ambiance");
  }, [ambienceCategory]);

  const playlistTracks = useMemo(() => {
    const hidden = !ambienceCategory ? new Set(remote.map((item) => item.id)) : null;
    const available = hidden ? tracks.filter((item) => !hidden.has(item.id)) : tracks;
    if (!mixedPlaylist) return available;
    const byId = new Map(available.map((item) => [item.id, item]));
    const ordered = playlistOrder.map((id) => byId.get(id)).filter((item): item is MusicTrack => Boolean(item));
    const orderedIds = new Set(ordered.map((item) => item.id));
    return [...ordered, ...available.filter((item) => !orderedIds.has(item.id))];
  }, [mixedPlaylist, playlistOrder, remote, tracks, ambienceCategory]);
  const visibleTracks = useMemo(
    () => (tone ? playlistTracks.filter((t) => TONE_GENRES[tone].includes(t.genre)) : playlistTracks),
    [playlistTracks, tone],
  );
  const track = playlistTracks[index];

  useEffect(() => {
    setIndex((value) => Math.min(value, Math.max(0, playlistTracks.length - 1)));
  }, [playlistTracks.length]);

  // Conserve les premiers titres de la playlist affichée pour l'écoute hors ligne.
  useEffect(() => {
    if (!visibleTracks.length) return;
    const timer = window.setTimeout(() => {
      void prefetchMedia(visibleTracks.slice(0, 10).map((t) => t.url), 10);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [visibleTracks]);

  useEffect(() => {
    if (emptyCatalogue) { setRemote([]); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const apply = (list: MusicTrack[]) => {
      if (cancelled) return;
      setRemote((prev) => (page === 1 ? list : [...prev, ...list.filter((t) => !prev.some((p) => p.id === t.id))]));
    };
    fetchGenreTracks(genre, page, query, apply)
      .then(apply)
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [genre, page, query, emptyCatalogue]);

  useEffect(() => {
    if (emptyCatalogue) { setCloud([]); return; }
    let cancelled = false;
    getStoredCloudTracks().then((list) => { if (!cancelled && list.length) setCloud(list); }).catch(() => {});
    fetchCloudTracks().then((list) => { if (!cancelled) setCloud(list); }).catch(() => {});
    const idle = window.setTimeout(() => { if (!ambienceCategory) void prefetchAllGenres(); }, 2500);
    return () => { cancelled = true; window.clearTimeout(idle); };
  }, [ambienceCategory, emptyCatalogue]);

  const ensureGraph = useCallback(() => {
    const el = audioRef.current;
    if (!el || analyserRef.current) return;
    const browserWindow = window as Window & { webkitAudioContext?: typeof AudioContext };
    const nativeAudioContext = typeof AudioContext === "undefined" ? undefined : AudioContext;
    const AC = nativeAudioContext || browserWindow.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx: AudioContext = new AC();
      const src = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.82;
      analyser.connect(ctx.destination);
      mixerRef.current = createMixer(ctx, src, analyser);
      ctxRef.current = ctx;
      analyserRef.current = analyser;
    } catch {
      // graphe indisponible : lecture normale
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      const ctx2d = canvas.getContext("2d");
      if (!ctx2d) return;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.clearRect(0, 0, w, h);
       const analyser = analyserRef.current;
      const bins = analyser ? analyser.frequencyBinCount : 128;
      const data = new Uint8Array(bins);
       if (analyser && playing && !visualizerPaused) analyser.getByteFrequencyData(data);
      else for (let i = 0; i < bins; i++) data[i] = 0;

      let sum = 0;
      let peak = 0;
      const bars = 72;
      const step = Math.max(1, Math.floor(bins / bars));
      const barW = w / bars;
      // Palette RGB animée, identique au texte du menu.
      const palette = ["#00f0ff", "#7dff9a", "#ffe94a", "#ff7ac6", "#a06bff"];
      const hexMix = (a: string, b: string, f: number) => {
        const pa = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16));
        const pb = [1, 3, 5].map((k) => parseInt(b.slice(k, k + 2), 16));
        const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * f));
        return `rgb(${c[0]},${c[1]},${c[2]})`;
      };
      const rgbAt = (p: number) => {
        const n = palette.length;
        const x = (((p % 1) + 1) % 1) * n;
        const i = Math.floor(x) % n;
        return hexMix(palette[i], palette[(i + 1) % n], x - Math.floor(x));
      };
       const phase = playing && !visualizerPaused ? (performance.now() / 1000) * 0.06 : 0;
      const grad = ctx2d.createLinearGradient(0, 0, w, 0);
      for (let s = 0; s <= 20; s++) grad.addColorStop(s / 20, rgbAt(s / 20 + phase));

      for (let i = 0; i < bars; i++) {
        let v = 0;
        for (let k = 0; k < step; k++) v = Math.max(v, data[i * step + k] || 0);
        sum += v;
        peak = Math.max(peak, v);
      }

      const idle = peak === 0 && !(playing && !visualizerPaused);
      if (idle) {
        // Aucune lecture : canvas vide, pas de pointillés ni d'animation.
        ctx2d.shadowBlur = 0;
      } else if (peak === 0 && track && playing && !visualizerPaused) {
        // La vague n'apparaît que pendant une lecture active.
        const t = performance.now() / 1000;
        ctx2d.strokeStyle = grad;
        ctx2d.lineCap = "round";
        ctx2d.shadowColor = "rgba(0,255,157,0.55)";
        ctx2d.shadowBlur = 14 * dpr;
        for (let pass = 0; pass < 3; pass++) {
          const amp = h * (0.13 - pass * 0.03);
          ctx2d.globalAlpha = 0.9 - pass * 0.28;
          ctx2d.lineWidth = (3.2 - pass * 0.9) * dpr;
          ctx2d.beginPath();
          for (let x = 0; x <= w; x += 3 * dpr) {
            const p = x / w;
            const y = h / 2
              + Math.sin(p * Math.PI * (3.5 + pass * 1.5) + t * (1.4 + pass * 0.6)) * amp
              * (0.65 + 0.35 * Math.sin(t * 0.8 + pass * 1.7));
            if (x === 0) ctx2d.moveTo(x, y); else ctx2d.lineTo(x, y);
          }
          ctx2d.stroke();
        }
        ctx2d.globalAlpha = 1;
      } else {
        for (let i = 0; i < bars; i++) {
          let v = 0;
          for (let k = 0; k < step; k++) v = Math.max(v, data[i * step + k] || 0);
          const norm = v / 255;
          const bh = Math.max(2 * dpr, norm * h * 0.46);
          const x = i * barW + barW * 0.18;
          const bw = barW * 0.64;
          ctx2d.fillStyle = grad;
          ctx2d.shadowColor = "rgba(0,255,157,0.55)";
          ctx2d.shadowBlur = 14 * dpr * (0.3 + norm);
          const r = Math.min(bw / 2, 4 * dpr);
          ctx2d.beginPath();
          ctx2d.roundRect(x, h / 2 - bh, bw, bh * 2, r);
          ctx2d.fill();
        }
      }
      ctx2d.shadowBlur = 0;

      const energy = sum / (bars * 255);
      if (playing) updateStudioAudio({ energy, playing: true, genre: track?.genre || genre, tone });
      const shell = shellRef.current;
      if (shell) {
        shell.style.setProperty("--audio-energy", energy.toFixed(3));
      }
    };
    draw();
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
   }, [genre, playing, tone, track, visualizerPaused]);

  useEffect(() => {
    if (playing) updateStudioAudio({ playing: true, genre: track?.genre || genre, tone });
    return () => { if (playing) updateStudioAudio({ playing: false, energy: 0 }); };
  }, [genre, playing, tone, track?.genre]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = muted ? 0 : volume;
  }, [volume, muted]);

  const playTrack = useCallback(async (i: number) => {
    const el = audioRef.current;
    const next = playlistTracks[i];
    if (!el || !next) return;
    ensureGraph();
    if (ctxRef.current?.state === "suspended") { try { await ctxRef.current.resume(); } catch { /* ignore */ } }
    setIndex(i);
    el.src = await resolveMediaUrl(next.url);
    try { await el.play(); setPlaying(true); } catch { setPlaying(false); }
    // Prépare les titres suivants pour l'écoute sans connexion.
    void prefetchMedia(
      playlistTracks.slice(i, i + 6).map((t) => t.url),
      6,
    );
  }, [ensureGraph, playlistTracks]);

  const toggle = useCallback(async () => {
    const el = audioRef.current;
    if (!el) return;
    if (!el.src && playlistTracks.length) { await playTrack(index); return; }
    ensureGraph();
    if (ctxRef.current?.state === "suspended") { try { await ctxRef.current.resume(); } catch { /* ignore */ } }
    if (el.paused) { try { await el.play(); setPlaying(true); } catch { /* ignore */ } }
    else { el.pause(); setPlaying(false); }
  }, [ensureGraph, index, playTrack, playlistTracks.length]);

  const goNext = useCallback(() => {
    if (!playlistTracks.length) return;
    const i = shuffle ? Math.floor(Math.random() * playlistTracks.length) : (index + 1) % playlistTracks.length;
    playTrack(i);
  }, [index, playTrack, playlistTracks.length, shuffle]);

  const goPrev = useCallback(() => {
    if (!playlistTracks.length) return;
    playTrack((index - 1 + playlistTracks.length) % playlistTracks.length);
  }, [index, playTrack, playlistTracks.length]);

  const mixCurrentPlaylist = useCallback(() => {
    setPlaylistOrder(shuffledIds(playlistTracks.map((item) => item.id)));
    setMixedPlaylist(true);
    setIndex(0);
  }, [playlistTracks]);

  /** Choisit un ton : recharge le catalogue sur les genres du ton (sources libres de droits). */
  const selectTone = useCallback((next: MusicTone) => {
    setTone((prev) => {
      const active = prev === next ? null : next;
      if (active) {
        setQuery("");
        setSearch("");
        setPage(1);
        setGenre(TONE_FETCH[active][0]);
      }
      return active;
    });
  }, []);

  /** « Charger plus » : en mode ton, on avance dans les genres du ton puis on pagine. */
  const loadMore = useCallback(() => {
    if (ambientGenres || tone) {
      const list = ambientGenres ?? (tone ? TONE_FETCH[tone] : []);
      const idx = list.indexOf(genre);
      if (idx >= 0 && idx < list.length - 1) {
        setPage(1);
        setGenre(list[idx + 1]);
        return;
      }
    }
    setPage((p) => p + 1);
  }, [tone, genre, ambientGenres]);

  const onVisitorFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const added = Array.from(files)
      .filter((f) => f.type.startsWith("audio/") || f.type.startsWith("video/"))
      .map(makeLocalTrack);
    if (!added.length) return;
    setLocal((prev) => [...added.filter((a) => !prev.some((p) => p.id === a.id)), ...prev]);
    toast({ title: "Ajouté à votre lecture", description: `${added.length} fichier(s) prêt(s) — lecture locale uniquement.` });
  };

  const onAdminFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("audio/")) continue;
        await uploadCloudTrack(file, genre, "Bibliothèque Central 20158");
      }
      setCloud(await fetchCloudTracks());
      toast({ title: "Musiques publiées", description: "Les titres sont disponibles pour tous les visiteurs." });
    } catch (e: unknown) {
      toast({ title: "Envoi impossible", description: e instanceof Error ? e.message : "Réessayez.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const progress = duration ? (current / duration) * 100 : 0;

  // Lecteur détachable : glisser le bouton de préhension pour le déplacer,
  // clic simple pour le ranger dans la page.
  const [floating, setFloating] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [floatingSize, setFloatingSize] = useState<{ width: number; height: number }>(DEFAULT_FLOATING_PLAYER_SIZE);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; width: number; height: number } | null>(null);

  const detachPlayer = useCallback(() => {
    const width = Math.min(floatingSize.width, window.innerWidth - 24);
    const height = Math.min(floatingSize.height, window.innerHeight - 16);
    const x = Math.max(12, Math.min((window.innerWidth - width) / 2, window.innerWidth - width - 12));
    const y = Math.max(8, Math.min(window.innerHeight * 0.08, window.innerHeight - height - 8));
    setPos({ x, y });
    setFloating(true);
  }, [floatingSize.height, floatingSize.width]);

  const updateAppearance = useCallback((next: PlayerAppearance) => {
    setAppearance(next);
    try {
      savePlayerAppearance(next);
    } catch (error) {
      toast({
        title: "Personnalisation non enregistrée",
        description: error instanceof Error ? error.message : "Le stockage local est indisponible.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const selectSkin = (skinId: PlayerSkin) => {
    const skin = PLAYER_SKINS.find((item) => item.id === skinId);
    if (!skin) return;
    updateAppearance({ ...appearance, skin: skin.id, base: skin.base, accent: skin.accent });
  };

  const onGrabStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!floating) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y, moved: false };
  };

  const onGrabMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
    d.moved = true;
    setPos({
      x: Math.max(8, Math.min(d.origX + dx, window.innerWidth - floatingSize.width - 8)),
      y: Math.max(8, Math.min(d.origY + dy, window.innerHeight - floatingSize.height - 8)),
    });
  };

  const suppressClickRef = useRef(false);
  const onGrabEnd = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (d && !d.moved) {
      suppressClickRef.current = true; // simple clic : on range le lecteur sans le rattacher
      setFloating(false);
    }
  };

  const onResizeStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = { startX: e.clientX, startY: e.clientY, width: floatingSize.width, height: floatingSize.height };
  };
  const onResizeMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const start = resizeRef.current;
    if (!start) return;
    const maxWidth = Math.max(320, window.innerWidth - 16);
    const maxHeight = Math.max(380, window.innerHeight - 16);
    const width = Math.max(320, Math.min(maxWidth, start.width + e.clientX - start.startX));
    const height = Math.max(380, Math.min(maxHeight, start.height + e.clientY - start.startY));
    setFloatingSize({ width, height });
    setPos((currentPos) => ({
      x: Math.max(8, Math.min(currentPos.x, window.innerWidth - width - 8)),
      y: Math.max(8, Math.min(currentPos.y, window.innerHeight - height - 8)),
    }));
  };
  const onResizeEnd = () => { resizeRef.current = null; };

  const playerStyle: React.CSSProperties & Record<`--audio-player-${string}`, string> = {
    ...(floating ? {
      position: "fixed",
      left: pos.x,
      top: pos.y,
      width: Math.min(floatingSize.width, window.innerWidth - 16),
      height: Math.min(floatingSize.height, window.innerHeight - 16),
      zIndex: 60,
    } : {}),
    "--audio-player-base": appearance.base,
    "--audio-player-accent": appearance.accent,
    "--audio-player-opacity": `${appearance.opacity}%`,
    "--audio-player-depth": `${appearance.depth}px`,
  };

  return (
    <section
      ref={shellRef}
      data-testid="aihub-glass-music-player"
      data-player-floating={floating}
      data-audio-skin={appearance.skin}
      data-player-layout={appearance.layout}
      style={playerStyle}
      className={`glass3d-panel glass3d-surface audio-shell audio-player-custom relative w-full rounded-[2.2rem] p-5 sm:p-7 ${playing && !visualizerPaused ? "is-visualizing" : "is-visualizer-paused"} ${className} ${floating ? "overflow-y-auto shadow-2xl" : "overflow-hidden"}`}
    >

      <header className="audio-player-header relative flex items-center justify-end gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={onGrabStart}
            onPointerMove={onGrabMove}
            onPointerUp={onGrabEnd}
            onPointerCancel={onGrabEnd}
            onClick={() => {
              if (suppressClickRef.current) { suppressClickRef.current = false; return; }
              if (!floating) detachPlayer();
            }}
            aria-label={floating ? "Déplacer le lecteur (glisser) — cliquer pour le ranger" : "Détacher et déplacer le lecteur"}
            title={floating ? "Glisser pour déplacer — cliquer pour ranger" : "Déplacer le lecteur"}
            className={`chrome-rgb-pill flex h-9 w-9 cursor-grab touch-none items-center justify-center rounded-full active:cursor-grabbing ${floating ? "is-active" : ""}`}
          >
            <Move className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setAppearanceOpen((open) => !open)}
            aria-expanded={appearanceOpen}
            aria-controls="studio-player-appearance"
            aria-label="Personnaliser le style et la disposition du lecteur"
            title="Personnaliser le lecteur"
            data-testid="studio-player-appearance-toggle"
            className={`chrome-rgb-pill flex h-9 w-9 items-center justify-center rounded-full ${appearanceOpen ? "is-active" : ""}`}
          >
            <Settings2 className="h-4 w-4" />
          </button>
          <label
            className="glass3d-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white"
            aria-label="Ajouter mes musiques"
            title="Ajouter mes musiques"
          >
            <Disc3 className="h-4 w-4" />
            <input type="file" accept="audio/*,video/*,.mp3,.wav,.m4a,.ogg,.opus,.flac,.aac,.mp4,.m4v,.mov,.webm,.mkv,.avi,.ts" multiple hidden onChange={(e) => onVisitorFiles(e.target.files)} />
          </label>
          {isAdmin && (
            <label className="glass3d-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold text-white">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Publier (admin)
              <input type="file" accept="audio/*" multiple hidden onChange={(e) => onAdminFiles(e.target.files)} />
            </label>
          )}
        </div>
      </header>

      {appearanceOpen && <section id="studio-player-appearance" className="audio-player-appearance mt-4 rounded-3xl p-4 sm:p-5" aria-label="Personnalisation du lecteur">
        <div className="mb-3 flex items-center gap-2 text-sm font-extrabold">
          <Settings2 className="h-4 w-4" /> Ambiance et disposition
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5" role="group" aria-label="Dix ambiances 3D du lecteur">
          {PLAYER_SKINS.map((skin) => (
            <button
              key={skin.id}
              type="button"
              onClick={() => selectSkin(skin.id)}
              aria-pressed={appearance.skin === skin.id}
              data-testid={`studio-player-skin-${skin.id}`}
              className="audio-player-skin flex min-h-12 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-bold"
              style={{ background: "linear-gradient(145deg, rgb(255 255 255 / .18), rgb(255 255 255 / .06))", borderColor: "rgb(255 255 255 / .62)" }}
            >
              <span className="h-5 w-5 shrink-0 rounded-full border border-white/80 shadow-[inset_0_1px_2px_rgba(255,255,255,.7),0_2px_6px_rgba(0,0,0,.2)]" style={{ background: `color-mix(in srgb, ${skin.accent} 24%, white)` }} />
              {skin.label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="text-xs font-bold sm:col-span-2" role="group" aria-label="Disposition du lecteur">
            <span className="mb-2 block">Orientation et format</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                ["vertical", "Portrait", "Visuel en haut, commandes dessous"],
                ["horizontal", "Deux colonnes", "Commandes et mixeur côte à côte"],
                ["compact", "Compact", "Panneau réduit, commandes essentielles"],
              ] as const satisfies readonly [PlayerLayout, string, string][]).map(([layout, label, description]) => (
                <button
                  key={layout}
                  type="button"
                  onClick={() => updateAppearance({ ...appearance, layout })}
                  aria-pressed={appearance.layout === layout}
                  title={description}
                  className="audio-player-layout rounded-2xl border px-2 py-3 text-center text-xs font-bold"
                  data-testid={`studio-player-layout-${layout}`}
                >
                  <span className="block">{label}</span>
                  <span className="mt-1 block text-[10px] font-medium opacity-70">{description}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center justify-between gap-3 text-xs font-bold">
            Teinte du verre
          <input type="color" value={appearance.base} onChange={(event) => updateAppearance({ ...appearance, skin: "custom", base: event.target.value })} aria-label="Teinte du verre du lecteur" className="h-10 w-14 cursor-pointer rounded-lg border border-white/40 bg-transparent p-1" />
          </label>
          <label className="text-xs font-bold">
            Relief 3D : {appearance.depth}
            <input type="range" min={0} max={60} value={appearance.depth} onChange={(event) => updateAppearance({ ...appearance, depth: Number(event.target.value) })} aria-label="Relief 3D du lecteur" className="audio-range mt-2 h-8 w-full" />
          </label>
          <label className="text-xs font-bold">
            Transparence : {appearance.opacity} %
            <input type="range" min={8} max={70} value={appearance.opacity} onChange={(event) => updateAppearance({ ...appearance, opacity: Number(event.target.value) })} aria-label="Transparence du lecteur" className="audio-range mt-2 h-8 w-full" />
          </label>
          <button type="button" onClick={() => updateAppearance(DEFAULT_PLAYER_APPEARANCE)} className="chrome-rgb-pill min-h-11 self-end rounded-full px-4 text-sm font-bold">
            Réinitialiser le style
          </button>
        </div>
        {floating && <p className="mt-3 text-xs font-semibold opacity-80">Lecteur flottant : environ 480 × 640 px, comme un panneau de menu. Faites glisser la poignée pour le déplacer ou le coin inférieur droit pour le redimensionner.</p>}
      </section>}

      <div className="audio-visual relative mt-5 overflow-hidden rounded-[1.6rem] border border-white/12 bg-black/20">
        <canvas ref={canvasRef} className="block h-32 w-full sm:h-40" />
        <button
          type="button"
          onClick={() => setVisualizerPaused((value) => !value)}
          aria-label={visualizerPaused ? "Reprendre l’animation" : "Mettre l’animation en pause"}
          title={visualizerPaused ? "Reprendre l’animation" : "Mettre l’animation en pause"}
          className="chrome-rgb-pill absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full"
        >
          {visualizerPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/45 to-transparent" />
        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-[11px] font-bold text-white/85">
          <span className="chrome-rgb-text">{formatTime(current)}</span>
          <span className="chrome-rgb-text truncate px-3 text-center text-sm">{track?.title || "Aucune piste"}</span>
          <span className="chrome-rgb-text">{formatTime(duration)}</span>
        </div>
      </div>

      <div
        className="audio-seek relative mt-4 h-3 w-full cursor-pointer overflow-hidden rounded-full"
        onClick={(e) => {
          const el = audioRef.current;
          if (!el || !duration) return;
          const rect = e.currentTarget.getBoundingClientRect();
          el.currentTime = ((e.clientX - rect.left) / rect.width) * duration;
        }}
      >
        <div className="audio-seek-fill h-full" style={{ width: `${progress}%` }} />
      </div>

      <div className="audio-transport relative mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <button type="button" onClick={() => setShuffle((v) => !v)} aria-label="Lecture aléatoire" className={`chrome-rgb-pill h-8 w-8 rounded-full ${shuffle ? "is-active" : ""}`}><Shuffle className="mx-auto h-3.5 w-3.5" /></button>
        <button type="button" onClick={goPrev} aria-label="Précédent" className="chrome-rgb-pill h-9 w-9 rounded-full"><SkipBack className="mx-auto h-4 w-4" /></button>
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"} className="chrome-rgb-pill h-14 w-14 rounded-full">
          {playing ? <Pause className="mx-auto h-6 w-6" /> : <Play className="mx-auto h-6 w-6" />}
        </button>
        <button type="button" onClick={goNext} aria-label="Suivant" className="chrome-rgb-pill h-9 w-9 rounded-full"><SkipForward className="mx-auto h-4 w-4" /></button>
        <button type="button" onClick={() => setRepeat((v) => !v)} aria-label="Répéter" className={`chrome-rgb-pill h-8 w-8 rounded-full ${repeat ? "is-active" : ""}`}><Repeat className="mx-auto h-3.5 w-3.5" /></button>
        <div className="chrome-rgb-pill ml-1 flex items-center gap-2 rounded-full px-3 py-2">
          <button type="button" onClick={() => setMuted((v) => !v)} aria-label="Son" className="sound-orb-btn h-8 w-8 text-white">
            {muted ? <VolumeX className="h-4 w-4" /> : <AudioLines className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => { setMuted(false); setVolume(Number(e.target.value)); }}
            className="audio-range h-1 w-24"
            aria-label="Volume"
          />
        </div>
      </div>

      <StudioMixerPanel getEngine={() => { ensureGraph(); return mixerRef.current; }} audio={audioRef.current} />

      <div className="audio-search relative mt-5 flex items-center gap-2">
        <div className="chrome-rgb-pill flex flex-1 items-center gap-2 rounded-full px-4 py-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); setQuery(search); } }}
            placeholder="Trouver"
            className="chrome-rgb-text w-full bg-transparent text-sm font-semibold placeholder:text-white/50 focus:outline-none"
          />
        </div>
      </div>

      <div className="audio-playlist chrome-rgb-pill is-panel relative mt-4 max-h-80 overflow-y-auto p-3" data-ambience-category={ambienceCategory}>
        <div className="chrome-rgb-text mb-2 flex items-center gap-2 px-2 text-[11px] font-bold uppercase tracking-wide">
          <ListMusic className="h-4 w-4" /> Playlist ambiance
        </div>

        {ambientGenres && <div className="mb-3 flex flex-wrap justify-center gap-2" data-testid="ambience-genres">
          {ambientGenres.map(id => <Button key={id} variant="ghost" className={`chrome-rgb-pill ${genre === id ? "is-active" : ""}`} aria-pressed={genre === id} onClick={() => { setGenre(id); setPage(1); setQuery(""); setSearch(""); }} data-genre={id}>{MUSIC_GENRES.find(g => g.id === id)?.label ?? id}</Button>)}
        </div>}
        <div className="mb-3 flex items-center justify-center gap-2" role="group" aria-label="Filtrer par ton" hidden={Boolean(ambienceCategory)}>
          <button
            type="button"
            onClick={() => selectTone("doux")}
            aria-pressed={tone === "doux"}
            aria-label="Ton doux"
            title="Ton doux"
            className={`chrome-rgb-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${tone === "doux" ? "is-active" : ""}`}
          >
            <Waves className="h-4 w-4" /><span className="chrome-rgb-text">Ton doux</span>
          </button>
          <button
            type="button"
            onClick={() => selectTone("fort")}
            aria-pressed={tone === "fort"}
            aria-label="Ton fort"
            title="Ton fort"
            className={`chrome-rgb-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${tone === "fort" ? "is-active" : ""}`}
          >
            <Zap className="h-4 w-4" /><span className="chrome-rgb-text">Ton fort</span>
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Options de playlist">
          <button
            type="button"
            onClick={mixCurrentPlaylist}
            aria-pressed={mixedPlaylist}
            aria-label="Mélanger la playlist"
            title="Mélanger la playlist"
            className={`chrome-rgb-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${mixedPlaylist ? "is-active" : ""}`}
          >
            <Shuffle className="h-4 w-4" /><span className="chrome-rgb-text">Mélanger</span>
          </button>
        </div>

        {visibleTracks.map((t) => {
          const i = playlistTracks.findIndex((p) => p.id === t.id);
          return (
          <button
            key={t.id}
            type="button"
            onClick={() => playTrack(i)}
            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition ${i === index ? "bg-white/15" : "hover:bg-white/8"}`}
          >
            <span className="min-w-0">
              <span className={`block truncate text-sm font-bold ${i === index ? "chrome-rgb-text" : "text-white"}`}>{t.title}</span>
              <span className={`block truncate text-[11px] font-semibold ${i === index ? "chrome-rgb-text" : "text-white/65"}`}>{t.artist} · {t.source === "local" ? "mon fichier" : t.source === "cloud" ? "bibliothèque" : t.genre}</span>
            </span>
            {i === index && playing && <span className="audio-eq" aria-hidden><i /><i /><i /></span>}
          </button>
          );
        })}
        {!visibleTracks.length && !loading && <p className="p-4 text-sm font-semibold text-white/70">Aucun titre pour cette exploration.</p>}
        <div className="mt-2 flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={loading}
            aria-label="Charger plus de titres"
            title="Charger plus de titres"
            className="chrome-rgb-pill rounded-full p-2.5"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListPlus className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className={track?.kind === "video" ? "audio-video-stage mt-4 overflow-hidden rounded-2xl border border-white/15 bg-black" : "hidden"}>
        <video
          ref={audioRef}
          crossOrigin="anonymous"
          preload="metadata"
          playsInline
          onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onEnded={() => { if (repeat) { playTrack(index); } else { goNext(); } }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="max-h-[46vh] w-full bg-black object-contain"
        />
      </div>
      {floating && <button
        type="button"
        onPointerDown={onResizeStart}
        onPointerMove={onResizeMove}
        onPointerUp={onResizeEnd}
        onPointerCancel={onResizeEnd}
        onKeyDown={(event) => {
          if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return;
          event.preventDefault();
          const delta = event.shiftKey ? 48 : 16;
          const widthChange = event.key === "ArrowRight" ? delta : event.key === "ArrowLeft" ? -delta : 0;
          const heightChange = event.key === "ArrowDown" ? delta : event.key === "ArrowUp" ? -delta : 0;
          setFloatingSize((size) => ({
            width: Math.max(320, Math.min(window.innerWidth - 16, size.width + widthChange)),
            height: Math.max(380, Math.min(window.innerHeight - 16, size.height + heightChange)),
          }));
        }}
        aria-label="Redimensionner le lecteur"
        title="Glisser pour régler la largeur et la hauteur · flèches au clavier"
        className="audio-player-resize absolute bottom-2 right-2 z-20 flex h-11 w-11 touch-none cursor-nwse-resize items-center justify-center rounded-xl"
        data-testid="studio-player-resize"
      >
        <Grip className="h-5 w-5" />
      </button>}
    </section>
  );
}
