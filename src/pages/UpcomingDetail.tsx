import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Calendar, Star, Clapperboard } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { buildYouTubeEmbedUrl } from "@/lib/youtubeEmbed";
import { cleanSearchMetadata, SITE_BRAND } from "@/lib/seoI18n";

const CACHE_KEY = "lovanet.cache.countdown.v2";
const QUERY = `query ($id: Int) { Media(id: $id, type: ANIME) { id title { romaji english } coverImage { extraLarge large } bannerImage nextAiringEpisode { airingAt episode } genres format episodes duration season seasonYear averageScore description(asHtml: false) studios(isMain: true) { nodes { name } } trailer { id site } } }`;

const clean = (s?: string) => (s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export default function UpcomingDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [media, setMedia] = useState<any>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const numId = Number(id);
    try {
      const list = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
      const hit = list.find((m: any) => m.id === numId);
      if (hit) setMedia(hit);
    } catch { /* ignore */ }
    fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: QUERY, variables: { id: numId } }),
    })
      .then((r) => r.json())
      .then((j) => { if (j?.data?.Media) setMedia(j.data.Media); else setMissing((m) => m || true); })
      .catch(() => setMissing(true));
  }, [id]);

  const title = media ? media.title?.english || media.title?.romaji : "";
  const description = media
    ? clean(media.description) || `Fiche de ${title} avec les informations et la prochaine diffusion lorsqu’elles sont disponibles.`
    : "";
  const airing = media?.nextAiringEpisode?.airingAt ? new Date(media.nextAiringEpisode.airingAt * 1000) : null;

  return (
    <PageShell className="min-h-screen pb-20 nav-theme-shell">
      {title && (
        <Helmet>
          <title>{cleanSearchMetadata(`${title} | À venir · ${SITE_BRAND}`)}</title>
          <meta name="description" content={cleanSearchMetadata(`${description.slice(0, 135)} — ${SITE_BRAND}`)} />
          <meta property="og:title" content={cleanSearchMetadata(`${title} | À venir · ${SITE_BRAND}`)} />
          <meta property="og:description" content={cleanSearchMetadata(`${description.slice(0, 135)} — ${SITE_BRAND}`)} />
          <meta property="og:url" content={`https://gtgwhte.com${location.pathname}`} />
          <link rel="canonical" href={`https://gtgwhte.com${location.pathname}`} />
        </Helmet>
      )}
      <div className="mx-auto max-w-5xl space-y-6 px-4 pt-8">
        <Button asChild variant="glass" className="w-fit">
          <Link to="/prochainement"><ArrowLeft className="h-4 w-4" /> Retour aux nouveautés</Link>
        </Button>
        {!media && !missing && <p className="text-center text-muted-foreground">Chargement…</p>}
        {!media && missing && <p className="text-center text-muted-foreground">Fiche introuvable.</p>}
        {media && (
          <article className="glass3d-panel nav-bar-shell flex flex-col gap-6 rounded-[2rem] border border-border p-5 backdrop-blur-xl md:flex-row" data-testid="upcoming-detail">
            <img src={media.coverImage?.extraLarge || media.coverImage?.large} alt={title} className="w-full rounded-2xl object-cover md:w-72" />
            <div className="min-w-0 flex-1 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{SITE_BRAND} · Prochaines diffusions</p>
              <h1 className="text-3xl font-black text-foreground md:text-4xl">{title}</h1>
              <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
                {airing && <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" /> Épisode {media.nextAiringEpisode.episode} · {airing.toLocaleString()}</span>}
                {media.averageScore && <span className="inline-flex items-center gap-1"><Star className="h-4 w-4" /> {media.averageScore}%</span>}
                {media.studios?.nodes?.[0]?.name && <span className="inline-flex items-center gap-1"><Clapperboard className="h-4 w-4" /> {media.studios.nodes[0].name}</span>}
              </div>
              {media.genres?.length > 0 && (
                <div className="flex flex-wrap gap-2">{media.genres.map((g: string) => <span key={g} className="cinema-chrome-pill rounded-full px-3 py-1 text-xs">{g}</span>)}</div>
              )}
              <p className="leading-relaxed text-foreground/85">{clean(media.description)}</p>
            </div>
          </article>
        )}
        {media?.trailer?.site === "youtube" && media.trailer.id && (
          <div data-banner-depth className="aspect-video overflow-hidden rounded-[1.5rem] border border-border">
            <iframe src={buildYouTubeEmbedUrl(media.trailer.id, { autoplay: false, muted: false, controls: true, playsInline: true })} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" />
          </div>
        )}
      </div>
    </PageShell>
  );
}
