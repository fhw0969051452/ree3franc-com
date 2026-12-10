import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Layers, X, ExternalLink, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { hasCompleteThemeArticle } from "@/lib/themeArticle";
import ActusShowcase from "@/components/news/ActusShowcase";
import NewsArticleArtwork from "@/components/news/NewsArticleArtwork";
import { supabase } from "@/integrations/supabase/client";
import { useInfiniteCount } from "@/hooks/useInfiniteCount";
import { storyKey } from "@/lib/newsDedupe";

export type NewsTheme = { id: string; label: string; keywords: string[]; sources: string[]; count: number };
export type ThemeArticle = { title: string; link: string; source_name: string; description: string; content?: string; content_complete?: boolean; image: string | null; images?: string[]; keyword: string; published_at?: string };
const loadStaticIndex = () => fetch("/actus/themes/index.json").then((r) => (r.ok ? r.json() : [])).catch(() => []);
/** Daily-collected articles (Lovable Cloud) appended to the published archive, never replacing it. */
async function loadDaily(themeId?: string): Promise<{ theme_id: string; article: ThemeArticle }[]> {
  const rows: { theme_id: string; article: ThemeArticle }[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    let q = supabase.from("theme_news_articles").select("theme_id, article").order("published_at", { ascending: false, nullsFirst: false }).range(from, from + 999);
    if (themeId) q = q.eq("theme_id", themeId);
    const { data, error } = await q;
    if (error || !data?.length) break;
    rows.push(...(data as unknown as { theme_id: string; article: ThemeArticle }[]));
    if (data.length < 1000) break;
  }
  return rows;
}
/** Sources the owner refuses (e.g. L'Équipe) are never shown. */
const isBlockedSource = (a: ThemeArticle) => /lequipe|l['’ ]?[ée]quipe/i.test(`${a?.link || ""} ${a?.source_name || ""}`);
export function mergeThemeArticles(published: ThemeArticle[], daily: ThemeArticle[]) {
  const seen = new Set<string>();
  return [...daily, ...published].filter((a) => {
    if (isBlockedSource(a)) return false;
    const sk = storyKey(a?.title);
    if (!a?.link || seen.has(a.link) || (sk && seen.has(sk))) return false;
    seen.add(a.link); if (sk) seen.add(sk); return true;
  });
}
const loadIndex = async () => {
  const [index, daily] = await Promise.all([loadStaticIndex(), loadDaily().catch(() => [])]);
  return (index as NewsTheme[]).map((t) => ({ ...t, count: t.count + daily.filter((r) => r.theme_id === t.id).length }));
};

export function NewsThemeButton() {
  const [open, setOpen] = useState(false);
  const [themes, setThemes] = useState<NewsTheme[]>([]);
  useEffect(() => { if (open && !themes.length) void loadIndex().then(setThemes); }, [open, themes.length]);
  return (
    <div className="relative z-30 flex shrink-0" data-testid="news-theme-button-wrap">
      <Button type="button" variant="glass" size="icon" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Catégories des articles" title="Catégories des articles" data-testid="news-theme-button"><Layers className="h-4 w-4" /></Button>
      {open && <div className="news-category-menu theme-panel-surface absolute right-0 top-12 z-40 w-[min(92vw,360px)] rounded-lg border border-border p-4 shadow-xl backdrop-blur-xl" role="dialog" aria-label="Catégories des articles" data-testid="news-theme-panel">
        <div className="mb-3 flex justify-end"><Button variant="ghost" size="icon" aria-label="Fermer" onClick={() => setOpen(false)}><X className="h-4 w-4" /></Button></div>
        <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
          {themes.map((t) => <Button asChild variant="glass" key={t.id} className="h-auto justify-start whitespace-normal text-left"><Link to={`/actus/theme/${t.id}`} onClick={() => setOpen(false)} data-testid={`news-theme-${t.id}`}><span data-news-source-lang="fr">{t.label}<span className="block text-xs text-muted-foreground">{t.count} articles</span></span></Link></Button>)}
          {!themes.length && <p className="text-sm text-muted-foreground">Chargement…</p>}
        </div>
      </div>}
    </div>
  );
}

function SourceIcon({ article }: { article: ThemeArticle }) {
  return hasCompleteThemeArticle(article) ? null : <Button asChild variant="glass" size="icon"><a href={article.link} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir l’article original" title="Ouvrir l’article original"><ExternalLink className="h-4 w-4" /></a></Button>;
}

export function NewsThemePage({ themeId }: { themeId: string }) {
  const [theme, setTheme] = useState<NewsTheme | null>(null);
  const [items, setItems] = useState<ThemeArticle[] | null>(null);
  const [kw, setKw] = useState("");
  const [preview, setPreview] = useState<ThemeArticle | null>(null);
  useEffect(() => {
    let alive = true;
    setItems(null); setKw(""); setPreview(null);
    void loadIndex().then((all: NewsTheme[]) => { if (alive) setTheme(all.find((t) => t.id === themeId) || null); });
    void Promise.all([
      fetch(`/actus/themes/${themeId}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      loadDaily(themeId).catch(() => []),
    ]).then(([published, daily]) => { if (alive) setItems(mergeThemeArticles(published, daily.map((r) => r.article))); });
    return () => { alive = false; };
  }, [themeId]);
  const shown = (items || []).filter((a) => !kw || a.keyword === kw);
  const [visible, sentinel] = useInfiniteCount(shown.length, 48, `${themeId}:${kw}`);
  const showcase = useMemo(() => (items || []).filter((a) => !kw || a.keyword === kw).map((a) => ({
    slug: a.link, title: a.title, summary: a.description, content: a.content || a.description,
    image: a.image, images: a.images, source: a.source_name,
    sourceUrl: hasCompleteThemeArticle(a) ? undefined : a.link,
    date: a.published_at && Number.isFinite(Date.parse(a.published_at)) ? a.published_at : null,
  })), [items, kw]);
  return (
    <section className="news-theme-page mx-auto w-full max-w-none space-y-5 px-4 py-10" data-testid="news-theme-page">
      <div className="flex flex-wrap items-center gap-3"><Button asChild variant="glass"><Link to="/actus">← Actus</Link></Button><h1 className="text-2xl font-bold">{theme?.label || "Thème"}</h1></div>
      <div className="grid gap-5 md:grid-cols-[160px_1fr]">
        {theme && <div className="flex flex-col items-stretch gap-2 self-start md:sticky md:top-24" data-testid="news-theme-keywords"><Button variant="glass" onClick={() => setKw("")} aria-pressed={!kw}>Tous</Button>{theme.keywords.filter((k) => items?.some((a) => a.keyword === k)).map((k) => <Button variant="glass" key={k} onClick={() => setKw(k)} aria-pressed={kw === k}>{k}</Button>)}</div>}
        {items === null ? <p>Chargement…</p> : !shown.length ? <p>Aucun article pour ce thème.</p> : <div className="min-w-0 space-y-6"><ActusShowcase articles={showcase} categoryControl={<NewsThemeButton />} /><div className="news-publications-grid news-compact-grid">
          {shown.slice(0, visible).map((a) => <article key={a.link} className="news-publication-card theme-panel-surface overflow-hidden rounded-lg border border-border" data-testid="news-theme-article">
            <NewsArticleArtwork src={a.image} title={a.title} className="aspect-[4/3] w-full object-cover" />
            <div className="space-y-3 p-4"><p className="text-xs text-muted-foreground">{a.source_name} · #{a.keyword}</p><h2 className="font-semibold">{a.title}</h2><p className="text-sm leading-6">{a.description}</p><div className="flex items-center gap-2"><Button variant="glass" size="icon" aria-label={hasCompleteThemeArticle(a) ? "Lire l’article" : "Aperçu"} title={hasCompleteThemeArticle(a) ? "Lire l’article" : "Aperçu"} onClick={() => setPreview(a)}><BookOpen className="h-4 w-4" /></Button><SourceIcon article={a} /></div></div>
          </article>)}
        </div><div ref={sentinel} className="h-8" /></div>}
      </div>
      <Dialog open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}><DialogContent closeLabel="Fermer" className="theme-panel-surface max-h-[90vh] max-w-4xl overflow-y-auto">
        {preview && <><DialogTitle className="pr-8 text-xl leading-snug">{preview.title}</DialogTitle><DialogDescription>{preview.source_name}</DialogDescription>{preview.image && <img src={preview.image} alt={preview.title} className="max-h-80 w-full object-contain" />}<div className="whitespace-pre-line text-base leading-7" data-testid="news-theme-full-text">{preview.content || preview.description}</div><SourceIcon article={preview} /></>}
      </DialogContent></Dialog>
    </section>
  );
}

/** Every collected theme article (published files + daily Cloud rows), deduplicated per theme. */
export async function loadAllThemeArticles(): Promise<{ themes: NewsTheme[]; byTheme: Record<string, ThemeArticle[]> }> {
  const [index, daily] = await Promise.all([loadStaticIndex(), loadDaily().catch(() => [])]);
  const themes = index as NewsTheme[];
  const published = await Promise.all(themes.map((t) => fetch(`/actus/themes/${t.id}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => [])));
  const byTheme: Record<string, ThemeArticle[]> = {};
  themes.forEach((t, i) => { byTheme[t.id] = mergeThemeArticles(published[i] || [], daily.filter((r) => r.theme_id === t.id).map((r) => r.article)); });
  return { themes: themes.map((t) => ({ ...t, count: byTheme[t.id].length })), byTheme };
}

/** Round-robin mix across themes so every category appears evenly. */
export function mixThemes(byTheme: Record<string, ThemeArticle[]>, order: string[]) {
  const out: (ThemeArticle & { theme_id: string })[] = [];
  const seen = new Set<string>();
  const max = Math.max(0, ...order.map((id) => byTheme[id]?.length || 0));
  for (let i = 0; i < max; i++) for (const id of order) {
    const a = byTheme[id]?.[i];
    const sk = storyKey(a?.title);
    if (a?.link && !seen.has(a.link) && !(sk && seen.has(sk))) { seen.add(a.link); if (sk) seen.add(sk); out.push({ ...a, theme_id: id }); }
  }
  return out;
}
