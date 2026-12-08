import { useEffect, useMemo, useRef, useState } from "react";
import "./ActusShowcase.css";
import { BookOpen, ExternalLink, Pause, Play, Shuffle, X } from "lucide-react";
import { dailyRedistribution, isUpcoming, type ShowcaseArticle } from "@/lib/actusRotation";

/**
 * Vitrine Actus 100 % gratuite : archive statique générée à la publication
 * (flux RSS publics, sans IA ni service payant), redistribuée chaque jour.
 */
const LAYOUTS = ["horizontal", "vertical"] as const;
const dayKey = () => new Date().toISOString().slice(0, 10);
const picsOf = (a: ShowcaseArticle) => [...new Set([a.image, ...(a.images || [])].filter(Boolean) as string[])];
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "");

function useArchive() {
  const [items, setItems] = useState<ShowcaseArticle[]>([]);
  useEffect(() => {
    let alive = true;
    fetch("/actus/archive.json").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (alive && d?.articles) setItems(dailyRedistribution(d.articles, dayKey()));
    }).catch(() => {});
    return () => { alive = false; };
  }, []);
  return items;
}

/** Images of one article played in turn while its text is read. */
function ImageReel({ article, className = "" }: { article: ShowcaseArticle; className?: string }) {
  const pics = picsOf(article);
  const [i, setI] = useState(0);
  useEffect(() => { setI(0); }, [article.slug]);
  useEffect(() => {
    if (pics.length < 2) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % pics.length), 4500);
    return () => window.clearInterval(t);
  }, [pics.length, article.slug]);
  if (!pics.length) return <div className={`bg-white/5 ${className}`} />;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {pics.map((src, idx) => (
        <img key={src} src={src} alt={idx === i ? article.title : ""} loading="lazy" referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${idx === i ? "opacity-100 actus-kenburns" : "opacity-0"}`}
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
      ))}
      {pics.length > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] text-white">{i + 1}/{pics.length}</span>}
    </div>
  );
}

/** Text that scrolls on its own and calls onDone once fully read. */
function AutoScrollText({ text, playing, onDone }: { text: string; playing: boolean; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const hover = useRef(false);
  useEffect(() => { if (ref.current) ref.current.scrollTop = 0; }, [text]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now(); let raf = 0; let doneAt = 0;
    const step = (t: number) => {
      const el = ref.current; const dt = t - last; last = t;
      if (el && !hover.current) {
        const max = el.scrollHeight - el.clientHeight;
        if (el.scrollTop < max - 1) el.scrollTop += dt * 0.028;
        else { doneAt ||= t; if (t - doneAt > 3500) { onDone(); return; } }
      }
      raf = requestAnimationFrame(step);
    };
    const start = window.setTimeout(() => { raf = requestAnimationFrame((t) => { last = t; step(t); }); }, 2500);
    return () => { window.clearTimeout(start); cancelAnimationFrame(raf); };
  }, [playing, text, onDone]);
  return (
    <div ref={ref} onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}
      className="h-full overflow-y-auto whitespace-pre-line pr-2 text-[15px] leading-7 text-white/90 [scrollbar-width:thin]" data-testid="actus-showcase-text">
      {text}
    </div>
  );
}

function FullPreview({ article, onClose }: { article: ShowcaseArticle; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={article.title} onClick={onClose}>
      <div className="theme-panel-surface relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[1.8rem] border border-[var(--theme-border-soft)] md:flex-row" onClick={(e) => e.stopPropagation()} data-testid="actus-showcase-preview">
        <ImageReel article={article} className="h-56 shrink-0 md:h-auto md:w-[45%]" />
        <div className="flex min-h-0 flex-1 flex-col gap-3 p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-white/60">{article.source} · {fmt(article.date)}</p>
          <h3 className="font-display text-2xl font-black text-white">{article.title}</h3>
          <div className="min-h-0 flex-1 overflow-y-auto whitespace-pre-line text-[15px] leading-7 text-white/90">{article.content || article.summary}</div>
          <div className="flex flex-wrap gap-2">
            <a href={`/actus/${article.slug}.html`} className="theme-glass-chip rounded-full px-4 py-2 text-sm text-white">Page de l’article</a>
            {article.sourceUrl && <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="theme-glass-chip inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm text-white">Source <ExternalLink className="h-3.5 w-3.5" /></a>}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Fermer" className="absolute right-3 top-3 rounded-full bg-black/60 p-2 text-white"><X className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export default function ActusShowcase() {
  const all = useArchive();
  const [order, setOrder] = useState<number[]>([]);
  const [featured, setFeatured] = useState(0);
  const [layoutIdx, setLayoutIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [preview, setPreview] = useState<ShowcaseArticle | null>(null);
  const [mosaicStart, setMosaicStart] = useState(0);

  useEffect(() => { setOrder(all.map((_, i) => i)); }, [all]);
  const list = useMemo(() => order.map((i) => all[i]).filter(Boolean), [order, all]);
  const current = list[featured % Math.max(1, list.length)];
  const layout = LAYOUTS[layoutIdx % LAYOUTS.length];
  const mosaic = useMemo(() => Array.from({ length: Math.min(10, list.length) }, (_, k) => list[(mosaicStart + k) % list.length]), [list, mosaicStart]);
  const ribbon = useMemo(() => list.slice(0, 40), [list]);

  // Après lecture complète : article tiré au hasard, disposition alternée, mosaïque renouvelée.
  const next = useMemo(() => () => {
    if (list.length < 2) return;
    setFeatured((f) => { let n = f; while (n === f) n = Math.floor(Math.random() * Math.min(list.length, 120)); return n; });
    setLayoutIdx((v) => v + 1);
    setMosaicStart((v) => (v + 10) % list.length);
  }, [list.length]);

  const shuffle = () => { setOrder((o) => [...o].sort(() => Math.random() - 0.5)); setFeatured(0); setLayoutIdx((v) => v + 1); };
  const feature = (a: ShowcaseArticle) => { const i = list.indexOf(a); if (i >= 0) { setFeatured(i); setLayoutIdx((v) => v + 1); setPlaying(true); } };

  if (!current) return null;
  const vertical = layout === "vertical";

  return (
    <section className="space-y-5" data-testid="actus-showcase" aria-label="Vitrine des articles">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-black text-white">À la une en lecture</h2>
          <p className="text-sm text-white/65">{all.length} articles des sources et des archives, redistribués chaque jour · priorité à ce qui arrive</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setPlaying((p) => !p)} className="theme-glass-chip inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm text-white" data-testid="actus-showcase-play">
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{playing ? "Pause" : "Lecture"}
          </button>
          <button type="button" onClick={shuffle} className="theme-glass-chip inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm text-white" data-testid="actus-showcase-shuffle"><Shuffle className="h-4 w-4" />Mélanger</button>
        </div>
      </div>

      <article key={`${current.slug}-${layout}`} data-layout={layout} data-testid="actus-showcase-featured"
        className={`theme-panel-surface actus-feature-in grid overflow-hidden rounded-[1.9rem] border border-[var(--theme-border-soft)] ${vertical ? "mx-auto max-w-3xl grid-rows-[16rem_1fr]" : "md:grid-cols-[1.1fr_1fr]"}`}>
        <ImageReel article={current} className={vertical ? "h-64" : "min-h-[16rem] md:min-h-[26rem]"} />
        <div className={`flex min-h-0 flex-col gap-3 p-5 ${vertical ? "h-[22rem]" : "h-[26rem]"}`}>
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
            {isUpcoming(current) && <span className="rounded-full bg-[var(--theme-link)]/25 px-2 py-0.5 font-bold text-white">À venir</span>}
            <span>{current.source}</span><span>·</span><span>{fmt(current.date)}</span>
          </div>
          <h3 className="font-display text-xl font-black leading-tight text-white md:text-2xl">{current.title}</h3>
          <div className="min-h-0 flex-1"><AutoScrollText text={current.content || current.summary} playing={playing} onDone={next} /></div>
          <button type="button" onClick={() => setPreview(current)} className="theme-glass-chip inline-flex w-fit items-center gap-1 rounded-full px-4 py-2 text-sm text-white" data-testid="actus-showcase-read"><BookOpen className="h-4 w-4" />Lire tout l’article</button>
        </div>
      </article>

      <div className="grid auto-rows-[9rem] grid-flow-dense grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-5" data-testid="actus-showcase-mosaic">
        {mosaic.map((a, k) => {
          const shape = k % 5 === 0 ? "row-span-2" : k % 5 === 3 ? "col-span-2" : "";
          return (
            <div key={`${a.slug}-${k}`} role="button" tabIndex={0} onClick={() => feature(a)} onDoubleClick={() => setPreview(a)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); feature(a); } }}
              className={`group relative cursor-pointer overflow-hidden rounded-2xl border border-white/10 text-left transition duration-300 hover:z-10 hover:scale-[1.04] hover:shadow-[0_0_28px_var(--theme-link)] focus-visible:scale-[1.04] ${shape}`}>
              <span className="absolute inset-0 block"><ImageReel article={a} className="h-full w-full" /></span>
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3">
                {isUpcoming(a) && <span className="mb-1 inline-block rounded-full bg-[var(--theme-link)]/30 px-2 text-[10px] font-bold text-white">À venir</span>}
                <span className="line-clamp-2 block text-sm font-bold text-white">{a.title}</span>
                <span className="line-clamp-2 block max-h-0 overflow-hidden text-xs text-white/80 transition-all duration-300 group-hover:max-h-12">{a.summary}</span>
              </span>
            </div>
          );
        })}
      </div>

      <div className="actus-ribbon relative overflow-hidden rounded-2xl" data-testid="actus-showcase-ribbon">
        <div className="actus-ribbon-track flex w-max gap-3">
          {[...ribbon, ...ribbon].map((a, k) => (
            <button key={`${a.slug}-r${k}`} type="button" onClick={() => feature(a)} aria-hidden={k >= ribbon.length} tabIndex={k >= ribbon.length ? -1 : 0}
              className={`relative shrink-0 overflow-hidden rounded-xl border border-white/10 text-left transition hover:scale-105 ${k % 2 ? "h-44 w-32" : "h-44 w-64"}`}>
              <img src={picsOf(a)[0]} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 line-clamp-2 bg-black/70 p-2 text-xs font-semibold text-white">{a.title}</span>
            </button>
          ))}
        </div>
      </div>

      {preview && <FullPreview article={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
