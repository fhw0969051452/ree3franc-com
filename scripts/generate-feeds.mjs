#!/usr/bin/env node
/**
 * Génère les flux de contenu pour les moteurs de recherche :
 *  - public/news-sitemap.xml        (Google News / Bing News / Yandex News)
 *  - public/rss.xml + public/atom.xml (agrégateurs, Firefox/Pocket, lecteurs RSS)
 *  - public/sitemap-images.xml      (Google Images, Bing Images, Yandex Images)
 * Les articles proviennent du cache d'actualités (Lovable Cloud).
 * Les erreurs de récupération des articles conservent les fichiers existants.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { writeRubricFeeds, mirrorFeedsPerDomain } from "./rubric-feeds.mjs";

const SITE = "https://animeofficiel.com";
const SITE_NAME = "animeofficiel.com";
const PUBLIC_DIR = resolve(process.cwd(), "public");
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plainText = (s = "") =>
  String(s)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
const safeHttpUrl = (value) => {
  try {
    const url = new URL(String(value));
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
};

async function fetchArticles() {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.warn("[feeds] Supabase credentials missing; preserving existing news pages and feeds");
    return null;
  }
  try {
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/news_cache?key=eq.all&select=payload,updated_at`,
      { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } },
    );
    if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
    const rows = await r.json();
    const items = rows?.[0]?.payload?.items ?? [];
    const uniqueArticles = new Map();
    for (const item of items) {
      if (!item?.slug || !/^[a-z0-9-]+$/.test(item.slug) || !item?.title || uniqueArticles.has(item.slug)) continue;
      uniqueArticles.set(item.slug, item);
    }
    return [...uniqueArticles.values()]
      .slice(0, 300)
      .flatMap((i) => {
        const published = Date.parse(i.publishedAt || i.published_at || i.date || "");
        if (!Number.isFinite(published)) return [];
        return [{
          slug: i.slug,
          title: i.title,
          summary: i.excerpt || i.content || i.title,
          content: plainText(i.description || i.content || i.excerpt || i.title),
          image: safeHttpUrl(i.image) || null,
          source: i.source_name || i.source || "",
          sourceUrl: safeHttpUrl(i.url || i.link),
          date: new Date(published).toISOString(),
        }];
      });
  } catch (e) {
    console.warn("[feeds] articles indisponibles:", e.message);
    return null;
  }
}

function writeArticlePages(articles) {
  const validArticles = articles.filter((article) => /^[a-z0-9-]+$/.test(article.slug));
  const manifestPath = resolve(PUBLIC_DIR, ".generated-news-pages.json");
  let previousSlugs = [];
  try {
    previousSlugs = JSON.parse(readFileSync(manifestPath, "utf8"));
  } catch {
    previousSlugs = [];
  }
  const currentSlugs = new Set(validArticles.map((article) => article.slug));
  for (const slug of previousSlugs) {
    if (/^[a-z0-9-]+$/.test(slug) && !currentSlugs.has(slug)) {
      rmSync(resolve(PUBLIC_DIR, "actus", slug, "index.html"), { force: true });
    }
  }

  for (const article of validArticles) {
    const articleUrl = `${SITE}/actus/${article.slug}`;
    const title = `${article.title} | ${SITE_NAME} · Central 20158`;
    const description = plainText(article.summary).slice(0, 180);
    const body = article.content
      .split(/(?<=[.!?])\s+/)
      .filter(Boolean)
      .map((paragraph) => `<p>${esc(paragraph)}</p>`)
      .join("\n");
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      headline: article.title,
      description,
      datePublished: article.date,
      mainEntityOfPage: articleUrl,
      ...(article.image ? { image: [article.image] } : {}),
      ...(article.source ? { author: { "@type": "Organization", name: article.source } } : {}),
    };
    const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${esc(articleUrl)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(articleUrl)}">${article.image ? `<meta property="og:image" content="${esc(article.image)}">` : ""}
<script type="application/ld+json">${JSON.stringify(articleSchema).replace(/</g, "\\u003c")}</script>
<style>body{margin:0;background:#0b0b14;color:#f5f5fa;font:17px/1.75 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:24px}nav,p{color:#c8c8d2}a{color:#b7a5ff}h1{font-size:clamp(2rem,6vw,3rem);line-height:1.15}article img{display:block;max-width:100%;height:auto;margin:24px 0;border-radius:16px}article p{margin:1.2em 0}</style></head>
<body><main><nav><a href="/actus">Actualités Central 20158</a></nav><article>
<h1>${esc(article.title)}</h1><p><time datetime="${esc(article.date)}">${esc(new Date(article.date).toLocaleDateString("fr-FR"))}</time>${article.source ? ` · ${esc(article.source)}` : ""}</p>
${article.image ? `<img src="${esc(article.image)}" alt="${esc(article.title)}" width="800" loading="eager">` : ""}
${body || `<p>${esc(description)}</p>`}
${article.sourceUrl ? `<p><a href="${esc(article.sourceUrl)}" rel="noopener noreferrer">Lire l'article original</a></p>` : ""}
</article><p><a href="/actus">Retour aux actualités</a></p></main></body></html>`;
    const pageDir = resolve(PUBLIC_DIR, "actus", article.slug);
    mkdirSync(pageDir, { recursive: true });
    writeFileSync(resolve(pageDir, "index.html"), html);
  }
  writeFileSync(manifestPath, JSON.stringify([...currentSlugs]));
}

function writeNewsSitemap(articles) {
  const now = Date.now();
  // Google News n'accepte que les 2 derniers jours ; on garde une fenêtre de 48 h.
  const recent = articles.filter((a) => {
    const age = now - Date.parse(a.date);
    return age >= 0 && age < 48 * 3600 * 1000;
  }).slice(0, 1000);
  const body = recent
    .map(
      (a) => `  <url>
    <loc>${SITE}/actus/${esc(a.slug)}</loc>
    <news:news>
      <news:publication>
        <news:name>${SITE_NAME}</news:name>
        <news:language>fr</news:language>
      </news:publication>
      <news:publication_date>${a.date}</news:publication_date>
      <news:title>${esc(a.title)}</news:title>
    </news:news>${a.image ? `\n    <image:image><image:loc>${esc(a.image)}</image:loc></image:image>` : ""}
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
    <title>${SITE_NAME} — Actualités anime, manga et cinéma</title>
    <link>${SITE}/actus</link>
    <description>Actualités anime, manga et cinéma sur ${SITE_NAME} : prochaines sorties et sélections. Central 20158.</description>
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
  <title>${SITE_NAME} — Actualités anime, manga et cinéma</title>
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
  { page: "/", files: ["/favicon.png", "/icons/favicon-512.png"], caption: "animeofficiel.com — anime, manga et cinéma" },
  { page: "/studio-ia", files: ["/images/aihub-player-bg.jpg", "/images/aihub-player-bottom.png"], caption: "Studio IA et Game Station animeofficiel.com" },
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
  const pageUrls = new Set();
  const addEntry = (loc, images) => {
    if (pageUrls.has(loc)) return;
    pageUrls.add(loc);
    const imageUrls = new Set();
    const uniqueImages = images.filter((image) => {
      if (!image.loc || imageUrls.has(image.loc)) return false;
      imageUrls.add(image.loc);
      return true;
    });
    if (uniqueImages.length) entries.push({ loc, images: uniqueImages });
  };
  addEntry(`${SITE}/`, [...new Set([...PAGE_IMAGES[0].files, ...localImages])].map((f) => ({
      loc: `${SITE}${f}`,
      title: "animeofficiel.com — anime, manga et cinéma",
    })));
  rubricImages(entries, RUBRIC_DATA.catalog, "/selection", 300);
  rubricImages(entries, RUBRIC_DATA.prime, "/cinema", 300);
  rubricImages(entries, RUBRIC_DATA.catalog.slice(0, 120), "/moments", 120);
  rubricImages(entries, RUBRIC_DATA.prime.slice(0, 120), "/prochainement", 120);
  for (const a of articles.filter((a) => a.image).slice(0, 500)) {
    addEntry(`${SITE}/actus/${a.slug}`, [{ loc: a.image, title: a.title }]);
  }
  for (const entry of entries) {
    const seenImages = new Set();
    entry.images = entry.images.filter((image) => {
      if (seenImages.has(image.loc)) return false;
      seenImages.add(image.loc);
      return true;
    });
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map(
    (e) => `  <url>
    <loc>${esc(e.loc)}</loc>
${e.images
  .map((i) => `    <image:image><image:loc>${esc(i.loc)}</image:loc></image:image>`)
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
    <description>${esc(title)} — ${SITE_NAME}</description>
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
  const loc = `${SITE}${path}`;
  if (!entries.some((entry) => entry.loc === loc) && images.length) {
    entries.push({ loc, images });
  }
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
        thumbnail: x.cover || x.banner,
        title: x.title,
        description: (x.summary || x.title || "").slice(0, 2048) || x.title,
        playerLoc: `https://www.youtube.com/embed/${x.trailerId}`,
      }));

  const entries = [
    ...videoUrl("/selection", catalog, 1500),
    ...videoUrl("/cinema", prime, 500),
  ].filter((v) => v.thumbnail && v.title);
  const uniqueEntries = [...new Map(entries.map((entry) => [entry.loc, entry])).values()];

  const hostedEntries = uniqueEntries.map((entry) => ({
    ...entry,
    keywords: ["bande-annonce", "trailer", "anime", "cinéma"],
  }));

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
      <video:player_loc allow_embed="yes">${esc(v.playerLoc)}</video:player_loc>
      ${v.keywords.map((k) => `<video:tag>${esc(k)}</video:tag>`).join("\n      ")}
    </video:video>
  </url>`,
  )
  .join("\n")}
</urlset>
`;
  writeFileSync(resolve(PUBLIC_DIR, "sitemap-videos.xml"), xml);
  console.log(`[feeds] sitemap-videos.xml — ${hostedEntries.length} URLs vidéo canoniques`);
  return hostedEntries;
}

const articles = await fetchArticles();
if (articles !== null) {
  writeArticlePages(articles);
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

rubricRss("rss-selection.xml", "Sélection anime — animeofficiel.com", "/selection", catItems);
rubricRss("rss-cinema.xml", "Cinéma anime — animeofficiel.com", "/cinema", primeItems);
rubricRss("rss-prochainement.xml", "Prochaines sorties anime — animeofficiel.com", "/prochainement", soonItems);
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