#!/usr/bin/env node
/**
 * Génère les flux de contenu pour les moteurs de recherche :
 *  - public/news-sitemap.xml        (Google News / Bing News / Yandex News)
 *  - public/rss.xml + public/atom.xml (agrégateurs, Firefox/Pocket, lecteurs RSS)
 *  - public/sitemap-images.xml      (Google Images, Bing Images, Yandex Images)
 * Les articles proviennent du cache d'actualités (Lovable Cloud).
 * Ne fait jamais échouer le build : en cas d'erreur, les fichiers existants sont conservés.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { writeRubricFeeds, mirrorFeedsPerDomain } from "./rubric-feeds.mjs";
import { ALL_HOSTS } from "./lib/domains.mjs";

const SITE = "https://ree-3.com";
const PUBLIC_DIR = resolve(process.cwd(), "public");
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function fetchArticles() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return [];
  try {
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/news_cache?key=eq.all&select=payload,updated_at`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
    );
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const rows = await r.json();
    const items = rows?.[0]?.payload?.items ?? [];
    return items
      .filter((i) => i?.slug && i?.title)
      .slice(0, 300)
      .map((i) => ({
        slug: i.slug,
        title: i.title,
        summary: i.excerpt || i.content || i.title,
        image: i.image || null,
        date: new Date(i.publishedAt || i.published_at || i.date || Date.now()).toISOString(),
      }));
  } catch (e) {
    console.warn("[feeds] articles indisponibles:", e.message);
    return [];
  }
}

function writeNewsSitemap(articles) {
  const now = Date.now();
  // Google News n'accepte que les 2 derniers jours ; on garde une fenêtre de 48 h.
  const recent = articles.filter((a) => now - Date.parse(a.date) < 48 * 3600 * 1000).slice(0, 1000);
  const body = (recent.length ? recent : articles.slice(0, 50))
    .map(
      (a) => `  <url>
    <loc>${SITE}/actus/${esc(a.slug)}</loc>
    <news:news>
      <news:publication>
        <news:name>ree3franc</news:name>
        <news:language>fr</news:language>
      </news:publication>
      <news:publication_date>${a.date}</news:publication_date>
      <news:title>${esc(a.title)}</news:title>
    </news:news>${a.image ? `\n    <image:image><image:loc>${esc(a.image)}</image:loc><image:title>${esc(a.title)}</image:title></image:image>` : ""}
  </url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${body}
</urlset>
`;
  writeFileSync(resolve(PUBLIC_DIR, "news-sitemap.xml"), xml);
  writeFileSync(resolve(PUBLIC_DIR, "google-news-sitemap.xml"), xml);
}

function writeRssAtom(articles) {
  const items = articles.slice(0, 100);
  const build = new Date().toUTCString();
  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>ree3franc — Actus anime, manga, cinéma et gaming</title>
    <link>${SITE}/actus</link>
    <description>Toute la culture anime et manga sur ree3franc : cinéma, prochaines sorties, sélections et gaming.</description>
    <language>fr</language>
    <lastBuildDate>${build}</lastBuildDate>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items
  .map(
    (a) => `    <item>
      <title>${esc(a.title)}</title>
      <link>${SITE}/actus/${esc(a.slug)}</link>
      <guid isPermaLink="true">${SITE}/actus/${esc(a.slug)}</guid>
      <description>${esc(a.summary).slice(0, 500)}</description>
      <pubDate>${new Date(a.date).toUTCString()}</pubDate>${a.image ? `\n      <enclosure url="${esc(a.image)}" type="image/jpeg" />\n      <media:content url="${esc(a.image)}" medium="image" />` : ""}
    </item>`,
  )
  .join("\n")}
  </channel>
</rss>
`;
  const atom = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>ree3franc — Actus anime, manga, cinéma et gaming</title>
  <id>${SITE}/actus</id>
  <updated>${new Date().toISOString()}</updated>
  <link href="${SITE}/atom.xml" rel="self" />
  <link href="${SITE}/actus" />
${items
  .map(
    (a) => `  <entry>
    <title>${esc(a.title)}</title>
    <id>${SITE}/actus/${esc(a.slug)}</id>
    <updated>${a.date}</updated>
    <published>${a.date}</published>
    <link href="${SITE}/actus/${esc(a.slug)}" />
    <summary>${esc(a.summary).slice(0, 500)}</summary>
  </entry>`,
  )
  .join("\n")}
</feed>
`;
  writeFileSync(resolve(PUBLIC_DIR, "rss.xml"), rss);
  writeFileSync(resolve(PUBLIC_DIR, "atom.xml"), atom);
}

const PAGE_IMAGES = [
  { page: "/", files: ["/favicon.png", "/icons/favicon-512.png"], caption: "ree3franc — anime, manga, cinéma et gaming" },
  { page: "/studio-ia", files: ["/images/aihub-player-bg.jpg", "/images/aihub-player-bottom.png"], caption: "Studio IA et Game Station ree3franc" },
];

function writeImageSitemap(articles) {
  const localImages = [];
  for (const dir of ["images", "icons"]) {
    const abs = resolve(PUBLIC_DIR, dir);
    if (!existsSync(abs)) continue;
    for (const f of readdirSync(abs)) {
      if (/\.(png|jpe?g|webp|gif|svg)$/i.test(f)) localImages.push(`/${dir}/${f}`);
    }
  }
  const entries = [];
  entries.push({
    loc: `${SITE}/`,
    images: [...new Set([...PAGE_IMAGES[0].files, ...localImages])].map((f) => ({
      loc: `${SITE}${f}`,
      title: "ree3franc — anime, manga, cinéma et gaming",
    })),
  });
  rubricImages(entries, RUBRIC_DATA.catalog, "/selection", 300);
  rubricImages(entries, RUBRIC_DATA.prime, "/cinema", 300);
  rubricImages(entries, RUBRIC_DATA.catalog.slice(0, 120), "/moments", 120);
  rubricImages(entries, RUBRIC_DATA.prime.slice(0, 120), "/prochainement", 120);
  for (const a of articles.filter((a) => a.image).slice(0, 500)) {
    entries.push({
      loc: `${SITE}/actus/${a.slug}`,
      images: [{ loc: a.image, title: a.title }],
    });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map(
    (e) => `  <url>
    <loc>${esc(e.loc)}</loc>
${e.images
  .map((i) => `    <image:image><image:loc>${esc(i.loc)}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`)
  .join("\n")}
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  writeFileSync(resolve(PUBLIC_DIR, "sitemap-images.xml"), xml);
}

async function fetchPrime() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/news_cache?key=eq.prime_catalog&select=payload`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
    });
    const j = await r.json();
    const v = j?.[0]?.payload?.value ?? j?.[0]?.payload ?? [];
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function readCatalog() {
  try {
    return JSON.parse(readFileSync(resolve(PUBLIC_DIR, "catalog-seo.json"), "utf8"));
  } catch {
    return [];
  }
}

function rubricRss(file, title, path, items) {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(title)}</title>
    <link>${SITE}${path}</link>
    <description>${esc(title)} — ree3franc</description>
    <language>fr</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items
  .map(
    (i) => `    <item>
      <title>${esc(i.title)}</title>
      <link>${esc(i.link)}</link>
      <guid isPermaLink="false">${esc(String(i.id))}</guid>
      <description>${esc(i.summary || i.title)}</description>
${i.image ? `      <media:content url="${esc(i.image)}" medium="image" />\n` : ""}    </item>`,
  )
  .join("\n")}
  </channel>
</rss>
`;
  writeFileSync(resolve(PUBLIC_DIR, file), xml);
}

function rubricImages(entries, list, path, limit) {
  const images = list
    .filter((x) => x.cover || x.banner)
    .slice(0, limit)
    .map((x) => ({ loc: x.banner || x.cover, title: x.title }));
  if (images.length) entries.push({ loc: `${SITE}${path}`, images });
}

// Video sitemap: exposes every trailer (catalogue + cinéma) to Google/Bing/Yandex
// Video Search with a thumbnail, title, description and playable embed URL.
function writeVideoSitemap(catalog, prime) {
  const videoUrl = (path, list, limit) =>
    list
      .filter((x) => x.trailerId)
      .slice(0, limit)
      .map((x) => ({
        loc: `${SITE}${path}?anime=${x.id}`,
        thumbnail: `${SITE}/trailer-card-logo.jpg`,
        title: x.title,
        description: (x.summary || x.title || "").slice(0, 2048) || x.title,
        playerLoc: `https://www.youtube.com/embed/${x.trailerId}`,
        publicationDate: x.year ? `${x.year}-01-01T00:00:00+00:00` : undefined,
      }));

  const entries = [
    ...videoUrl("/selection", catalog, 1500),
    ...videoUrl("/cinema", prime, 500),
  ].filter((v) => v.thumbnail && v.title);

  const hostedEntries = ALL_HOSTS.flatMap((host) =>
    entries.map((entry) => ({
      ...entry,
      loc: entry.loc.replace(SITE, `https://${host}`),
      keywords: [
        "ree-3",
        "ree3",
        "ree3franc",
        "lovanet",
        "animeofficiel",
        "animemomentsofficiel",
        "bande-annonce",
        "trailer",
        "short vidéo",
        host,
      ],
    })),
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${hostedEntries
  .map(
    (v) => `  <url>
    <loc>${esc(v.loc)}</loc>
    <video:video>
      <video:thumbnail_loc>${esc(v.thumbnail)}</video:thumbnail_loc>
      <video:title>${esc(v.title)}</video:title>
      <video:description>${esc(v.description)}</video:description>
      <video:player_loc allow_embed="yes">${esc(v.playerLoc)}</video:player_loc>${v.publicationDate ? `\n      <video:publication_date>${v.publicationDate}</video:publication_date>` : ""}
      <video:family_friendly>yes</video:family_friendly>
      ${v.keywords.map((k) => `<video:tag>${esc(k)}</video:tag>`).join("\n      ")}
    </video:video>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  writeFileSync(resolve(PUBLIC_DIR, "sitemap-videos.xml"), xml);
  console.log(`[feeds] sitemap-videos.xml — ${hostedEntries.length} URLs vidéo (tous domaines)`);
  return hostedEntries;
}

const articles = await fetchArticles();
if (articles.length) {
  writeNewsSitemap(articles);
  writeRssAtom(articles);
}
const RUBRIC_DATA = { catalog: readCatalog(), prime: await fetchPrime() };

const catItems = RUBRIC_DATA.catalog.slice(0, 200).map((c) => ({
  id: `cat-${c.id}`,
  title: c.title,
  summary: (c.summary || "").slice(0, 400),
  link: `${SITE}/selection?id=${c.id}`,
  image: c.cover || c.banner,
}));
const primeItems = RUBRIC_DATA.prime.slice(0, 200).map((c) => ({
  id: `prime-${c.id}`,
  title: c.title,
  summary: (c.summary || `${c.title} — ${c.year ?? ""}`).toString().slice(0, 400),
  link: `${SITE}/cinema?id=${c.id}`,
  image: c.banner || c.cover,
}));
const soonItems = RUBRIC_DATA.prime
  .filter((c) => (c.year ?? 0) >= new Date().getFullYear())
  .slice(0, 100)
  .map((c) => ({
    id: `soon-${c.id}`,
    title: c.title,
    summary: `Sortie ${c.year ?? ""} — ${c.title}`,
    link: `${SITE}/prochainement?id=${c.id}`,
    image: c.cover || c.banner,
  }));

rubricRss("rss-selection.xml", "Sélection anime ree3franc", "/selection", catItems);
rubricRss("rss-cinema.xml", "Cinéma anime ree3franc", "/cinema", primeItems);
rubricRss("rss-prochainement.xml", "Prochaines sorties anime ree3franc", "/prochainement", soonItems);
const shortVideoItems = [
  ...RUBRIC_DATA.catalog.filter((x) => x.trailerId).slice(0, 140).map((x) => ({
    id: `trailer-cat-${x.id}`,
    title: `${x.title} — bande-annonce`,
    link: `${SITE}/selection?anime=${x.id}`,
    summary: (x.summary || `Trailer officiel de ${x.title}`).slice(0, 280),
  })),
  ...RUBRIC_DATA.prime.filter((x) => x.trailerId).slice(0, 80).map((x) => ({
    id: `trailer-prime-${x.id}`,
    title: `${x.title} — trailer court`,
    link: `${SITE}/cinema?anime=${x.id}`,
    summary: (x.summary || `Bande-annonce courte de ${x.title}`).slice(0, 280),
  })),
];
writeRubricFeeds([], shortVideoItems);
mirrorFeedsPerDomain();

writeImageSitemap(articles);
writeVideoSitemap(RUBRIC_DATA.catalog, RUBRIC_DATA.prime);
console.log(`[feeds] ${articles.length} articles — news/rss/atom/images générés`);