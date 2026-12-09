#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { harvestThemes } from "./lib/theme-news.mjs";

// The full harvest takes 10+ minutes and made publishing time out: run it only on request.
if (!process.env.NEWS_THEMES_HARVEST) { console.log("[themes] archives publiées conservées (collecte : NEWS_THEMES_HARVEST=1)"); process.exit(0); }

const cat = JSON.parse(readFileSync("scripts/data/news-theme-sources.json", "utf8"));
const ARCHIVE = process.env.NEWS_THEMES_OUTPUT ? `${process.env.NEWS_THEMES_OUTPUT}/archive.json` : "scripts/data/news-themes-archive.json";
const PUBLIC = process.env.NEWS_THEMES_OUTPUT ? `${process.env.NEWS_THEMES_OUTPUT}/themes` : "public/actus/themes";
const pointer = JSON.parse(readFileSync("src/assets/news-themes-archive.json.asset.json", "utf8"));
const response = await fetch(new URL(pointer.url, "https://gtgwhte.com"));
if (!response.ok) throw new Error("Archive des thèmes inaccessible : collecte arrêtée pour préserver les articles");
const baseline = await response.json();
const local = existsSync(ARCHIVE) ? JSON.parse(readFileSync(ARCHIVE, "utf8")) : {};
const previous = Object.fromEntries(cat.themes.map((theme) => {
  const byLink = new Map((baseline[theme.id] || []).map((article) => [article.link, article]));
  const shard = `public/actus/themes/${theme.id}.json`;
  const published = existsSync(shard) ? JSON.parse(readFileSync(shard, "utf8")) : [];
  for (const article of [...(local[theme.id] || []), ...published]) byLink.set(article.link, article);
  return [theme.id, [...byLink.values()]];
}));
const main = existsSync("scripts/data/news-articles.json") ? JSON.parse(readFileSync("scripts/data/news-articles.json", "utf8")) : [];
const mainTitles = (Array.isArray(main) ? main : main.items || []).map((a) => a.title).filter(Boolean);
try {
  const result = await harvestThemes(cat, previous, mainTitles);
  for (const id of Object.keys(previous)) if ((previous[id]?.length || 0) > (result[id]?.length || 0)) result[id] = previous[id];
  if (process.env.NEWS_THEMES_OUTPUT) writeFileSync(ARCHIVE, JSON.stringify(result));
  mkdirSync(PUBLIC, { recursive: true });
  const index = cat.themes.map((t) => ({ id: t.id, label: t.label, keywords: t.keywords, sources: t.sources.map((s) => s.name), count: result[t.id]?.length || 0 }));
  writeFileSync(`${PUBLIC}/index.json`, JSON.stringify(index));
  for (const t of cat.themes) writeFileSync(`${PUBLIC}/${t.id}.json`, JSON.stringify(result[t.id] || []));
} catch (e) { console.warn("[themes] conservé l'existant:", e.message); }
