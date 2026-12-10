import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { loadAllThemeArticles, mixThemes, type NewsTheme, type ThemeArticle } from "@/components/NewsThemes";
import NewsArticleArtwork from "./NewsArticleArtwork";
import AutoRail from "./AutoRail";
import { useInfiniteCount } from "@/hooks/useInfiniteCount";

let cache: Promise<{ themes: NewsTheme[]; byTheme: Record<string, ThemeArticle[]> }> | null = null;
export const loadThemeMixOnce = () => (cache ||= loadAllThemeArticles());

export function ThemeMiniCard({ article, label }: { article: ThemeArticle; label?: string }) {
  return (
    <article className="news-publication-card theme-panel-surface overflow-hidden rounded-lg border border-border" data-testid="news-mix-card">
      <a href={article.link} target="_blank" rel="noopener noreferrer" className="block">
        <NewsArticleArtwork src={article.image} title={article.title} className="aspect-[4/3] w-full object-cover" />
        <div className="space-y-3 p-4">
          <p className="text-xs">{label && <span className="news-theme-label">{label}</span>} {article.source_name}</p>
          <h3>{article.title}</h3>
          <p>{article.description}</p>
          <ExternalLink className="h-3.5 w-3.5 text-white/70" aria-label="Ouvrir l’article" />
        </div>
      </a>
    </article>
  );
}

/** Main Actus mix: one auto-scrolling rail per theme, then an infinite harmonious mix of all themes. */
export default function ThemeMixFeed() {
  const [data, setData] = useState<{ themes: NewsTheme[]; byTheme: Record<string, ThemeArticle[]> } | null>(null);
  useEffect(() => { let alive = true; void loadThemeMixOnce().then((d) => alive && setData(d)); return () => { alive = false; }; }, []);
  const mixed = useMemo(() => (data ? mixThemes(data.byTheme, data.themes.map((t) => t.id)) : []), [data]);
  const labels = useMemo(() => Object.fromEntries((data?.themes || []).map((t) => [t.id, t.label])), [data]);
  const [count, sentinel] = useInfiniteCount(mixed.length, 48);
  if (!data) return <p className="py-6 text-center text-white/60">Chargement des thèmes…</p>;
  return (
    <section className="space-y-6" data-testid="actus-theme-mix">
      {data.themes.filter((t) => data.byTheme[t.id]?.length).map((t) => (
        <div key={t.id} className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-black text-white" data-news-source-lang="fr">{t.label}</h2>
            <Link to={`/actus/theme/${t.id}`} className="text-xs text-white/70 hover:text-white">{data.byTheme[t.id].length} →</Link>
          </div>
          <AutoRail testId={`actus-theme-rail-${t.id}`}>
            {data.byTheme[t.id].slice(0, 20).map((a) => <ThemeMiniCard key={a.link} article={a} label={t.label} />)}
          </AutoRail>
        </div>
      ))}
      <h2 className="font-display text-2xl font-black text-white">Tous les thèmes · {mixed.length}</h2>
      <div className="news-publications-grid news-compact-grid" data-testid="actus-theme-mix-grid">
        {mixed.slice(0, count).map((a) => <ThemeMiniCard key={a.link} article={a} label={labels[a.theme_id]} />)}
      </div>
      <div ref={sentinel} className="h-8" />
    </section>
  );
}
