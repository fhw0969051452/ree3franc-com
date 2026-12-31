// Builds the crawlable, JavaScript-free directory (public/repertoire*.html) from the
// cached catalogue (scripts/data/repertoire-*.json, refreshed by fetch-repertoire-data.ts).
// Rubrics stacked in order → categories → A-Z cards (poster + title + trailer), paginated.
import { readFileSync, existsSync, readdirSync, rmSync, mkdirSync } from "node:fs";
import { relative, resolve } from "node:path";
import searchImage from "../src/assets/search/central-search-default.png.asset.json";
import { SITE_ALIASES } from "../src/lib/siteAliases";
import { SITE_BRAND, cleanRubricSeo, cleanSearchMetadata } from "../src/lib/seoI18n";
import { loadState, saveState, syncState, signature, lastmodDate } from "./lib/trailer-state.mjs";
import { youtubeVideoId } from "../src/lib/youtubeVideoId";
import { writeTrailerDiscovery } from "./trailer-discovery.mjs";
import { writeFileAtomically } from "./lib/writeFileAtomically.mjs";
import titleGalleries from "../src/data/titleGalleries.json";
import { trailerRelatedShorts } from "../src/lib/trailerRelatedShorts";
import { mediaDisplayTitle } from "../src/lib/mediaDisplayTitle";

const BASE = "https://gtgwhte.com";
const DEFAULT_SEARCH_IMAGE = `${BASE}${searchImage.url}`;
const PUB = resolve(process.env.REPERTOIRE_PUBLIC ?? "public");
const DATA = resolve(process.env.REPERTOIRE_DATA ?? "scripts/data");
const PER_PAGE = 100;
const VERIFY = ["nRA_Yjav-lJh3q9ecwEhKlnszV76VzD1mlrFUX8fXak"];
function cleanStructuredMetadata(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cleanStructuredMetadata);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        ["name", "headline", "description", "keywords", "alternativeHeadline"].includes(key) && typeof child === "string"
          ? cleanSearchMetadata(child)
          : cleanStructuredMetadata(child),
      ]),
    );
  }
  return value;
}

type Item = {
  title: string;
  year?: string;
  uploadDate?: string;
  summary?: string;
  image: string;
  genre: string;
  trailer?: string;
  kind: string;
  _play?: string;
};
type Rubric = { slug: string; name: string; intro: string; items: Item[]; schema: string };
const hasVerifiedUploadDate = (value?: string) =>
  Boolean(value && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value)));

const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[<>&"']/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const clip = (s = "", n = 180) => (s.length > n ? s.slice(0, n).trim() + "…" : s);
const clipMetaDescription = (value: string, max = 160) => {
  if (value.length <= max) return value;
  const clipped = value.slice(0, max - 1);
  const boundary = clipped.lastIndexOf(" ");
  return `${clipped.slice(0, boundary > 0 ? boundary : max - 1).trim()}…`;
};
function directoryDescription(name: string, count: number) {
  const base = `${name} : ${count} titres GTGWHTE. Affiches et genres sur les fiches ; résumés et bandes-annonces selon disponibilité.`;
  const endings = [
    " Ouvrez chaque fiche pour plus de détails.",
    " Découvrez le contenu des fiches.",
    " Consultez les fiches.",
    " Voir les fiches.",
    " Explorez.",
  ];
  const ending = endings.find((candidate) => {
    const length = base.length + candidate.length;
    return length >= 150 && length <= 160;
  });
  return clipMetaDescription(ending ? `${base}${ending}` : base);
}
const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "autres";
const load = (n: string): Item[] => {
  const dir = DATA;
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => new RegExp(`^repertoire-${n}(-\\d+)?\\.json$`).test(f))
    .flatMap((f) => JSON.parse(readFileSync(resolve(dir, f), "utf8")));
};
const dedupe = (l: Item[]) => {
  const s = new Set<string>();
  return l.filter((i) => {
    const k = `${i.title}|${i.year}`.toLowerCase();
    if (!i.title || s.has(k)) return false;
    s.add(k);
    return true;
  });
};
const pageUrl = (r: string, n: number) => `/repertoire-${r}${n > 1 ? `-${n}` : ""}.html`;
// Pre-render the trailer long tail so crawlers receive title metadata without
// waiting for client-side JavaScript, while leaving room under the 50,000-file
// publish limit for the rest of the static site.
const MAX_TRAILER_PAGES = Math.max(0, Number(process.env.MAX_TRAILER_PAGES ?? 45000));
const ytId = (u = "") => youtubeVideoId(u) ?? "";

function snapshotIndexedFiles() {
  const files = readdirSync(PUB)
    .filter((f) =>
      /^repertoire.*\.html$/.test(f) ||
      /^sitemap-repertoire-(?!index\.xml$).+\.xml$/.test(f) ||
      /^sitemap-trailer-(?:current-[a-f0-9]+|\d+)\.xml$/.test(f),
    )
    .map((f) => relative(PUB, resolve(PUB, f)));
  const trailerRoot = resolve(PUB, "trailer");
  const visit = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.name.endsWith(".html")) files.push(relative(PUB, path));
    }
  };
  if (existsSync(trailerRoot)) visit(trailerRoot);
  return files;
}

function assertIndexedFilesPreserved(files: string[]) {
  const missing = files.filter((f) => !existsSync(resolve(PUB, f)));
  if (missing.length) {
    throw new Error(
      `[repertoire] Build stopped: ${missing.length} existing indexed files disappeared: ${missing.slice(0, 20).join(", ")}`,
    );
  }
}

