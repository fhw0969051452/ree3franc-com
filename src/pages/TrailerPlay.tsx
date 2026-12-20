import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { trailerSearchImage } from "@/lib/searchMedia";
import PosterCoverflow from "@/components/PosterCoverflow";
import { useNavigate } from "react-router-dom";
import { youtubeVideoId } from "@/lib/youtubeVideoId";
import TrailerVersionChips, { useTrailerVersions } from "@/components/TrailerVersionChips";
import { useVariedDiscoveryCards } from "@/lib/carouselVariety";
import { dailyDirectoryItem, loadDailyCatalogue } from '@/lib/dailyCatalogue';
import { titleImages } from '@/lib/trailerPresentation';
import { cleanSearchMetadata, SITE_BRAND } from "@/lib/seoI18n";
import { PageShell } from "@/components/PageShell";
import "./TrailerPlay.css";

// Dedicated playback page for the trailer long tail: reads the per-rubric
// manifest generated at build time (public/trailer-catalog/<rubric>.json) and
// plays the trailer inline (YouTube embed) or links to the distributor page.
type Entry = { s: string; t: string; y?: string; i: string; g: string; tr: string; d?: string; u?: string };

const ytEmbed = (u = "") => {
  const id = youtubeVideoId(u);
  return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : null;
};
const hasVerifiedUploadDate = (value?: string) =>
  Boolean(value && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)));

const RUBRIC_LABEL: Record<string, string> = {
  films: "Films",
  series: "Séries TV",
  "series-anime": "Séries anime et manga",
  "films-anime": "Films anime",
};

