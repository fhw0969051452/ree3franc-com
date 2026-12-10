import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "./ActusShowcase.css";
import { BookOpen, ExternalLink, Pause, Play, Shuffle, X } from "lucide-react";
import { dailyRedistribution, isUpcoming, type ShowcaseArticle } from "@/lib/actusRotation";
import { Button } from "@/components/ui/button";
import NewsArticleArtwork from "./NewsArticleArtwork";
import AutoRail from "./AutoRail";
import { installNewsCardTilt } from "@/lib/newsCardTilt";
installNewsCardTilt();

/**
 * Vitrine Actus 100 % gratuite : archive statique générée à la publication
 * (flux RSS publics, sans IA ni service payant), redistribuée chaque jour.
 */
const LAYOUTS = ["horizontal", "vertical", "horizontal-reverse", "vertical-wide"] as const;
const dayKey = () => new Date().toISOString().slice(0, 10);
const picsOf = (a: ShowcaseArticle) => [...new Set([a.image, ...(a.images || [])].filter(Boolean) as string[])];
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "");

function useArchive(enabled = true) {
  const [items, setItems] = useState<ShowcaseArticle[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const base = fetch("/actus/archive.json").then((r) => (r.ok ? r.json() : null)).then((d) => (d?.articles || []) as ShowcaseArticle[]).catch(() => [] as ShowcaseArticle[]);
    // Highlight also mixes in every other theme, one article per theme in turn.
    const themed = import("./ThemeMixFeed").then(async ({ loadThemeMixOnce }) => {
      const { mixThemes } = await import("@/components/NewsThemes");
      const { hasCompleteThemeArticle } = await import("@/lib/themeArticle");
      const d = await loadThemeMixOnce();
      return mixThemes(d.byTheme, d.themes.map((t) => t.id)).map((a): ShowcaseArticle => ({
        slug: a.link, title: a.title, summary: a.description, content: a.content || a.description,
        image: a.image, images: a.images, source: a.source_name,
        sourceUrl: hasCompleteThemeArticle(a) ? undefined : a.link, date: a.published_at || null,
      }));
    }).catch(() => [] as ShowcaseArticle[]);
    void base.then((b) => { if (alive && b.length) setItems(dailyRedistribution(b, dayKey())); });
    void Promise.all([base, themed]).then(([b, t]) => {
      if (!alive || !t.length) return;
      const A = dailyRedistribution(b, dayKey()), B = dailyRedistribution(t, dayKey());
      const out: ShowcaseArticle[] = [];
      for (let i = 0; i < Math.max(A.length, B.length); i++) { if (A[i]) out.push(A[i]); if (B[i]) out.push(B[i]); }
      setItems(out);
    });
    return () => { alive = false; };
  }, [enabled]);
  return items;
}

