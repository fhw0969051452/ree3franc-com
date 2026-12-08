/**
 * Themed Actus harvested at build time from public RSS feeds, no AI or credits.
 * Rules: every source belongs to exactly one theme; Actus' own sources are excluded;
 * each keyword of a theme is served by a different source (rotation); articles that
 * resemble an already kept one (any theme, or the main Actus archive) are skipped.
 */
import { parseFeed, extractArticle } from "./free-news-sources.mjs";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";

const UA = { "User-Agent": "Mozilla/5.0 (compatible; Central20158Bot/1.0; +https://gtgwhte.com)" };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const norm = (s = "") => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const tokens = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3));

export function similar(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return false;
  let inter = 0; for (const w of A) if (B.has(w)) inter++;
  return inter / Math.min(A.size, B.size) >= 0.6;
}

const matches = (item, kw) => new RegExp(`(^|[^a-z0-9])${norm(kw).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(norm(`${item.title} ${item.description}`));

/** Throws when a source is reused across themes or comes from an excluded host. */
export function validateCatalogue(cat) {
  const seen = new Map();
  for (const t of cat.themes) for (const s of t.sources) {
    const h = host(s.url);
    if (cat.excludedHosts.includes(h)) throw new Error(`${s.name} est une source Actus exclue`);
    if (seen.has(h)) throw new Error(`${s.name} déjà utilisée par ${seen.get(h)}`);
    seen.set(h, t.id);
  }
}

/** Picks articles: keyword i is served by source (i + offset) mod n, never the same source twice for one keyword. */
export const THEME_ARTICLE_TARGET = 200;
export function selectThemeArticles(theme, bySource, kept, offset = 0, target = THEME_ARTICLE_TARGET) {
  const out = [];
  const names = theme.sources.map((s) => s.name);
  // Rotate sources at every draw instead of taking only one article per keyword.
  let progress = true;
  while (out.length < target && progress) {
    progress = false;
    for (let i = 0; i < names.length && out.length < target; i++) {
      const name = names[(i + offset) % names.length];
      const pick = (bySource[name] || []).find((it) => theme.keywords.some((kw) => matches(it, kw)) && !kept.some((p) => p.link === it.link || similar(p.title, it.title)));
      if (!pick) continue;
      const keyword = theme.keywords.find((kw) => matches(pick, kw));
      const article = { ...pick, theme: theme.id, keyword };
      out.push(article); kept.push(article); progress = true;
    }
  }
  return out;
}

async function collectSource(source, excluded) {
  const items = new Map();
  for (let page = 1; page <= 8; page++) {
    const url = new URL(source.url);
    if (page > 1) url.searchParams.set("paged", String(page));
    url.searchParams.set("posts_per_page", "50");
    try {
      const response = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000) });
      if (!response.ok) break;
      const batch = parseFeed(await response.text(), source.name).filter((it) => !excluded.includes(host(it.link)));
      const before = items.size;
      batch.forEach((it) => items.set(it.link, it));
      if (items.size === before || items.size >= 250) break;
    } catch { break; }
  }
  return [...items.values()];
}

async function completeArticles(items, limit = 200) {
  const queue = items.filter((a) => !a.content_complete).slice(0, limit);
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item) return;
      try {
        const response = await fetch(item.link, { headers: UA, signal: AbortSignal.timeout(7000) });
        if (!response.ok) continue;
        const html = await response.text();
        if (/"isAccessibleForFree"\s*:\s*false/.test(html)) continue;
        const fallback = extractArticle(html);
        const dom = new JSDOM(html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ""), { url: item.link });
        const readable = new Readability(dom.window.document).parse();
        const text = readable?.textContent?.trim() || fallback.text;
        if (/subscribe to (?:read|continue)|sign in to (?:read|continue)|abonnez-vous pour (?:lire|continuer)/i.test(text)) continue;
        const images = fallback.images;
        dom.window.close();
        if (text.length > (item.content || "").length) {
          item.content = text;
          item.content_complete = true;
        }
        item.images = [...new Set([...(item.images || []), ...images])].slice(0, 8);
        item.image ||= item.images[0] || null;
      } catch { /* retain feed text; no paywall or login bypass */ }
    }
  }));
}

export async function harvestThemes(cat, previous = {}, mainTitles = []) {
  validateCatalogue(cat);
  const kept = [...mainTitles.map((title) => ({ title, link: "" })), ...Object.values(previous).flat()];
  const day = Math.floor(Date.now() / 86400000);
  const result = {};
  for (const theme of cat.themes) {
    const bySource = {};
    await Promise.all(theme.sources.map(async (s) => { bySource[s.name] = await collectSource(s, cat.excludedHosts); }));
    const old = previous[theme.id] || [];
    const fresh = selectThemeArticles(theme, bySource, kept, day);
    result[theme.id] = [...fresh, ...old];
    await completeArticles(result[theme.id]);
    console.log(`[themes] ${theme.label}: +${fresh.length} (${result[theme.id].length} archivés, ${result[theme.id].filter(a => a.content_complete).length} textes récupérés)`);
  }
  return result;
}
