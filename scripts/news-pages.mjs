import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export const SITE = "https://gtgwhte.com";
const SITE_BRAND = "GTGWHTE";
export const escapeHtml = (value = "") => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
export const plainText = (value = "") => String(value).replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/\s+/g, " ").trim();
const cleanSearchMetadata = (value = "") => String(value).replace(/[|—]/g, " ").replace(/\s+/g, " ").trim();
const safeUrl = (value) => {
  try { const url = new URL(String(value)); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
};
export const articlePath = (slug) => `/actus/${slug}.html`;

export function rssImageMarkup(image) {
  return image ? `\n      <media:content url="${escapeHtml(image)}" medium="image" />` : "";
}

export function normalizeArticles(items) {
  return items.flatMap((item) => {
    if (!item || !/^[a-z0-9-]+$/.test(item.slug || "") || !plainText(item.title)) return [];
    const published = Date.parse(item.publishedAt || item.published_at || item.date || "");
    return [{
      slug: item.slug, title: plainText(item.title),
      summary: plainText(item.excerpt || item.description || item.summary || item.content || item.title),
      content: plainText(item.content || item.description || item.excerpt || item.summary || item.title),
      image: safeUrl(item.image) || null,
      images: [...new Set([item.image, ...(Array.isArray(item.images) ? item.images : [])].map(safeUrl).filter(Boolean))].slice(0, 8),
      source: plainText(item.source_name || item.source || ""),
      sourceUrl: safeUrl(item.source_path || item.url || item.link || item.sourceUrl),
      ...(item.backfilled ? { backfilled: true } : {}),
      date: Number.isFinite(published) ? new Date(published).toISOString() : null,
    }];
  });
}

// Retain old URLs and content when the rotating upstream feed drops articles.
export function mergeArticles(previous, incoming) {
  const merged = new Map();
  const slugs = new Set();
  for (const article of normalizeArticles([...previous, ...incoming])) {
    const identity = article.sourceUrl || article.slug;
    const old = merged.get(identity);
    if (old) {
      merged.set(identity, { ...article, slug: old.slug, content: old.content.length > article.content.length ? old.content : article.content, image: article.image || old.image, images: [...new Set([...(old.images || []), ...(article.images || [])])].slice(0, 8), ...(old.backfilled || article.backfilled ? { backfilled: true } : {}), date: article.date || old.date });
    } else if (!slugs.has(article.slug)) {
      merged.set(identity, article);
      slugs.add(article.slug);
    }
  }
  return [...merged.values()].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
}

function documentHead(title, description, url, type = "website", date) {
  const seoTitle = cleanSearchMetadata(title);
  const seoDescription = cleanSearchMetadata(description);
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(seoTitle)}</title><meta name="description" content="${escapeHtml(seoDescription)}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${escapeHtml(url)}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${SITE_BRAND}">
<meta property="og:title" content="${escapeHtml(seoTitle)}"><meta property="og:description" content="${escapeHtml(seoDescription)}"><meta property="og:url" content="${escapeHtml(url)}">
${date ? `<meta property="article:published_time" content="${escapeHtml(date)}">` : ""}
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escapeHtml(seoTitle)}"><meta name="twitter:description" content="${escapeHtml(seoDescription)}">
<link rel="icon" href="/site-favicon-v47.ico" sizes="any"><link rel="stylesheet" href="/news-pages.css">`;
}

export function renderArticle(article, related = []) {
  const url = `${SITE}${articlePath(article.slug)}`;
  const title = `${article.title} | Actus · ${SITE_BRAND}`;
  const description = `${article.summary.slice(0, 135).trim()} — ${SITE_BRAND}`;
  const schema = {
    "@context": "https://schema.org", "@graph": [
      { "@type": "NewsArticle", headline: cleanSearchMetadata(article.title), description: cleanSearchMetadata(description), articleBody: article.content, url, mainEntityOfPage: url,
        ...(article.date ? { datePublished: article.date } : {}),
        ...(article.image ? { image: [article.image] } : {}),
        ...(article.sourceUrl ? { isBasedOn: article.sourceUrl } : {}),
        ...(article.source ? { author: { "@type": "Organization", name: article.source } } : {}),
        publisher: { "@type": "Organization", name: SITE_BRAND, logo: { "@type": "ImageObject", url: `${SITE}/central-app-512-v47.png` } },
      },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Actus", item: `${SITE}/actus-plan.html` }, { "@type": "ListItem", position: 2, name: cleanSearchMetadata(article.title), item: url }] },
    ],
  };
  const paragraphs = article.content.split(/(?<=[.!?])\s+/).filter(Boolean).map((p) => `<p>${escapeHtml(p)}</p>`).join("\n");
  return `<!doctype html><html lang="fr"><head>${documentHead(title, description, url, "article", article.date)}
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script></head>
<body class="news-page"><header><a href="/">${SITE_BRAND}</a><nav aria-label="Rubriques"><a href="/actus-plan.html">Actus</a><a href="/repertoire">Répertoire</a><a href="/cinema">Cinéma</a><a href="/selection">Sélection</a></nav></header>
<main><article><h1>${escapeHtml(article.title)}</h1><p class="news-byline">${article.date ? `<time datetime="${escapeHtml(article.date)}">${escapeHtml(new Date(article.date).toLocaleDateString("fr-FR"))}</time>` : ""}${article.source ? ` · ${escapeHtml(article.source)}` : ""}</p>
${article.image ? `<img class="news-image" src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}" loading="eager" decoding="async">` : ""}
${paragraphs}${article.sourceUrl ? `<p><a href="${escapeHtml(article.sourceUrl)}" rel="noopener noreferrer">Lire l’article original — ${escapeHtml(article.source || "Source")}</a></p>` : ""}</article>
${related.length ? `<section><h2>Autres actualités</h2><ul>${related.map((item) => `<li><a href="${articlePath(item.slug)}">${escapeHtml(item.title)}</a></li>`).join("")}</ul></section>` : ""}
<p><a href="/actus-plan.html">Toutes les actualités</a> · <a href="/actus">Ouvrir les carrousels Actus</a></p></main></body></html>`;
}

export function writeNewsPages(incoming, publicDir, archivePath) {
  let previous = [];
  if (existsSync(archivePath)) previous = JSON.parse(readFileSync(archivePath, "utf8"));
  const articles = mergeArticles(previous, incoming);
  if (!articles.length) return articles;
  mkdirSync(resolve(publicDir, "actus"), { recursive: true });
  for (const article of articles) {
    const related = articles.filter((item) => item.slug !== article.slug).slice(0, 4);
    const html = renderArticle(article, related);
    writeFileSync(resolve(publicDir, `actus/${article.slug}.html`), html);
    // Older inbound URLs continue to expose the complete article, not the SPA fallback.
    mkdirSync(resolve(publicDir, "actus", article.slug), { recursive: true });
    writeFileSync(resolve(publicDir, "actus", article.slug, "index.html"), html);
  }
  const title = `Actualités anime, manga, cinéma et séries | ${SITE_BRAND}`;
  const description = `Actualités anime, manga, cinéma et séries sur ${SITE_BRAND}, avec résumés et liens vers les sources disponibles.`;
  writeFileSync(resolve(publicDir, "actus-plan.html"), `<!doctype html><html lang="fr"><head>${documentHead(title, description, `${SITE}/actus-plan.html`)}</head><body class="news-page"><header><a href="/">${SITE_BRAND}</a><nav><a href="/actus">Carrousels Actus</a><a href="/repertoire">Répertoire</a></nav></header><main><h1>Actus · ${SITE_BRAND}</h1><ol class="news-list">${articles.map((a) => `<li><article><h2><a href="${articlePath(a.slug)}">${escapeHtml(a.title)}</a></h2><p>${escapeHtml(a.summary)}</p></article></li>`).join("")}</ol></main></body></html>`);
  writeFileSync(resolve(publicDir, "sitemap-actualites.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/actus-plan.html</loc></url>${articles.map((a) => `<url><loc>${SITE}${articlePath(a.slug)}</loc></url>`).join("")}</urlset>\n`);
  // Archive publique complète lue par la page Actus sans service payant.
  writeFileSync(resolve(publicDir, "actus/archive.json"), JSON.stringify({ generatedAt: new Date().toISOString(), articles }));
  mkdirSync(resolve(archivePath, ".."), { recursive: true });
  writeFileSync(archivePath, JSON.stringify(articles, null, 2) + "\n");
  return articles;
}