export default function TrailerPlay() {
  const { rubricSlug = "", itemSlug = "" } = useParams();
  const [entry, setEntry] = useState<Entry | null | undefined>(undefined); // undefined = loading
  const [related, setRelated] = useState<Entry[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [releaseDate, setReleaseDate] = useState<string>();
  const discoveries = useVariedDiscoveryCards(related, `trailer-detail:${rubricSlug}:${itemSlug}`);
  const navigate = useNavigate();
  const [picked, setPicked] = useState<string>();
  const versions = useTrailerVersions(entry?.t);
  useEffect(() => { setPicked(undefined); }, [rubricSlug, itemSlug]);

  useEffect(() => {
    let alive = true;
    setEntry(undefined);
    fetch(`/trailer-catalog/${rubricSlug}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("manifest"))))
      .then(async (list: Entry[]) => {
        const daily = (await loadDailyCatalogue()).filter(i => i.rubric === rubricSlug);
        const additions = daily.map(item => { const card = dailyDirectoryItem(item); return { s: item.id, t: item.title, y: item.year, i: item.cover, g: item.genre, tr: card.trailer || '', d: item.description }; });
        const combined = [...additions, ...list];
        if (!alive) return;
        const selected = combined.find(e => e.s === itemSlug);
        setEntry(selected || null);
        setReleaseDate(daily.find(i => i.id === itemSlug)?.releaseDate);
        setRelated(combined.filter(e => e.s !== itemSlug && ytEmbed(e.tr)));
      })
      .catch(() => { if (alive) setEntry(null); });
    return () => { alive = false; };
  }, [rubricSlug, itemSlug]);

  useEffect(() => {
    let live = true; setImages([]);
    if (entry) void titleImages({ id: entry.s, title: entry.t, cover: entry.i, format: rubricSlug.includes('films') ? 'MOVIE' : 'TV' }, rubricSlug.endsWith('-anime')).then(value => { if (live) setImages(value); });
    return () => { live = false; };
  }, [entry, rubricSlug]);

  const embed = entry ? ytEmbed(entry.tr) : null;
  const displayTitle = entry?.t ?? itemSlug.split("-").filter(Boolean).map(word => `${word[0]?.toUpperCase() ?? ""}${word.slice(1)}`).join(" ");

  useEffect(() => {
    if (!entry || !embed || !hasVerifiedUploadDate(entry.u)) return;
    const ld = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: cleanSearchMetadata(`${entry.t} — bande-annonce`),
      description: cleanSearchMetadata(entry.d || `Bande-annonce de ${entry.t} sur ${SITE_BRAND}.`),
      thumbnailUrl: trailerSearchImage(entry.i),
      embedUrl: embed,
      uploadDate: entry.u,
    };
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "ld-trailer-play";
    el.textContent = JSON.stringify(ld).replace(/</g, "\\u003c");
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, [entry, embed]);

  const back = `/repertoire-${rubricSlug}.html`;
  const shown = picked ? `https://www.youtube.com/embed/${picked}?rel=0&modestbranding=1&autoplay=1` : embed;

  return (
    <PageShell className="trailer-app-shell">
    <div className="directory-page trailer-play-page"><div className="directory-inner max-w-4xl">
      <Helmet>
        <title>{cleanSearchMetadata(`Bande-annonce ${entry?.t ?? displayTitle}${entry?.y ? ` (${entry.y})` : ""} | ${SITE_BRAND}`)}</title>
        <meta name="description" content={cleanSearchMetadata(`${entry?.d?.slice(0, 135) || `Bande-annonce de ${entry?.t ?? displayTitle}`} — ${SITE_BRAND}`)} />
        <meta property="og:title" content={cleanSearchMetadata(`Bande-annonce ${entry?.t ?? displayTitle} | ${SITE_BRAND}`)} />
        <meta property="og:description" content={cleanSearchMetadata(`${entry?.d?.slice(0, 135) || `Bande-annonce de ${entry?.t ?? displayTitle}`} — ${SITE_BRAND}`)} />
        {entry === null && <meta name="robots" content="noindex,follow" />}
        {entry === null && <meta name="googlebot" content="noindex,follow" />}
        <meta property="og:url" content={`https://gtgwhte.com/lecture/${rubricSlug}/${itemSlug}`} />
        <meta property="og:image" content={trailerSearchImage(entry?.i)} />
        <meta name="twitter:image" content={trailerSearchImage(entry?.i)} />
        
        <link rel="canonical" href={`https://gtgwhte.com/lecture/${rubricSlug}/${itemSlug}`} />
      </Helmet>
      {entry === undefined && <p className="text-sm opacity-70">Chargement de la bande-annonce…</p>}
      {entry === null && (
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">Bande-annonce {displayTitle} non disponible</h1>
          <p className="text-sm opacity-80">Aucune bande-annonce YouTube vérifiée n’est disponible pour ce titre dans le catalogue actuel.</p>
          <Link to="/selection" className="directory-pill">Ouvrir la Sélection</Link>
        </div>
      )}
      {entry && (
        <article className="space-y-4">
          <p className="directory-kicker">{SITE_BRAND} · BANDE-ANNONCE</p>
          <h1 className="directory-title">
            Bande-annonce {entry.t}
            {entry.y ? ` (${entry.y})` : ""}
          </h1>
          <figure className="relative w-full aspect-video bg-muted rounded-lg overflow-hidden">
            {shown ? (
              <iframe
                key={shown}
                src={shown}
                title={`${entry.t} — bande-annonce`}
                className="absolute inset-0 h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <img src={entry.i} alt={`Bande-annonce ${entry.t}`} className="absolute inset-0 h-full w-full object-cover opacity-40" />
                <p className="directory-pill relative z-10 font-semibold">
                  Aucune bande-annonce YouTube vérifiée n’est disponible pour ce titre.
                </p>
              </div>
            )}
          </figure>
          <TrailerVersionChips data={versions} current={picked} onPick={setPicked} light />
          <p className="text-sm directory-muted">
            {entry.y ? `${entry.y} · ` : ""}
            {entry.g} — lecture de la bande-annonce sur GTGWHTE.
          </p>
          {entry.d && <p className="text-sm leading-relaxed opacity-90">{entry.d}</p>}
          {releaseDate && <p className="directory-muted">Sortie : {releaseDate}</p>}
          {images.length > 0 && <section aria-label={`Images de ${entry.t}`}><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{images.map((url, index) => <a key={url} href={url} target="_blank" rel="noopener noreferrer"><img className="aspect-video w-full rounded-lg object-contain" src={url} alt={`${entry.t} · ${index + 1}`} loading="lazy" /></a>)}</div></section>}
          <p className="flex flex-wrap gap-3 text-sm">
            <a href={back} className="directory-pill">← Retour au répertoire</a>
            <Link to={RUBRIC_LABEL[rubricSlug] === "Films" || rubricSlug === "films-anime" ? "/cinema" : "/selection"} className="directory-pill">
              Ouvrir la rubrique du site
            </Link>
          </p>
        </article>
      )}
      {related.length > 0 && (
        <section aria-label="Autres bandes-annonces" className="mt-10">
          <h2>Autres bandes-annonces · {RUBRIC_LABEL[rubricSlug] ?? "Répertoire"}</h2>
          <PosterCoverflow key={`${rubricSlug}:${itemSlug}`} items={discoveries.slice(0, 25).map((e) => ({ id: e.s, title: e.t, cover: e.i, year: e.y, genre: e.g, description: e.d, trailer: e.tr }))} onSelect={(it) => navigate(`/lecture/${rubricSlug}/${String(it.id)}`)} infinite borderless />
        </section>
      )}
      </div>
    </div>
    </PageShell>
  );
}