const GENRE_FR: Record<string, string> = {
  Action: "Action",
  Adventure: "Aventure",
  Comedy: "Comédie",
  Drama: "Drame",
  Fantasy: "Fantastique",
  Horror: "Horreur",
  Mystery: "Mystère",
  Romance: "Romance",
  "Sci-Fi": "Science-fiction",
  "Science-Fiction": "Science-fiction",
  "Slice of Life": "Tranche de vie",
  Sports: "Sport",
  Supernatural: "Surnaturel",
  Thriller: "Thriller",
  Crime: "Policier",
  Family: "Famille",
  Documentary: "Documentaire",
  History: "Histoire",
  Music: "Musique",
  Musical: "Comédie musicale",
  War: "Guerre",
  Western: "Western",
  Children: "Jeunesse",
  Kids: "Jeunesse",
  "Kids & Family": "Famille",
  Ecchi: "Ecchi",
  Mecha: "Mecha",
  "Mahou Shoujo": "Magical girl",
  Psychological: "Psychologique",
  Legal: "Judiciaire",
  Medical: "Médical",
  Espionage: "Espionnage",
  Food: "Cuisine",
  Travel: "Voyage",
  Nature: "Nature",
  Scripted: "Fiction",
  Reality: "Téléréalité",
  "Talk Show": "Talk-show",
  "Game Show": "Jeu télévisé",
  News: "Information",
  Variety: "Divertissement",
  Sport: "Sport",
};
const fr = (g: string) => GENRE_FR[g] ?? g;

function card(i: Item, r: Rubric) {
  const label = r.slug.includes("film") ? "film" : "série";
  const video = ytId(i.trailer);
  const alt = `${i.title}${i.year ? ` (${i.year})` : ""} — affiche ${label}${video ? " et bande-annonce" : ""}`;
  return `<li><img src="${esc(i.image)}" alt="${esc(alt)}" loading="lazy" decoding="async" width="180" height="270"><h4>${esc(mediaDisplayTitle(i.title))}</h4><p class="y">${i.year ? esc(i.year) + " · " : ""}${esc(fr(i.genre))}</p>${i.summary ? `<p>${esc(clip(i.summary))}</p>` : ""}${video ? `<a href="${esc(i._play || i.trailer)}">▶ ${esc(mediaDisplayTitle(i.title))}</a>` : ""}</li>`;
}

const WEBSITE_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_BRAND,
  alternateName: [...SITE_ALIASES],
  url: BASE + "/",
  inLanguage: "fr-FR",
  publisher: { "@type": "Organization", name: SITE_BRAND, alternateName: [...SITE_ALIASES], url: BASE + "/" },
};

const staticTabs = [
  ["/", "Accueil", "M3 10 12 3l9 7v10h-6v-6H9v6H3z"],
  ["/actus", "Actus", "M4 4h16v16H4z M7 8h5v5H7z M15 8h2 M15 12h2 M7 16h10"],
  ["/selection", "Catalogue", "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z"],
  ["/thematiques", "Rubriques", "M4 6h16 M4 12h16 M4 18h16"],
].map(([href, label, icon]) => `<a href="${href}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"></path></svg><span>${label}</span></a>`).join("");
const trailerBrand = `<a class="trailer-brand" href="/" aria-label="Accueil GTGWHTE"><img src="/launch-glass-logo-v46.webp" width="48" height="48" alt="GTGWHTE"></a>`;
const trailerTabs = `<nav class="trailer-tabbar" aria-label="Menu principal"><div>${staticTabs}</div></nav><script src="/trailer-rail.js" defer></script>`;
const deviceDetection = `<script>if(/(?:^|\\s)GTGWHTEApp\\/1\\.0(?:\\s|$)/.test(navigator.userAgent))document.documentElement.classList.add("ls-app-loading")</script>`;

function shell(
  title: string,
  desc: string,
  path: string,
  body: string,
  ld: object[],
  extraHead = "",
  opts: { image?: string; type?: string } = {},
) {
  // Keep original work titles intact; only editorial rubric snippets are normalized.
  if (path.startsWith("/repertoire")) {
    title = cleanRubricSeo(title);
  }
  const isTrailer = path.startsWith("/trailer/");
  title = cleanSearchMetadata(title);
  if (!isTrailer && !title.includes(SITE_BRAND)) title = cleanSearchMetadata(`${title} ${SITE_BRAND}`);
  desc = cleanSearchMetadata(desc);
  if (!desc.includes(SITE_BRAND)) desc = cleanSearchMetadata(`${desc} ${SITE_BRAND}.`);
  const header = isTrailer
    ? trailerBrand
    : `<p class="directory-kicker">GTGWHTE · COLLECTION</p><nav aria-label="Rubriques"><a href="/">GTGWHTE</a><a href="/repertoire">Répertoire</a>${RUBRICS.map((r) => `<a href="${pageUrl(r.slug, 1)}">${esc(r.name)}</a>`).join("")}<a href="/selection">Sélection</a><a href="/actus">Actus</a><a href="/magasin">Magasin</a><a href="/partenaires">Partenaires et services</a></nav><form class="directory-static-search" action="/repertoire" method="get" role="search"><input type="search" name="q" placeholder="Titre, résumé, année…" aria-label="Rechercher dans le Répertoire"><button type="submit">⌕ Rechercher</button></form>`;
  return `<!doctype html><html lang="fr" class="directory-device-aware"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${deviceDetection}
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${BASE}${path}">
<meta name="google-adsense-account" content="ca-pub-6377816269623272">
${VERIFY.map((v) => `<meta name="google-site-verification" content="${v}">`).join("")}
<meta name="naver-site-verification" content="1fbbdbcf7744eb4e111381c6fbb8f51be9350494c" />
<meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${BASE}${path}"><meta property="og:type" content="${opts.type ?? "website"}"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="${SITE_BRAND}"><meta property="og:image" content="${esc(opts.image ?? DEFAULT_SEARCH_IMAGE)}"><meta property="og:image:alt" content="${esc(title)}"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(opts.image ?? DEFAULT_SEARCH_IMAGE)}"><meta name="twitter:card" content="summary_large_image"><link rel="alternate" hreflang="fr" href="${BASE}${path}"><link rel="alternate" hreflang="x-default" href="${BASE}${path}">${extraHead}
<link rel="icon" href="/site-favicon-v47.ico" sizes="any"><link rel="icon" type="image/png" sizes="32x32" href="/site-favicon-32-v47.png"><link rel="apple-touch-icon" sizes="180x180" href="/central-app-180-v47.png">
<link rel="stylesheet" href="/repertoire-theme.css">
${[WEBSITE_LD, ...ld].map((x) => `<script type="application/ld+json">${JSON.stringify(cleanStructuredMetadata(x)).replace(/</g, "\\u003c")}</script>`).join("")}
</head><body class="directory-page directory-static${isTrailer ? " directory-static-trailer" : ""}"><header>${header}</header><main>${body}${path.startsWith("/repertoire") || isTrailer ? `<section aria-label="Services GTGWHTE"><h2>Services GTGWHTE</h2><nav class="cta"><a href="/magasin">Magasin →</a><a href="/selection">Sélection anime →</a><a href="/actus">Actus →</a><a href="/nous-ecrire">Contact →</a><a href="/partenaires">Partenaires et services →</a></nav></section>` : ""}</main><footer><p>© GTGWHTE — <a href="/">Ouvrir le site</a> · <a href="/repertoire-plan.html">Plan du répertoire</a></p></footer>${isTrailer ? trailerTabs : ""}</body></html>`;
}

