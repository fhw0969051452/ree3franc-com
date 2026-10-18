import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, VolumeX, AudioLines,
  Loader2, ListMusic, Disc3, ListPlus, Upload, Move, Waves, Zap, Trash2,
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

export default function GlassMusicPlayer({ className = "", ambienceCategory }: { className?: string; ambienceCategory?: string }) {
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
  const [tone, setTone] = useState<MusicTone | null>(null);
  const [preloadedIds, setPreloadedIds] = useState<string[]>([]);
  const [preloadedRemoved, setPreloadedRemoved] = useState(true);
  const [mixedPlaylist, setMixedPlaylist] = useState(false);
  const [playlistOrder, setPlaylistOrder] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const mixerRef = useRef<MixerEngine | null>(null);

  const ambientGenres = ambienceCategory ? SITE_AMBIENCE[ambienceCategory] ?? ["ambiance"] : null;
  const tracks = useMemo(() => {
    const list = [...local, ...cloud, ...remote];
    return ambienceCategory ? list.filter(t => (SITE_AMBIENCE[ambienceCategory] ?? ["ambiance"]).includes(t.genre) || t.source === "local") : list;
  }, [local, cloud, remote, ambienceCategory]);
  useEffect(() => {
    if (!ambienceCategory) return;
    audioRef.current?.pause(); setPlaying(false); setIndex(0); setTone(null); setPage(1); setQuery(""); setSearch("");
    setGenre(SITE_AMBIENCE[ambienceCategory]?.[0] ?? "ambiance");
  }, [ambienceCategory]);
  useEffect(() => {
    if (!remote.length) return;
    const nextIds = remote.slice(0, 50).map((item) => item.id);
    setPreloadedIds((previous) => previous.length >= nextIds.length ? previous : nextIds);
  }, [remote]);

  const playlistTracks = useMemo(() => {
    const hidden = !ambienceCategory && preloadedRemoved ? new Set(preloadedIds) : null;
    const available = hidden ? tracks.filter((item) => !hidden.has(item.id)) : tracks;
    if (!mixedPlaylist) return available;
    const byId = new Map(available.map((item) => [item.id, item]));
    const ordered = playlistOrder.map((id) => byId.get(id)).filter((item): item is MusicTrack => Boolean(item));
    const orderedIds = new Set(ordered.map((item) => item.id));
    return [...ordered, ...available.filter((item) => !orderedIds.has(item.id))];
  }, [mixedPlaylist, playlistOrder, preloadedIds, preloadedRemoved, tracks, ambienceCategory]);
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
  }, [genre, page, query]);

  useEffect(() => {
    let cancelled = false;
    getStoredCloudTracks().then((list) => { if (!cancelled && list.length) setCloud(list); }).catch(() => {});
    fetchCloudTracks().then((list) => { if (!cancelled) setCloud(list); }).catch(() => {});
    const idle = window.setTimeout(() => { if (!ambienceCategory) void prefetchAllGenres(); }, 2500);
    return () => { cancelled = true; window.clearTimeout(idle); };
  }, [ambienceCategory]);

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
    const added = Array.from(files).filter((f) => f.type.startsWith("audio/")).map(makeLocalTrack);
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
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  const detachPlayer = useCallback(() => {
    const width = 400;
    const x = Math.max(12, Math.min((window.innerWidth - width) / 2, window.innerWidth - width - 12));
    const y = Math.max(12, window.innerHeight * 0.18);
    setPos({ x, y });
    setFloating(true);
  }, []);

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
      x: Math.max(-40, Math.min(d.origX + dx, window.innerWidth - 80)),
      y: Math.max(-10, Math.min(d.origY + dy, window.innerHeight - 60)),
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

  return (
    <section
      ref={shellRef}
      data-testid="aihub-glass-music-player"
      style={floating ? { position: "fixed", left: pos.x, top: pos.y, width: 400, zIndex: 60 } : undefined}
      className={`glass3d-panel glass3d-surface audio-shell relative w-full rounded-[2.2rem] p-5 sm:p-7 ${playing && !visualizerPaused ? "is-visualizing" : "is-visualizer-paused"} ${className} ${floating ? "max-h-[86vh] overflow-y-auto shadow-2xl" : "overflow-hidden"}`}
    >

      <header className="relative flex items-center justify-end gap-3">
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
            className={`chrome-rgb-pill flex h-10 w-10 cursor-grab touch-none items-center justify-center rounded-full active:cursor-grabbing ${floating ? "is-active" : ""}`}
          >
            <Move className="h-5 w-5" />
          </button>
          <label
            className="glass3d-btn inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-white"
            aria-label="Ajouter mes musiques"
            title="Ajouter mes musiques"
          >
            <Disc3 className="h-5 w-5" />
            <input type="file" accept="audio/*" multiple hidden onChange={(e) => onVisitorFiles(e.target.files)} />
          </label>
          {isAdmin && (
            <label className="glass3d-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Publier (admin)
              <input type="file" accept="audio/*" multiple hidden onChange={(e) => onAdminFiles(e.target.files)} />
            </label>
          )}
        </div>
      </header>


      <div className="relative mt-5 overflow-hidden rounded-[1.6rem] border border-white/12 bg-black/20 audio-visual">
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

      <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        <button type="button" onClick={() => setShuffle((v) => !v)} aria-label="Lecture aléatoire" className={`chrome-rgb-pill h-11 w-11 rounded-full ${shuffle ? "is-active" : ""}`}><Shuffle className="mx-auto h-4 w-4" /></button>
        <button type="button" onClick={goPrev} aria-label="Précédent" className="chrome-rgb-pill h-12 w-12 rounded-full"><SkipBack className="mx-auto h-5 w-5" /></button>
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Lecture"} className="chrome-rgb-pill h-16 w-16 rounded-full">
          {playing ? <Pause className="mx-auto h-7 w-7" /> : <Play className="mx-auto h-7 w-7" />}
        </button>
        <button type="button" onClick={goNext} aria-label="Suivant" className="chrome-rgb-pill h-12 w-12 rounded-full"><SkipForward className="mx-auto h-5 w-5" /></button>
        <button type="button" onClick={() => setRepeat((v) => !v)} aria-label="Répéter" className={`chrome-rgb-pill h-11 w-11 rounded-full ${repeat ? "is-active" : ""}`}><Repeat className="mx-auto h-4 w-4" /></button>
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

      <div className="relative mt-5 flex items-center gap-2">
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

      <div className="chrome-rgb-pill is-panel relative mt-4 max-h-80 overflow-y-auto p-3" data-ambience-category={ambienceCategory}>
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
          <button
            type="button"
            onClick={() => setPreloadedRemoved((value) => !value)}
            disabled={!preloadedIds.length}
            aria-pressed={preloadedRemoved}
            aria-label={preloadedRemoved ? "Rétablir les musiques préchargées" : "Retirer les musiques préchargées"}
            title={preloadedRemoved ? "Rétablir les musiques préchargées" : "Retirer les musiques préchargées"}
            className={`chrome-rgb-pill flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${preloadedRemoved ? "is-active" : ""}`}
          >
            <Trash2 className="h-4 w-4" /><span className="chrome-rgb-text">{preloadedRemoved ? "Préchargées retirées" : "Retirer préchargées"}</span>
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

      <audio
        ref={audioRef}
        crossOrigin="anonymous"
        preload="metadata"
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => { if (repeat) { playTrack(index); } else { goNext(); } }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        hidden
      />
    </section>
  );
}
