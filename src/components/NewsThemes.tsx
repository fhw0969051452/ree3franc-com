import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layers, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

export type NewsTheme = { id: string; label: string; keywords: string[]; sources: string[]; count: number };
export type ThemeArticle = { title: string; link: string; source_name: string; description: string; content?: string; image: string | null; images?: string[]; keyword: string; published_at?: string };

const loadIndex = () => fetch("/actus/themes/index.json").then((r) => (r.ok ? r.json() : [])).catch(() => []);

/** Bouton extérieur au carrousel ouvrant un panneau des thèmes (style lecteur MP3). */
export function NewsThemeButton() {
  const [open, setOpen] = useState(false);
  const [themes, setThemes] = useState<NewsTheme[]>([]);
  useEffect(() => { if (open && !themes.length) void loadIndex().then(setThemes); }, [open, themes.length]);
  return (
    <div className="relative z-30 mx-auto mb-3 mt-20 flex w-full justify-end" data-testid="news-theme-button-wrap">
      <Button type="button" variant="glass" className="rounded-full text-white" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="news-theme-button">
        <Layers className="mr-2 h-4 w-4" /> Mots-clés
      </Button>
      {open && (
        <div className="theme-panel-surface absolute right-0 top-12 z-40 w-[min(92vw,360px)] rounded-3xl border border-white/15 bg-[rgba(8,12,24,0.82)] p-4 shadow-2xl backdrop-blur-xl" role="dialog" aria-label="Mots-clés des articles" data-testid="news-theme-panel">
          <div className="mb-3 flex items-center justify-between text-white">
            <strong>Mots-clés</strong>
            <button type="button" aria-label="Fermer" onClick={() => setOpen(false)} className="rounded-full bg-white/10 p-1"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
            {themes.map((t) => (
              <Link key={t.id} to={`/actus/theme/${t.id}`} onClick={() => setOpen(false)} className="raised-pill rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white hover:bg-white/15" data-testid={`news-theme-${t.id}`}>
                {t.label}<span className="block text-xs text-white/60">{t.count} articles</span>
              </Link>
            ))}
            {!themes.length && <p className="col-span-2 text-sm text-white/60">Chargement…</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Page d'un thème : articles classés par mot-clé, une source par mot-clé, archive conservée. */
export function NewsThemePage({ themeId }: { themeId: string }) {
  const [theme, setTheme] = useState<NewsTheme | null>(null);
  const [items, setItems] = useState<ThemeArticle[] | null>(null);
  const [kw, setKw] = useState<string>("");
  useEffect(() => {
    setItems(null);
    void loadIndex().then((all: NewsTheme[]) => setTheme(all.find((t) => t.id === themeId) || null));
    fetch(`/actus/themes/${themeId}.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []).then(setItems);
  }, [themeId]);
  const shown = (items || []).filter((a) => !kw || a.keyword === kw);
  return (
    <section className="mx-auto w-full max-w-6xl space-y-5 px-4 py-10" data-testid="news-theme-page">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild variant="glass" className="rounded-full text-white"><Link to="/actus">← Actus</Link></Button>
        <h1 className="text-2xl font-bold text-white">{theme?.label || "Thème"}</h1>
        <NewsThemeButtonInline />
      </div>
      {theme && (
        <div className="flex w-fit flex-col gap-2" data-testid="news-theme-keywords">
          <button type="button" onClick={() => setKw("")} aria-pressed={!kw} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white aria-pressed:bg-white/30">Tous</button>
          {theme.keywords.filter((k) => items?.some((a) => a.keyword === k)).map((k) => (
            <button key={k} type="button" onClick={() => setKw(k)} aria-pressed={kw === k} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white aria-pressed:bg-white/30">{k}</button>
          ))}
        </div>
      )}
      {items === null ? <p className="text-white/60">Chargement…</p> : !shown.length ? <p className="text-white/60">Aucun article pour ce thème.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a, i) => (
            <article key={a.link} className={`theme-panel-surface overflow-hidden rounded-3xl border border-white/10 bg-[rgba(8,12,24,0.6)] text-white transition hover:-translate-y-1 hover:shadow-2xl ${i % 5 === 0 ? "sm:col-span-2" : ""}`} data-testid="news-theme-article">
              {a.image && <img src={a.image} alt={a.title} loading="lazy" className="aspect-video w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />}
              <div className="space-y-2 p-4">
                <p className="text-xs text-white/60">{a.source_name} · #{a.keyword}</p>
                <h2 className="font-semibold">{a.title}</h2>
                <p className="line-clamp-4 text-sm text-white/80">{a.description}</p>
                <a href={a.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm underline">Lire à la source <ExternalLink className="h-3 w-3" /></a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
function NewsThemeButtonInline() { return <div className="ml-auto"><NewsThemeButton /></div>; }
