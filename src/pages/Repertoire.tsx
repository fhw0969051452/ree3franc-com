import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { BookOpen, ChevronLeft, ChevronRight, Film, LayoutGrid, Pause, Play, Search } from 'lucide-react';
import { PageShell } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import DragScroller from '@/components/DragScroller';
import PosterCoverflow from '@/components/PosterCoverflow';
import { buildYouTubeEmbedUrl } from '@/lib/youtubeEmbed';
import { DIRECTORY_RUBRICS, directoryVideoId, filterDirectory, type DirectoryItem } from '@/lib/repertoire';
import { cleanSynopsis, importedVersion, titleImages } from '@/lib/trailerPresentation';
import { cleanSearchMetadata, SITE_BRAND } from '@/lib/seoI18n';
import { useLocale } from '@/contexts/LocaleContext';
import TrailerVersionChips, { useTrailerVersions } from '@/components/TrailerVersionChips';
import { useVariedDiscoveryCards } from '@/lib/carouselVariety';
import { dailyDirectoryItem, mergeDailyItems, useDailyCatalogue } from '@/lib/dailyCatalogue';

const PAGE_SIZE = 24;
export default function Repertoire() {
  const [params, setParams] = useSearchParams();
  const rubric = DIRECTORY_RUBRICS.some(r => r.slug === params.get('rubric')) ? params.get('rubric') || 'films' : 'films';
  const { locale } = useLocale();
  const [storedItems, setItems] = useState<DirectoryItem[]>([]);
  const daily = useDailyCatalogue();
  const items = useMemo(() => mergeDailyItems(storedItems, daily.filter(i => i.rubric === rubric).map(dailyDirectoryItem), i => i.title), [storedItems, daily, rubric]);
  const [query, setQuery] = useState(params.get('q') || '');
  const [genre, setGenre] = useState('');
  const [onlyTrailers, setOnlyTrailers] = useState(false);
  const [page, setPage] = useState(1);
  const [columns, setColumns] = useState(4);
  const LAYOUTS = [['pleine', 'Pleine page'], ['colonne', 'Colonne'], ['carrousel', 'Carrousel']] as const;
  const [layout, setLayout] = useState<'pleine' | 'colonne' | 'carrousel'>(() => {
    try { const v = localStorage.getItem('directory-layout'); return v === 'colonne' || v === 'carrousel' ? v : 'pleine'; } catch { return 'pleine'; }
  });
  const chooseLayout = (next: 'pleine' | 'colonne' | 'carrousel') => {
    setLayout(next);
    try { localStorage.setItem('directory-layout', next); } catch { /* session only */ }
  };
  const [rotating, setRotating] = useState(true);
  const [selected, setSelected] = useState<DirectoryItem | null>(null);
  const [gallery, setGallery] = useState<string[]>([]);
  const [dubbed, setDubbed] = useState(false);
  const [picked, setPicked] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const pageRail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setFailed(false); setItems([]); setGenre(''); setPage(1);
    const read = async (url: string) => { const response = await fetch(url, { signal: controller.signal }); if (!response.ok) throw new Error('Catalogue indisponible'); return response.json(); };
    read(`/directory-catalog/${rubric}.json`).then(async (manifest: { parts: string[] }) => (await Promise.all(manifest.parts.map(read))).flat() as DirectoryItem[]).then(setItems).catch(() => { if (!controller.signal.aborted) setFailed(true); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [rubric]);
  useEffect(() => { setPage(1); }, [query, genre, onlyTrailers]);
  useEffect(() => { pageRail.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [page]);
  const filtered = useMemo(() => filterDirectory(items, query, genre, onlyTrailers), [items, query, genre, onlyTrailers]);
  const genres = useMemo(() => [...new Set(items.map(i => i.genre))].filter(Boolean).sort((a,b) => a.localeCompare(b)), [items]);
  const trailers = useMemo(() => filtered.filter(i => directoryVideoId(i.trailer)), [filtered]);
  const trailerRail = useVariedDiscoveryCards(trailers, `directory-rail:${rubric}`);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const activePage = Math.min(page, pages);
  const shown = filtered.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE);
  const open = (item: DirectoryItem) => { setDubbed(false); setPicked(undefined); setSelected(item); };
  const versions = useTrailerVersions(selected?.title);
  const dub = selected ? importedVersion({ id: selected.id, title: selected.title }, locale) : undefined;
  const video = selected ? picked || (dubbed && dub ? dub : directoryVideoId(selected.trailer)) : undefined;
  useEffect(() => {
    let live = true; setGallery([]);
    if (selected) void titleImages({ id: selected.id, title: selected.title, cover: selected.cover, format: selected.rubric.includes('films') ? 'MOVIE' : 'TV' }, selected.rubric.endsWith('-anime')).then(images => { if (live) setGallery(images); });
    return () => { live = false; };
  }, [selected]);
  const isEnglish = locale === 'en';
  const pageTitle = isEnglish ? `Movies, series and anime directory | ${SITE_BRAND}` : `Répertoire de films, séries et anime | ${SITE_BRAND}`;
  const pageDescription = isEnglish
    ? `Browse films, series and anime by title, genre and year in the ${SITE_BRAND} directory.`
    : `Parcourez les films, séries et anime du Répertoire ${SITE_BRAND} par titre, genre et année.`;
  return <PageShell><Helmet><title>{cleanSearchMetadata(pageTitle)}</title><meta name="description" content={cleanSearchMetadata(pageDescription)} /><link rel="canonical" href="https://gtgwhte.com/repertoire" /><meta property="og:title" content={cleanSearchMetadata(pageTitle)} /><meta property="og:description" content={cleanSearchMetadata(pageDescription)} /></Helmet>
    <div className="directory-page repertoire-white-text" data-layout={layout} dir={locale === 'ar' ? 'rtl' : 'ltr'}><div className="directory-inner">
      <header><p className="directory-kicker">{SITE_BRAND} · COLLECTION</p><h1 className="directory-title">{isEnglish ? 'Directory' : 'Répertoire'}</h1><p className="directory-muted">{isEnglish ? 'Films, series and anime · posters and trailers' : 'Films, séries et anime · affiches et bandes-annonces'}</p></header>
      <DragScroller className="directory-rubrics flex gap-3 py-4" aria-label="Rubriques du Répertoire">{DIRECTORY_RUBRICS.map(r => <Button key={r.slug} variant="glass" className="directory-pill" aria-pressed={rubric === r.slug} onClick={() => { setParams({ rubric: r.slug }); setQuery(''); }}><Film />{r.name}</Button>)}</DragScroller>
      <div className="directory-toolbar"><div className="directory-search"><Search className="h-5 w-5" /><Input aria-label="Rechercher dans le Répertoire" placeholder="Titre, résumé, année…" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm"><Switch checked={onlyTrailers} onCheckedChange={setOnlyTrailers} />Bandes-annonces</label>
        <div className="flex items-center gap-1" role="group" aria-label="Mode d'affichage">{LAYOUTS.map(([value, name]) => <Button key={value} variant="glass" className="directory-pill text-xs" aria-pressed={layout === value} onClick={() => chooseLayout(value)}>{name}</Button>)}</div>
        <Button className="directory-pill" variant="glass" size="icon" title={rotating ? 'Pause du carrousel' : 'Lecture du carrousel'} aria-label={rotating ? 'Pause du carrousel' : 'Lecture du carrousel'} onClick={() => setRotating(v => !v)}>{rotating ? <Pause /> : <Play />}</Button>
      </div>
      <DragScroller className="flex gap-2 pb-4" aria-label="Genres"><Button variant="glass" className="directory-pill" aria-pressed={!genre} onClick={() => setGenre('')}>Tous les genres</Button>{genres.map(g => <Button key={g} variant="glass" className="directory-pill" aria-pressed={genre === g} onClick={() => setGenre(g)}>{g}</Button>)}</DragScroller>
      {loading ? <p className="py-16 directory-muted" role="status">Chargement du répertoire…</p> : failed ? <p role="alert">Le catalogue est indisponible. <a href={`/repertoire-${rubric}.html`}>Ouvrir les fiches du répertoire</a></p> : <>
        {trailers.length > 0 && <section aria-label="Carrousel de bandes-annonces"><PosterCoverflow key={rubric} items={trailers} onSelect={open} infinite autoRotate={rotating} borderless className="repertoire-coverflow" /><DragScroller className="directory-banner" aria-label="Bandes-annonces à découvrir">{trailerRail.slice(0, 20).map(item => <div key={item.id} className="directory-banner-item"><Button data-no-glass variant="ghost" className="h-auto w-full p-0" aria-label={`Bande-annonce ${item.title}`} onClick={() => open(item)}><img src={item.cover} alt={item.title} loading="lazy" /></Button><p>{item.title}</p></div>)}</DragScroller></section>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4"><h2>{DIRECTORY_RUBRICS.find(r => r.slug === rubric)?.name} <span className="directory-muted text-sm">· {filtered.length.toLocaleString(locale)} titres</span></h2><label className="hidden items-center gap-3 md:flex"><LayoutGrid className="h-4 w-4" /><Slider className="w-28" aria-label="Densité des cartes" min={3} max={5} step={1} value={[columns]} onValueChange={([n]) => setColumns(n)} /></label></div>
        {!filtered.length && <p className="py-12 directory-muted">Aucun titre trouvé.</p>}
        {(() => { const cards = shown.map(item => { const hasTrailer = Boolean(directoryVideoId(item.trailer)); return <article className="directory-card" key={item.id}><Button data-no-glass variant="ghost" className="directory-poster" aria-label={`Découvrir ${item.title}`} onClick={() => open(item)}><img src={item.cover} alt={item.title} loading="lazy" /></Button><h3>{item.title}</h3><p className="directory-muted text-xs">{[item.year, item.genre].filter(Boolean).join(' · ')}</p><p className="directory-summary">{cleanSynopsis(item.description) || 'Résumé indisponible.'}</p><Button variant="glass" className="directory-pill text-xs" onClick={() => open(item)}>{hasTrailer ? <Play /> : <BookOpen />}{hasTrailer ? 'Bande-annonce' : 'Découvrir'}</Button></article>; });
          return layout === 'carrousel'
            ? <DragScroller className="directory-reel" aria-label="Affiches en carrousel défilant">{cards.concat(cards)}</DragScroller>
            : <div className={`directory-grid ${columns === 3 ? 'md:!grid-cols-3' : columns === 5 ? 'md:!grid-cols-5' : ''}`}>{cards}</div>; })()}
        {filtered.length > 0 && <nav className="directory-pagination" aria-label="Pages du Répertoire"><Button variant="glass" className="directory-pill" size="icon" aria-label="Page précédente" disabled={activePage === 1} onClick={() => setPage(activePage - 1)}><ChevronLeft /></Button><div ref={pageRail} className="min-w-0 flex-1"><DragScroller>{Array.from({ length: pages }, (_, i) => <Button key={i} variant="glass" className="directory-pill" aria-current={activePage === i + 1 ? 'page' : undefined} onClick={() => setPage(i + 1)}>{i + 1}</Button>)}</DragScroller></div><Button variant="glass" className="directory-pill" size="icon" aria-label="Page suivante" disabled={activePage === pages} onClick={() => setPage(activePage + 1)}><ChevronRight /></Button></nav>}
        <a href={`/repertoire-${rubric}.html`} className="directory-muted text-sm">Répertoire par catégorie ↗</a>
      </>}
    </div></div>
    <Dialog open={Boolean(selected)} onOpenChange={value => { if (!value) setSelected(null); }}><DialogContent className="directory-page repertoire-white-text directory-dialog max-w-3xl" closeLabel="Fermer"><DialogTitle>{selected?.title}</DialogTitle><DialogDescription>{[selected?.year, selected?.genre].filter(Boolean).join(' · ')}</DialogDescription>{video && <div className="aspect-video overflow-hidden rounded-lg"><iframe className="h-full w-full border-0" title={`Bande-annonce ${selected?.title}`} src={buildYouTubeEmbedUrl(video, { autoplay: true, muted: false, controls: true, playsInline: true })} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen /></div>}{selected?.trailer && !video && !versions.versions.length && <p className="directory-muted" role="status">Aucune bande-annonce YouTube vérifiée n’est disponible pour ce titre.</p>}<TrailerVersionChips data={versions} current={picked} onPick={setPicked} light />{dub && <Button variant="glass" className="directory-pill" aria-pressed={dubbed} onClick={() => { setPicked(undefined); setDubbed(v => !v); }}>{dubbed ? 'Version originale' : 'Version doublée'}</Button>}<p>{cleanSynopsis(selected?.description) || 'Résumé indisponible.'}</p>{gallery.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={`Images de ${selected?.title}`}>{gallery.map((url, index) => <a key={url} href={url} target="_blank" rel="noopener noreferrer"><img className="aspect-video w-full rounded-lg object-contain" src={url} alt={`${selected?.title} · ${index + 1}`} loading="lazy" /></a>)}</div>}</DialogContent></Dialog>
  </PageShell>;
}