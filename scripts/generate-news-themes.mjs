#!/usr/bin/env node
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { harvestThemes } from "./lib/theme-news.mjs";

const cat = JSON.parse(readFileSync("scripts/data/news-theme-sources.json", "utf8"));
const ARCHIVE = "scripts/data/news-themes-archive.json";
const previous = existsSync(ARCHIVE) ? JSON.parse(readFileSync(ARCHIVE, "utf8")) : {};
const main = existsSync("scripts/data/news-articles.json") ? JSON.parse(readFileSync("scripts/data/news-articles.json", "utf8")) : [];
const mainTitles = (Array.isArray(main) ? main : main.items || []).map((a) => a.title).filter(Boolean);
try {
  const result = await harvestThemes(cat, previous, mainTitles);
  for (const id of Object.keys(previous)) if ((previous[id]?.length || 0) > (result[id]?.length || 0)) result[id] = previous[id];
  writeFileSync(ARCHIVE, JSON.stringify(result));
  mkdirSync("public/actus/themes", { recursive: true });
  const index = cat.themes.map((t) => ({ id: t.id, label: t.label, keywords: t.keywords, sources: t.sources.map((s) => s.name), count: result[t.id]?.length || 0 }));
  writeFileSync("public/actus/themes/index.json", JSON.stringify(index));
  for (const t of cat.themes) writeFileSync(`public/actus/themes/${t.id}.json`, JSON.stringify(result[t.id] || []));
} catch (e) { console.warn("[themes] conservé l'existant:", e.message); }
