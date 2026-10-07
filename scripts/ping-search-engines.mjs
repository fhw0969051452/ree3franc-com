#!/usr/bin/env node
// Post-deploy: soumet les sitemaps (pages, images, actualités) à Google Search
// Console et notifie les moteurs compatibles IndexNow (Bing, Yandex, Seznam,
// Naver, Yep...). Ne fait jamais échouer le déploiement : toute erreur est
// simplement journalisée.

const SITE = "https://ree-3.com";
const HOST = new URL(SITE).host;
const INDEXNOW_KEY = "b7f3c1d94e2a4f5aa1c6d80e39b27c4f";
const SITEMAPS = [
  `${SITE}/sitemap-index.xml`,
  `${SITE}/sitemap.xml`,
  `${SITE}/sitemap-i18n.xml`,
  `${SITE}/sitemap-images.xml`,
  `${SITE}/sitemap-videos.xml`,
  `${SITE}/news-sitemap.xml`,
  `${SITE}/sitemap-actualites.xml`,
  `${SITE}/sitemap-repertoire.xml`,
];
import { readdirSync } from "node:fs";
const REPERTOIRE = readdirSync("public").filter((f) => /^repertoire.*\.html$/.test(f)).map((f) => `/${f}`);
const BASE_PATHS = [
  "/",
  "/moments",
  "/cinema",
  "/prochainement",
  "/selection",
  "/studio-ia",
  "/monde",
  "/actus",
  "/magasin",
  "/nous-ecrire",
  "/podium",
];
// Locales publiées (le français est servi à la racine).
const LOCALES = ["en", "es", "de", "it", "pt", "ja", "zh"];
const KEY_PATHS = [
  ...BASE_PATHS,
  ...REPERTOIRE,
  ...LOCALES.flatMap((l) => BASE_PATHS.map((p) => (p === "/" ? `/${l}` : `/${l}${p}`))),
];

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function indexNow() {
  // IndexNow couvre Bing/Microsoft, Yandex, Seznam, Naver et Yep (index partagé).
  const urlList = [...KEY_PATHS.map((p) => `${SITE}${p}`), ...SITEMAPS];
  const endpoints = [
    "https://api.indexnow.org/indexnow",
    "https://www.bing.com/indexnow",
    "https://yandex.com/indexnow",
    "https://search.seznam.cz/indexnow",
  ];
  for (const endpoint of endpoints) {
    for (const batch of chunk(urlList, 100)) {
      try {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({
            host: HOST,
            key: INDEXNOW_KEY,
            keyLocation: `${SITE}/${INDEXNOW_KEY}.txt`,
            urlList: batch,
          }),
        });
        console.log(`[indexnow] ${endpoint} (${batch.length} urls) → ${r.status}`);
      } catch (e) {
        console.warn(`[indexnow] ${endpoint} échec:`, e.message);
      }
    }
  }
}

async function gscSubmit() {
  const lk = process.env.LOVABLE_API_KEY;
  const ck = process.env.GOOGLE_SEARCH_CONSOLE_API_KEY;
  if (!lk || !ck) {
    console.log("[gsc] connecteur absent — soumission Google ignorée");
    return;
  }
  const base = "https://connector-gateway.lovable.dev/google_search_console";
  const headers = { Authorization: `Bearer ${lk}`, "X-Connection-Api-Key": ck };

  let siteUrl = null;
  try {
    const r = await fetch(`${base}/webmasters/v3/sites`, { headers });
    const j = await r.json();
    const entries = (j?.siteEntry ?? []).filter((e) => e.permissionLevel !== "siteUnverifiedUser");
    siteUrl =
      entries.find((e) => e.siteUrl === `${SITE}/`)?.siteUrl ||
      entries.find((e) => e.siteUrl === `sc-domain:${HOST}`)?.siteUrl ||
      entries.find((e) => e.siteUrl.includes("ree3franc"))?.siteUrl ||
      null;
    console.log(`[gsc] propriété: ${siteUrl ?? "aucune"}`);
  } catch (e) {
    console.warn("[gsc] liste des propriétés échouée:", e.message);
    return;
  }
  if (!siteUrl) return;

  for (const sm of SITEMAPS) {
    try {
      const r = await fetch(
        `${base}/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps/${encodeURIComponent(sm)}`,
        { method: "PUT", headers },
      );
      console.log(`[gsc] sitemap ${sm} → ${r.status}`);
    } catch (e) {
      console.warn(`[gsc] sitemap ${sm} échec:`, e.message);
    }
  }

  for (const path of BASE_PATHS) {
    try {
      const r = await fetch(`${base}/v1/urlInspection/index:inspect`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          inspectionUrl: `${SITE}${path}`,
          siteUrl,
        }),
      });
      const body = await r.text();
      let verdict = "?";
      try {
        verdict = JSON.parse(body)?.inspectionResult?.indexStatusResult?.verdict ?? "?";
      } catch {}
      console.log(`[gsc] inspect ${path} → ${r.status} ${verdict}`);
    } catch (e) {
      console.warn(`[gsc] inspect ${path} échec:`, e.message);
    }
  }
}

await indexNow();
await gscSubmit();
console.log("[ping] terminé");