function refreshLegacyTrailer(html: string, path: string, related: (title: string, genre: string) => string): string | null {
  const bodyPattern = /<main><h1>Bande-annonce ([^<]+) — gtgwhte\.com<\/h1>(<figure class="player"><iframe\b[^>]*><\/iframe><\/figure>)<p class="y">([^<]*?) — bande-annonce disponible sur gtgwhte\.com\.<\/p>(<p>[^<]*<\/p>)?<p>(<a href="\/repertoire-[^"]+">[^<]*<\/a> · <a href="\/(?:cinema|selection)">[^<]*<\/a>)<\/p>/;
  const match = html.match(bodyPattern);
  if (!match || !html.includes('<html lang="fr">') ||
      !html.includes('<body class="directory-page directory-static">') ||
      !html.includes('<link rel="stylesheet" href="/repertoire-theme.css">') ||
      !/<header>[\s\S]*?<\/header>/.test(html) || !html.includes("</body>")) return null;

  const decode = (value: string) => value.replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ({
    "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'",
  })[entity]!);
  const meta = decode(match[3]);
  const year = meta.match(/^(\d{4}) · /)?.[1];
  const title = decode(match[1]).replace(year ? new RegExp(` \\(${year}\\)$`) : /$^/, "");
  const displayTitle = mediaDisplayTitle(title);
  const safeTitle = esc(displayTitle);
  const genre = meta.replace(/^\d{4} · /, "");
  const iframe = match[2].replace(/ title="[^"]*"/, () => ` title="${safeTitle}"`).replace(/ loading="lazy"/, "");
  const links = match[5].replace(/<a href="([^"]+)">/g, '<a href="$1"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7-7 7 7 7"/></svg>');
  const content = `<main><section class="trailer-hero"><h1>${safeTitle}</h1>${iframe}<p class="y">${esc(meta)}</p></section>` +
    (match[4] ? `<template>${match[4]}</template>` : "") +
    `<nav class="trailer-actions" aria-label="Explorer">${links}</nav>${related(title, genre)}`;
  let output = html.replace(bodyPattern, () => content)
    .replace('<html lang="fr">', '<html lang="fr" class="directory-device-aware">')
    .replace('<link rel="stylesheet" href="/repertoire-theme.css">', `${deviceDetection}<link rel="stylesheet" href="/repertoire-theme.css">`)
    .replace('<body class="directory-page directory-static">', '<body class="directory-page directory-static directory-static-trailer">')
    .replace(/<header>([\s\S]*?)<\/header>/, `<header>${trailerBrand}<template>$1</template></header>`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${safeTitle}</title>`)
    .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*(")/g, (_match, start: string, end: string) => `${start}${safeTitle}${end}`)
    .replace("</body>", `${trailerTabs}</body>`);
  let invalidJson = false;
  output = output.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (original, json: string) => {
    let data: unknown;
    try { data = JSON.parse(json); }
    catch (error) {
      console.warn(`[repertoire] Invalid structured data in ${path}; page kept unchanged.`, error);
      invalidJson = true;
      return original;
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return original;
    const object = data as Record<string, unknown>;
    if (object["@type"] !== "VideoObject") return original;
    object.name = displayTitle;
    return `<script type="application/ld+json">${JSON.stringify(object).replace(/</g, "\\u003c")}</script>`;
  });
  return invalidJson ? null : output;
}

let RUBRICS: Rubric[] = [];

function main() {
  const anime = load("anime");
  RUBRICS = [
    {
      slug: "films",
      name: "Films",
      schema: "Movie",
      intro: "Films du Cinéma GTGWHTE.",
      items: load("films"),
    },
    {
      slug: "series",
      name: "Séries TV",
      schema: "TVSeries",
      intro: "Séries TV suivies sur GTGWHTE, classées par genre avec affiche, année et résumé.",
      items: [...load("series-trailers"), ...load("series")],
    },
    {
      slug: "series-anime",
      name: "Séries anime et manga",
      schema: "TVSeries",
      intro: "Séries anime adaptées de manga avec bandes-annonces, classées par genre.",
      items: anime.filter((a) => a.kind !== "film-anime"),
    },
    {
      slug: "films-anime",
      name: "Films anime",
      schema: "Movie",
      intro: "Films d'animation japonaise avec affiches et bandes-annonces, classés par genre.",
      items: anime.filter((a) => a.kind === "film-anime"),
    },
  ]
    .map((r) => ({ ...r, items: dedupe(r.items) }))
    .filter((r) => r.items.length);
  if (!RUBRICS.length) {
    console.warn("[repertoire] empty cache, keeping existing files");
    return;
  }

  const protectedFiles = snapshotIndexedFiles();
  const sitemapUrls: string[] = [];
  const perRubric: Record<string, string[]> = {};
  const total = RUBRICS.reduce((n, r) => n + r.items.length, 0);
  const trailers = RUBRICS.reduce((n, r) => n + r.items.filter((i) => ytId(i.trailer)).length, 0);

  // Dedicated playback pages: static /trailer/<rubric>/<slug>.html for the top
  // YouTube trailers, dynamic /lecture/<rubric>/<slug> for the long tail; every
  // trailer is reachable from a real play page and listed in the sitemaps.
  const slugOf = new Map<Item, string>();
  const staticPlay = new Set<string>();
  const chosen = new Set<Item>();
  const trailerGroups: { rub: Rubric; items: Item[]; pageOf: Map<Item, number> }[] = [];
  for (const r of RUBRICS) {
    const sorted = [...r.items].sort(
      (a, b) => fr(a.genre).localeCompare(fr(b.genre), "fr") || a.title.localeCompare(b.title, "fr"),
    );
    const pageOf = new Map<Item, number>();
    sorted.forEach((i, n) => pageOf.set(i, Math.floor(n / PER_PAGE) + 1));
    const used = new Map<string, number>();
    const items = r.items.filter((i) => i.trailer && ytId(i.trailer));
    for (const i of items) {
      let s = slug(i.title);
      const n = (used.get(s) ?? 0) + 1;
      used.set(s, n);
      if (n > 1) s = `${s}-${n}`;
      slugOf.set(i, s);
    }
    trailerGroups.push({ rub: r, items, pageOf });
  }
  // Round-robin across rubrics so each rubric gets a fair share of static pages.
  let qi = 0;
  while (chosen.size < MAX_TRAILER_PAGES) {
    let added = false;
    for (const g of trailerGroups) {
      if (qi < g.items.length && ytId(g.items[qi].trailer) && chosen.size < MAX_TRAILER_PAGES) {
        chosen.add(g.items[qi]);
        added = true;
      }
    }
    if (!added) break;
    qi++;
  }
  for (const g of trailerGroups) {
    for (const i of g.items) {
      const s = slugOf.get(i)!;
      i._play = chosen.has(i) ? `/trailer/${g.rub.slug}/${s}.html` : `/lecture/${g.rub.slug}/${s}`;
    }
  }
  // Keep the directories alive (never rm -rf them: the dev server caches
  // negative directory entries); only refresh their files.
  mkdirSync(resolve(PUB, "trailer-catalog"), { recursive: true });
  mkdirSync(resolve(PUB, "directory-catalog"), { recursive: true });
  for (const r of RUBRICS) {
    const entries = r.items.map((i, n) => ({
      id: `${r.slug}-${n}`,
      title: i.title,
      cover: i.image,
      year: i.year,
      description: i.summary,
      genre: fr(i.genre),
      trailer: ytId(i.trailer) ? i.trailer : undefined,
      href: ytId(i.trailer) ? i._play : undefined,
      rubric: r.slug,
    }));
    const parts: string[] = [];
    for (let n = 0; n < entries.length; n += 2000) {
      const name = `${r.slug}-part-${parts.length + 1}.json`;
      parts.push(`/directory-catalog/${name}`);
      writeFileAtomically(resolve(PUB, `directory-catalog/${name}`), JSON.stringify(entries.slice(n, n + 2000)));
    }
    writeFileAtomically(resolve(PUB, `directory-catalog/${r.slug}.json`), JSON.stringify({ parts, count: entries.length }));
  }
  for (const f of readdirSync(resolve(PUB, "trailer-catalog")))
    if (f.endsWith(".json")) rmSync(resolve(PUB, `trailer-catalog/${f}`));
  for (const g of trailerGroups) {
    writeFileAtomically(
      resolve(PUB, `trailer-catalog/${g.rub.slug}.json`),
      JSON.stringify(
        g.items.map((i) => ({
          s: slugOf.get(i),
          t: i.title,
          y: i.year || undefined,
          i: i.image,
          g: fr(i.genre),
          tr: ytId(i.trailer) ? i.trailer : undefined,
          d: i.summary || undefined,
          u: hasVerifiedUploadDate(i.uploadDate) ? i.uploadDate : undefined,
        })),
      ),
    );
  }
  mkdirSync(resolve(PUB, "trailer"), { recursive: true });
  for (const g of trailerGroups) {
    mkdirSync(resolve(PUB, `trailer/${g.rub.slug}`), { recursive: true });
  }
  const backUrl = (rub: Rubric, page: number) => pageUrl(rub.slug, page);
  for (const g of trailerGroups) {
    const relatedByGenre = new Map<string, Item[]>();
    for (const item of g.items) {
      if (!item.genre?.trim()) continue;
      const key = item.genre.trim().toLowerCase();
      const group = relatedByGenre.get(key) ?? [];
      group.push(item);
      relatedByGenre.set(key, group);
    }
    for (const i of g.items) {
      if (!chosen.has(i)) continue;
      const s = slugOf.get(i)!;
      const path = `/trailer/${g.rub.slug}/${s}.html`;
      const embed = `https://www.youtube.com/embed/${ytId(i.trailer!)}?rel=0&modestbranding=1`;
      const page = g.pageOf.get(i) ?? 1;
      const yr = i.year ? ` (${i.year})` : "";
      const gen = fr(i.genre);
      const blurb = clip(i.summary || `Bande-annonce officielle de ${i.title}.`, 160);
      const workType = g.rub.schema;
      const ld = [
        ...(hasVerifiedUploadDate(i.uploadDate) ? [{
          "@context": "https://schema.org",
          "@type": "VideoObject",
          "@id": `${BASE}${path}#video`,
          name: mediaDisplayTitle(i.title),
          description: blurb,
          thumbnailUrl: i.image,
          embedUrl: embed,
          uploadDate: i.uploadDate,
          inLanguage: "fr",
          genre: gen,
          keywords: `${i.title}, bande-annonce, trailer, ${gen}`,
          url: `${BASE}${path}`,
          mainEntityOfPage: `${BASE}${path}`,
          publisher: { "@type": "Organization", name: SITE_BRAND, alternateName: [...SITE_ALIASES], url: BASE + "/" },
          about: {
            "@type": workType,
            name: i.title,
            image: i.image,
            genre: gen,
            ...(i.year ? { datePublished: i.year } : {}),
            ...(i.summary ? { description: clip(i.summary, 300) } : {}),
          },
          potentialAction: { "@type": "WatchAction", target: `${BASE}${path}` },
        }] : []),
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: SITE_BRAND, item: BASE + "/" },
            { "@type": "ListItem", position: 2, name: "Répertoire", item: `${BASE}/repertoire` },
            { "@type": "ListItem", position: 3, name: g.rub.name, item: `${BASE}${pageUrl(g.rub.slug, 1)}` },
            { "@type": "ListItem", position: 4, name: mediaDisplayTitle(i.title), item: `${BASE}${path}` },
          ],
        },
      ];
      const candidates = relatedByGenre.get(i.genre?.trim().toLowerCase()) ?? [];
      const start = [...s].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 0) % (candidates.length || 1);
      const related: Item[] = [];
      const seenTitles = new Set([i.title.trim().toLocaleLowerCase()]);
      for (let n = 0; n < candidates.length && related.length < 12; n++) {
        const item = candidates[(start + n) % candidates.length];
        const title = item.title.trim().toLocaleLowerCase();
        if (seenTitles.has(title)) continue;
        seenTitles.add(title);
        related.push(item);
      }
      const shorts = trailerRelatedShorts(g.rub.slug, s, ytId(i.trailer));
      const body =
        `<section class="trailer-hero"><p class="directory-kicker">${esc(g.rub.name)} · ${esc(gen)}</p><h1>${esc(mediaDisplayTitle(i.title))}</h1>` +
        `<figure class="player"><iframe src="${embed}" title="${esc(mediaDisplayTitle(i.title))}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></figure>` +
        `<p class="y">${i.year ? esc(i.year) + " · " : ""}${esc(fr(i.genre))}</p></section>` +
        (() => {
          const key = i.title.toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "");
          const images = [...new Set((titleGalleries as Record<string, string[]>)[key] || [])].filter((url) => /^https?:\/\//i.test(url)).slice(0, 8);
          return images.length ? `<section class="trailer-gallery"><h2>Images</h2><div class="trailer-gallery-grid">${images.map((url, n) => `<img src="${esc(url)}" alt="${esc(`${i.title} · ${n + 1}`)}" loading="lazy" decoding="async">`).join("")}</div></section>` : "";
        })() +
        `<nav class="trailer-actions" aria-label="Explorer"><a href="${esc(backUrl(g.rub, page))}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m7-7-7 7 7 7"/></svg>Retour à ${esc(g.rub.name)}</a><a href="${esc(g.rub.slug.includes("film") && !g.rub.slug.includes("anime") ? "/cinema" : "/selection")}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m15 9-2 4-4 2 2-4z"/></svg>Explorer la rubrique</a></nav>` +
        (shorts.length ? `<section class="trailer-shorts"><h2>Shorts de la même œuvre</h2><ul class="trailer-shorts-grid">${shorts.map((video) => `<li><a href="https://www.youtube.com/shorts/${esc(video.id)}"><img src="https://i.ytimg.com/vi/${esc(video.id)}/hqdefault.jpg" alt="" loading="lazy" decoding="async" width="480" height="360"><span>${esc(mediaDisplayTitle(video.title))}</span><small>${esc(video.channel)} · YouTube</small></a></li>`).join("")}</ul></section>` : "") +
        (related.length ? `<section class="trailer-related"><h2>À découvrir aussi · ${esc(gen)}</h2><ul class="trailer-related-grid">${related.map((item) => `<li><a href="${esc(item._play)}"><img src="${esc(item.image)}" alt="" loading="lazy" decoding="async" width="180" height="270"><span>${esc(mediaDisplayTitle(item.title))}</span></a></li>`).join("")}</ul></section>` : "");
      const metaDesc = clip(
        `Regardez la bande-annonce de ${i.title}${yr} (${gen}) sur ${SITE_BRAND}. ${i.summary ? clip(i.summary, 110) : "Affiche, résumé et vidéo."}`,
        158,
      );
      const vid = `<meta property="og:video" content="${embed}"><meta property="og:video:secure_url" content="${embed}"><meta property="og:video:type" content="text/html">`;
      writeFileAtomically(
        resolve(PUB, path.replace(/^\//, "")),
        shell(
          mediaDisplayTitle(i.title),
          metaDesc,
          path,
          body,
          ld,
          `${vid}<link rel="preload" as="image" href="${esc(i.image)}">`,
          { image: i.image, type: "video.other" },
        ),
      );
      staticPlay.add(`${g.rub.slug}|${s}`);
    }
  }
  const staticCount = chosen.size;

  const legacyGenres = new Map<string, Map<string, Item[]>>();
  for (const group of trailerGroups) {
    const genres = new Map<string, Item[]>();
    for (const item of group.items) {
      const key = fr(item.genre).trim().toLocaleLowerCase();
      const candidates = genres.get(key) ?? [];
      candidates.push(item);
      genres.set(key, candidates);
    }
    legacyGenres.set(group.rub.slug, genres);
  }
  let refreshedLegacy = 0;
  let retainedLegacy = 0;
  for (const file of protectedFiles) {
    const path = file.replace(/\\/g, "/");
    const parts = path.match(/^trailer\/([^/]+)\/([^/]+)\.html$/);
    if (!parts || staticPlay.has(`${parts[1]}|${parts[2]}`)) continue;
    const genres = legacyGenres.get(parts[1]);
    if (!genres) continue;
    const previous = readFileSync(resolve(PUB, file), "utf8");
    const updated = refreshLegacyTrailer(previous, path, (title, genre) => {
      const candidates = genres.get(genre.trim().toLocaleLowerCase()) ?? [];
      const start = [...parts[2]].reduce((hash, char) => (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0, 0) % (candidates.length || 1);
      const seen = new Set([title.trim().toLocaleLowerCase()]);
      const items: Item[] = [];
      for (let n = 0; n < candidates.length && items.length < 12; n++) {
        const item = candidates[(start + n) % candidates.length];
        const key = item.title.trim().toLocaleLowerCase();
        if (seen.has(key) || item._play === `/${path}`) continue;
        seen.add(key);
        items.push(item);
      }
      return items.length ? `<section class="trailer-related"><h2>À découvrir aussi · ${esc(genre)}</h2><ul class="trailer-related-grid">${items.map((item) => `<li><a href="${esc(item._play)}"><img src="${esc(item.image)}" alt="" loading="lazy" decoding="async" width="180" height="270"><span>${esc(mediaDisplayTitle(item.title))}</span></a></li>`).join("")}</ul></section>` : "";
    });
    if (updated === null) retainedLegacy++;
    else {
      writeFileAtomically(resolve(PUB, file), updated);
      refreshedLegacy++;
    }
  }
  if (refreshedLegacy || retainedLegacy) console.log(`[repertoire] fiches archivées : ${refreshedLegacy} harmonisées, ${retainedLegacy} modèles différents conservés sans modification`);

  for (const r of RUBRICS) {
    // order: category (A-Z), then title (A-Z) — sections stacked
    const sorted = [...r.items].sort(
      (a, b) => fr(a.genre).localeCompare(fr(b.genre), "fr") || a.title.localeCompare(b.title, "fr"),
    );
    const pages = Math.ceil(sorted.length / PER_PAGE);
    const cats = new Map<string, number>(); // category → first page
    sorted.forEach((i, n) => {
      const g = fr(i.genre);
      if (!cats.has(g)) cats.set(g, Math.floor(n / PER_PAGE) + 1);
    });
    const toc = `<p class="toc">Catégories : ${[...cats].map(([g, p]) => `<a href="${pageUrl(r.slug, p)}#${slug(g)}">${esc(g)}</a>`).join(" · ")}</p>`;
    for (let p = 1; p <= pages; p++) {
      const chunk = sorted.slice((p - 1) * PER_PAGE, p * PER_PAGE);
      const groups: [string, Item[]][] = [];
      for (const i of chunk) {
        const g = fr(i.genre);
        const last = groups[groups.length - 1];
        if (last?.[0] === g) last[1].push(i);
        else groups.push([g, [i]]);
      }
      const range =
        groups[0][0] === groups[groups.length - 1][0]
          ? groups[0][0]
          : `${groups[0][0]} – ${groups[groups.length - 1][0]}`;
      const path = pageUrl(r.slug, p);
      const hero = chunk.find((i) => ytId(i.trailer));
      const heroHtml = hero
        ? `<figure class="player"><iframe src="https://www.youtube.com/embed/${ytId(hero.trailer)}" title="${esc(mediaDisplayTitle(hero.title))}" loading="lazy" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0"></iframe><figcaption>${esc(mediaDisplayTitle(hero.title))}</figcaption></figure>`
        : "";
      const heroLd = hero && hasVerifiedUploadDate(hero.uploadDate)
        ? [
            {
              "@context": "https://schema.org",
              "@type": "VideoObject",
              name: mediaDisplayTitle(hero.title),
              description: clip(hero.summary || `Bande-annonce de ${hero.title} sur ${SITE_BRAND}.`, 200),
              thumbnailUrl: hero.image,
              embedUrl: `https://www.youtube.com/embed/${ytId(hero.trailer)}`,
              uploadDate: hero.uploadDate,
            },
          ]
        : [];
      const reel = chunk.filter((i) => ytId(i.trailer)).slice(0, 24);
      const reelHtml = reel.length
        ? `<section class="static-reel" aria-label="Carrousel de bandes-annonces">${reel.map((i) => `<a href="${esc(i._play || pageUrl(r.slug, p))}"><img src="${esc(i.image)}" alt="${esc(i.title)}" loading="lazy" width="180" height="270"><span>${esc(mediaDisplayTitle(i.title))}</span></a>`).join("")}</section>`
        : "";
      const pg = `<nav class="pg" aria-label="Pages">${Array.from({ length: pages }, (_, k) => (k + 1 === p ? `<b aria-current="page">${k + 1}</b>` : `<a href="${pageUrl(r.slug, k + 1)}">${k + 1}</a>`)).join("")}</nav>`;
      const body =
        `<h1 class="directory-title">${esc(r.name)}${p > 1 ? ` — page ${p}` : ""}</h1><p class="y">${esc(r.intro)} ${r.items.length} titres au total. Cette page : ${esc(range)}.</p>` +
        reelHtml +
        heroHtml +
        `${toc}${pg}` +
        groups
          .map(
            ([g, l]) =>
              `<section><h2 id="${slug(g)}">${esc(r.name)} · ${esc(g)}</h2><ul class="g">${l.map((i) => card(i, r)).join("")}</ul></section>`,
          )
          .join("") +
        pg;
      const ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: `${r.name} ${range}`,
        url: `${BASE}${path}`,
        isPartOf: { "@type": "WebSite", name: "GTGWHTE", url: BASE },
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "GTGWHTE", item: BASE + "/" },
            { "@type": "ListItem", position: 2, name: "Répertoire", item: `${BASE}/repertoire` },
            { "@type": "ListItem", position: 3, name: r.name, item: `${BASE}${pageUrl(r.slug, 1)}` },
          ],
        },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: chunk.length,
          itemListElement: chunk.map((i, n) => ({
            "@type": "ListItem",
            position: (p - 1) * PER_PAGE + n + 1,
            item: {
              "@type": r.schema,
              name: i.title,
              image: i.image,
              genre: fr(i.genre),
              ...(i.year ? { dateCreated: i.year } : {}),
              ...(i.trailer && hasVerifiedUploadDate(i.uploadDate) && /youtube|apple/.test(i.trailer)
                ? {
                    trailer: {
                      "@type": "VideoObject",
                      name: mediaDisplayTitle(i.title),
                      description: clip(i.summary || `Bande-annonce de ${i.title}`, 140),
                      thumbnailUrl: i.image,
                      uploadDate: i.uploadDate,
                      ...(ytId(i.trailer)
                        ? { embedUrl: `https://www.youtube.com/embed/${ytId(i.trailer)}` }
                        : { contentUrl: i.trailer }),
                    },
                  }
                : {}),
            },
          })),
        },
      };
      const head =
        (p > 1 ? `<link rel="prev" href="${BASE}${pageUrl(r.slug, p - 1)}">` : "") +
        (p < pages ? `<link rel="next" href="${BASE}${pageUrl(r.slug, p + 1)}">` : "");
      writeFileAtomically(
        resolve(PUB, path.slice(1)),
        shell(
          `${r.name} ${range}${p > 1 ? ` (page ${p})` : ""} : affiches et bandes-annonces | GTGWHTE`,
          directoryDescription(r.name, chunk.length),
          path,
          body,
          [ld, ...heroLd],
          head,
        ),
      );
      (perRubric[r.slug] ??= []).push(
        `<url><loc>${BASE}${path}</loc>${chunk
          .slice(0, 400)
          .map((i) => `<image:image><image:loc>${esc(i.image)}</image:loc></image:image>`)
          .join("")}</url>`,
      );
    }
  }

  const idx =
    `<h1>Répertoire GTGWHTE : films, séries, anime et bandes-annonces</h1><p>${total.toLocaleString("fr-FR")} titres, dont ${trailers.toLocaleString("fr-FR")} avec bande-annonce, classés par rubrique puis par catégorie. Chaque fiche : affiche, nom, année, genre, résumé et bande-annonce.</p><ol>${RUBRICS.map((r) => `<li><a href="${pageUrl(r.slug, 1)}">${esc(r.name)}</a> — ${r.items.length.toLocaleString("fr-FR")} titres</li>`).join("")}</ol>` +
    RUBRICS.map((r) => {
      const sorted = [...r.items].filter((i) => i.trailer).slice(0, 12);
      return `<section><h2><a href="${pageUrl(r.slug, 1)}">${esc(r.name)}</a></h2><ul class="g">${sorted.map((i) => card(i, r)).join("")}</ul><p><a href="${pageUrl(r.slug, 1)}">Voir tous les ${esc(r.name.toLowerCase())} →</a></p></section>`;
    }).join("");
  writeFileAtomically(
    resolve(PUB, "repertoire-plan.html"),
    shell(
      "Plan du Répertoire films, séries, anime et bandes-annonces | GTGWHTE",
      `${total.toLocaleString("fr-FR")} films, séries et anime avec affiches et bandes-annonces, classés par rubrique et catégorie sur GTGWHTE.`,
      "/repertoire-plan.html",
      idx,
      [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Répertoire GTGWHTE",
          url: `${BASE}/repertoire-plan.html`,
          hasPart: RUBRICS.map((r) => ({
            "@type": "CollectionPage",
            name: r.name,
            url: `${BASE}${pageUrl(r.slug, 1)}`,
          })),
        },
      ],
    ),
  );
  const head = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">`;
  const files: string[] = [];
  for (const [slugName, urls] of Object.entries(perRubric)) {
    for (let k = 0; k * 20 < urls.length; k++) {
      const name = `sitemap-repertoire-current-${slugName}-${signature(urls.slice(k * 20, (k + 1) * 20))}.xml`;
      files.push(name);
      writeFileAtomically(resolve(PUB, name), `${head}${urls.slice(k * 20, (k + 1) * 20).join("")}</urlset>`);
      sitemapUrls.push(name);
    }
  }
  // Trailer play-page sitemaps: one URL per trailer, static when prerendered else /lecture/…
  // Suivi par date de modification : lastmod ne change que si la fiche change, et seules
  // les pages nouvelles/modifiées sont ensuite notifiées (scripts/ping-search-engines.mjs).
  const seenPaths = new Set<string>();
  const trailerEntries: { path: string; sig: string; i: Item; loc: string }[] = [];
  for (const g of trailerGroups) {
    for (const i of g.items) {
      if (!ytId(i.trailer)) continue;
      const s = slugOf.get(i)!;
      const path = staticPlay.has(`${g.rub.slug}|${s}`)
        ? `/trailer/${g.rub.slug}/${s}.html`
        : `/lecture/${g.rub.slug}/${s}`;
      if (seenPaths.has(path)) continue;
      seenPaths.add(path);
      trailerEntries.push({
        path,
        i,
        loc: `${BASE}${path}`,
        sig: signature([i.title, i.year, i.image, i.trailer, i.genre, clip(i.summary ?? "", 160)]),
      });
    }
  }
  const sync = syncState(loadState(), trailerEntries);
  saveState(sync.state);
  console.log(
    sync.baseline
      ? `[repertoire] suivi des bandes-annonces initialisé (${trailerEntries.length} pages, déjà considérées notifiées)`
      : `[repertoire] bandes-annonces : ${sync.added} nouvelles, ${sync.changed} modifiées, ${sync.retained} anciennes URL conservées`,
  );
  const trailerUrls: string[] = [`<url><loc>${BASE}/medias.html</loc></url>`];
  for (const { path, i, loc } of trailerEntries) {
    trailerUrls.push(
      `<url><loc>${loc}</loc><lastmod>${lastmodDate(sync.state.urls[path][1])}</lastmod><image:image><image:loc>${esc(i.image)}</image:loc></image:image>${i.trailer && ytId(i.trailer) ? `<video:video><video:thumbnail_loc>${esc(i.image)}</video:thumbnail_loc><video:title>${esc(mediaDisplayTitle(i.title))}</video:title><video:description>${esc(clip(i.summary || `Bande-annonce de ${i.title}`, 200))}</video:description><video:player_loc>https://www.youtube.com/embed/${ytId(i.trailer)}</video:player_loc><video:family_friendly>yes</video:family_friendly></video:video>` : ""}</url>`,
    );
  }
  const tFiles: string[] = [];
  for (let k = 0; k * 5000 < trailerUrls.length; k++) {
    const name = `sitemap-trailer-current-${signature(trailerUrls.slice(k * 5000, (k + 1) * 5000))}.xml`;
    tFiles.push(name);
    writeFileAtomically(resolve(PUB, name), `${head}${trailerUrls.slice(k * 5000, (k + 1) * 5000).join("")}</urlset>`);
  }
  const allRepertoireMaps = readdirSync(PUB)
    .filter((f) => /^sitemap-repertoire-(?!index\.xml$).+\.xml$/.test(f))
    .sort();
  const allTrailerMaps = readdirSync(PUB)
    .filter((f) => /^sitemap-trailer-(?:current-[a-f0-9]+|\d+)\.xml$/.test(f))
    .sort();
  writeFileAtomically(
    resolve(PUB, "sitemap-repertoire.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${BASE}/sitemap-repertoire-index.xml</loc></sitemap>${[...allRepertoireMaps, ...allTrailerMaps].map((f) => `<sitemap><loc>${BASE}/${f}</loc></sitemap>`).join("")}</sitemapindex>`,
  );
  writeFileAtomically(
    resolve(PUB, "sitemap-repertoire-index.xml"),
    `${head}<url><loc>${BASE}/repertoire</loc></url><url><loc>${BASE}/repertoire-plan.html</loc></url></urlset>`,
  );
  // Google refuses an index nested inside another index: list every child map
  // directly in sitemap-index.xml (written earlier by generate-catalog-seo.ts).
  const mainIndex = resolve(PUB, "sitemap-index.xml");
  if (existsSync(mainIndex)) {
    const kids = ["sitemap-repertoire-index.xml", ...allRepertoireMaps, ...allTrailerMaps].map((f) => `${BASE}/${f}`);
    const kept = [...readFileSync(mainIndex, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => m[1])
      .filter((u) => !/\/sitemap-(repertoire|trailer)[^/]*\.xml$/.test(u));
    writeFileAtomically(
      mainIndex,
      `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set([...kept, ...kids])].map((u) => `  <sitemap><loc>${u}</loc></sitemap>`).join("\n")}\n</sitemapindex>\n`,
    );
  }
  // Dedicated playback page for the site's own banner videos, so decorative
  // media is also reachable on a real play page (Google video report).
  const bannerVideos = readdirSync(PUB)
    .filter((f) => /banner|background/.test(f) && /\.(mp4|webm)$/i.test(f))
    .sort();
  const mediasBody =
    `<h1>Médias en lecture — GTGWHTE</h1><p>Les vidéos d'ambiance du site, lisibles ici avec contrôle de lecture.</p>` +
    bannerVideos
      .map(
        (f) =>
          `<section><h2>${esc(f.replace(/\.(mp4|webm)$/i, "").replace(/[-_]/g, " "))}</h2><figure class="player"><video controls preload="metadata"><source src="${BASE}/${f}" type="video/${/\.webm$/i.test(f) ? "webm" : "mp4"}"></video></figure></section>`,
      )
      .join("");
  writeFileAtomically(
    resolve(PUB, "medias.html"),
    shell(
      "Médias en lecture | GTGWHTE",
      "Vidéos d'ambiance de GTGWHTE, lisibles directement sur cette page de lecture.",
      "/medias.html",
      mediasBody,
      [],
    ),
  );
  console.log(
    `[repertoire] ${total} titles (${trailers} trailers), ${staticCount} static play pages, ${trailerUrls.length} trailer URLs, ${sitemapUrls.length + 1 + tFiles.length} sitemap files`,
  );
  writeTrailerDiscovery(PUB);
  assertIndexedFilesPreserved(protectedFiles);
}
main();
