import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { trailerSearchImage } from "@/lib/searchMedia";

// Dedicated playback page for the trailer long tail: reads the per-rubric
// manifest generated at build time (public/trailer-catalog/<rubric>.json) and
// plays the trailer inline (YouTube embed) or links to the distributor page.
type Entry = { s: string; t: string; y?: string; i: string; g: string; tr: string; d?: string };

const ytEmbed = (u = "") => {
  const m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0&modestbranding=1` : null;
};

const RUBRIC_LABEL: Record<string, string> = {
  films: "Films",
  series: "Séries TV",
  "series-anime": "Séries anime et manga",
  "films-anime": "Films anime",
};

export default function TrailerPlay() {
  const { rubricSlug = "", itemSlug = "" } = useParams();
  const [entry, setEntry] = useState<Entry | null | undefined>(undefined); // undefined = loading

  useEffect(() => {
    let alive = true;
    setEntry(undefined);
    fetch(`/trailer-catalog/${rubricSlug}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("manifest"))))
      .then((list: Entry[]) => { if (alive) setEntry(list.find((e) => e.s === itemSlug) ?? null); })
      .catch(() => { if (alive) setEntry(null); });
    return () => { alive = false; };
  }, [rubricSlug, itemSlug]);

  const embed = entry ? ytEmbed(entry.tr) : null;

  useEffect(() => {
    if (!entry) return;
    const ld = {
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: `${entry.t} — bande-annonce`,
      description: entry.d || `Bande-annonce de ${entry.t} sur Central 20158.`,
      thumbnailUrl: trailerSearchImage(entry.i),
      uploadDate: `${entry.y || "2024"}-01-01`,
      ...(embed ? { embedUrl: embed, contentUrl: entry.tr } : {}),
    };
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "ld-trailer-play";
    el.textContent = JSON.stringify(ld).replace(/</g, "\\u003c");
    document.head.appendChild(el);
    return () => { el.remove(); };
  }, [entry, embed]);

  const back = `/repertoire-${rubricSlug}.html`;

  return (
    <main className="min-h-screen bg-[#06100c] text-[#e8fff6] px-4 py-8 max-w-3xl mx-auto">
      <Helmet>
        <title>{`Bande-annonce ${entry?.t ?? ""} | Central20158 — ree-3`}</title>
        <meta name="description" content={`${entry?.d?.slice(0, 140) || `Bande-annonce ${entry?.t ?? ""}`} — Central20158, ree-3.com.`} />
        <meta property="og:title" content={`Bande-annonce ${entry?.t ?? ""} | Central20158 — ree-3`} />
        <meta property="og:description" content={`${entry?.d?.slice(0, 140) || `Bande-annonce ${entry?.t ?? ""}`} — Central20158, ree-3.com.`} />
        <meta property="og:url" content={`https://ree-3.com/lecture/${rubricSlug}/${itemSlug}`} />
        <meta property="og:image" content={trailerSearchImage(entry?.i)} />
        <meta name="twitter:image" content={trailerSearchImage(entry?.i)} />
        <link rel="canonical" href={`https://ree-3.com/lecture/${rubricSlug}/${itemSlug}`} />
      </Helmet>
      {entry === undefined && <p className="text-sm opacity-70">Chargement de la bande-annonce…</p>}
      {entry === null && (
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">Bande-annonce introuvable</h1>
          <p className="text-sm opacity-80">Ce titre n'est pas dans le répertoire actuel.</p>
          <Link to="/selection" className="text-[#00ff9d] underline">Ouvrir la Sélection</Link>
        </div>
      )}
      {entry && (
        <article className="space-y-4">
          <h1 className="text-2xl font-semibold text-white">
            Bande-annonce {entry.t}
            {entry.y ? ` (${entry.y})` : ""}
          </h1>
          <figure className="relative w-full aspect-video bg-black rounded-xl overflow-hidden">
            {embed ? (
              <iframe
                src={embed}
                title={`${entry.t} — bande-annonce`}
                className="absolute inset-0 h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <img src={entry.i} alt={`Bande-annonce ${entry.t}`} className="absolute inset-0 h-full w-full object-cover opacity-40" />
                <a
                  href={entry.tr}
                  target="_blank"
                  rel="nofollow noopener"
                  className="relative z-10 rounded-full bg-[#0c1d16]/90 px-6 py-3 text-[#00ff9d] font-semibold border border-[#10b981]/60"
                >
                  ▶ Lire la bande-annonce chez le diffuseur
                </a>
              </div>
            )}
          </figure>
          <p className="text-sm text-[#9fe]">
            {entry.y ? `${entry.y} · ` : ""}
            {entry.g} — lecture de la bande-annonce sur Central 20158.
          </p>
          {entry.d && <p className="text-sm leading-relaxed opacity-90">{entry.d}</p>}
          <p className="text-sm space-x-3">
            <a href={back} className="text-[#00ff9d] underline">← Retour au répertoire</a>
            <Link to={RUBRIC_LABEL[rubricSlug] === "Films" || rubricSlug === "films-anime" ? "/cinema" : "/selection"} className="text-[#22d3ee] underline">
              Ouvrir la rubrique du site
            </Link>
          </p>
        </article>
      )}
    </main>
  );
}
