/**
 * Themed Actus harvested at build time from public RSS feeds, no AI or credits.
 * Rules: every source belongs to exactly one theme; Actus' own sources are excluded;
 * each keyword of a theme is served by a different source (rotation); articles that
 * resemble an already kept one (any theme, or the main Actus archive) are skipped.
 */
import { parseFeed } from "./free-news-sources.mjs";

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
export function selectThemeArticles(theme, bySource, kept, offset = 0) {
  const names = theme.sources.map((s) => s.name);
  const out = [];
  theme.keywords.forEach((kw, i) => {
    for (let k = 0; k < names.length; k++) {
      const name = names[(i + offset + k) % names.length];
      const pick = (bySource[name] || []).find((it) => matches(it, kw) && !kept.some((p) => p.link === it.link || similar(p.title, it.title)));
      if (pick) { const a = { ...pick, theme: theme.id, keyword: kw }; out.push(a); kept.push(a); break; }
    }
  });
  return out;
}

export async function harvestThemes(cat, previous = {}, mainTitles = []) {
  validateCatalogue(cat);
  const kept = mainTitles.map((title) => ({ title, link: "" }));
  const day = Math.floor(Date.now() / 86400000);
  const result = {};
  for (const theme of cat.themes) {
    const bySource = {};
    await Promise.all(theme.sources.map(async (s) => {
      try {
        const r = await fetch(s.url, { headers: UA, signal: AbortSignal.timeout(10000) });
        bySource[s.name] = r.ok ? parseFeed(await r.text(), s.name).filter((it) => !cat.excludedHosts.includes(host(it.link))) : [];
      } catch { bySource[s.name] = []; }
    }));
    const fresh = selectThemeArticles(theme, bySource, kept, day);
    const old = (previous[theme.id] || []).filter((o) => !fresh.some((f) => f.link === o.link));
    result[theme.id] = [...fresh, ...old]; // append-preserving archive
    console.log(`[themes] ${theme.label}: +${fresh.length} (${result[theme.id].length} archivés)`);
  }
  return result;
}