/** Images of one article played in turn while its text is read. */
function ImageReel({ article, className = "" }: { article: ShowcaseArticle; className?: string }) {
  const pics = picsOf(article).filter((src) => !/lovanet-og\.svg|data:image\/svg/i.test(src));
  const [i, setI] = useState(0);
  useEffect(() => { setI(0); }, [article.slug]);
  useEffect(() => {
    if (pics.length < 2) return;
    const t = window.setInterval(() => setI((v) => (v + 1) % pics.length), 4500);
    return () => window.clearInterval(t);
  }, [pics.length, article.slug]);
  if (!pics.length) return <NewsArticleArtwork title={article.title} className={className} />;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {pics.map((src, idx) => (
        <NewsArticleArtwork key={src} src={src} title={article.title}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${idx === i ? "opacity-100 actus-kenburns" : "opacity-0"}`} />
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
            {!article.slug.startsWith("http") && <Button asChild variant="glass" size="icon"><a href={`/actus/${article.slug}.html`} aria-label="Page de l’article" title="Page de l’article"><BookOpen className="h-4 w-4" /></a></Button>}
            {article.sourceUrl && <a href={article.sourceUrl} target="_blank" rel="noopener noreferrer" className="theme-glass-chip inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm text-white" aria-label="Ouvrir la source" title="Ouvrir la source"><ExternalLink className="h-3.5 w-3.5" /></a>}
          </div>
        </div>
        <Button type="button" variant="glass" size="icon" onClick={onClose} aria-label="Fermer" className="news-preview-close absolute right-3 top-3"><X className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

export default function ActusShowcase({ articles, categoryControl }: { articles?: ShowcaseArticle[]; categoryControl?: ReactNode } = {}) {
  const archive = useArchive(!articles);
  const all = articles || archive;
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
  const mosaic = useMemo(() => Array.from({ length: Math.min(24, list.length) }, (_, k) => list[(mosaicStart + k) % list.length]), [list, mosaicStart]);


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
  const vertical = layout.startsWith("vertical");

  return (
    <section className="space-y-5" data-testid="actus-showcase" aria-label="Vitrine des articles">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="ml-auto flex gap-2">
          {categoryControl}
          <Button variant="glass" size="icon" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause" : "Lecture"} title={playing ? "Pause" : "Lecture"} data-testid="actus-showcase-play">
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button variant="glass" size="icon" onClick={shuffle} aria-label="Mélanger" title="Mélanger" data-testid="actus-showcase-shuffle"><Shuffle className="h-4 w-4" /></Button>
        </div>
      </div>

      <article key={`${current.slug}-${layout}`} data-layout={layout} data-testid="actus-showcase-featured"
        className={`theme-panel-surface actus-feature-in grid overflow-hidden rounded-[1.9rem] border border-[var(--theme-border-soft)] ${vertical ? `mx-auto w-full ${layout === "vertical-wide" ? "max-w-5xl" : "max-w-3xl"}` : "md:grid-cols-[1.1fr_1fr]"}`}>
        <ImageReel article={current} className={vertical ? "h-64 sm:h-80" : `min-h-[16rem] md:min-h-[26rem] ${layout === "horizontal-reverse" ? "md:order-2" : ""}`} />
        <div className={`flex min-h-0 flex-col gap-3 p-5 ${vertical ? "h-[22rem]" : "h-[26rem]"}`}>
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
            {isUpcoming(current) && <span className="rounded-full bg-[var(--theme-link)]/25 px-2 py-0.5 font-bold text-white">À venir</span>}
            <span>{current.source}</span><span>·</span><span>{fmt(current.date)}</span>
          </div>
          <h3 className="font-display text-xl font-black leading-tight text-white md:text-2xl">{current.title}</h3>
          <div className="min-h-0 flex-1"><AutoScrollText text={current.content || current.summary} playing={playing} onDone={next} /></div>
          <Button variant="glass" size="icon" onClick={() => setPreview(current)} aria-label="Lire l’article" title="Lire l’article" data-testid="actus-showcase-read"><BookOpen className="h-4 w-4" /></Button>
        </div>
      </article>

      <div className="space-y-5" data-testid="actus-showcase-publications">
      <h2 className="font-display text-3xl font-black text-foreground">Dernières publications</h2>
      <AutoRail testId="actus-showcase-mosaic">
        {mosaic.map((a, k) => {
          return (
            <article key={`${a.slug}-${k}`} className="news-publication-card theme-panel-surface overflow-hidden rounded-lg border border-border text-foreground">
              <ImageReel article={a} className="news-publication-image" />
              <div className="space-y-3 p-5">
                <p className="text-xs text-muted-foreground">{a.source} · {fmt(a.date)}{isUpcoming(a) ? " · À venir" : ""}</p>
                <h3 className="font-display text-xl font-bold">{a.title}</h3>
                <p className="line-clamp-3 text-sm leading-6">{a.summary}</p>
                <Button variant="glass" size="icon" aria-label="Lire l’article" title="Lire l’article" onClick={() => { feature(a); setPreview(a); }}><BookOpen className="h-4 w-4" /></Button>
              </div>
            </article>
          );
        })}
      </AutoRail>
      </div>

      {preview && <FullPreview article={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
