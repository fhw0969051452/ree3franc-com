#!/usr/bin/env node
// Post-deploy: soumet les sitemaps (pages, images, actualités) à Google Search
// Console et notifie les moteurs compatibles IndexNow (Bing, Yandex, Seznam,
// Naver, Yep...). Ne fait jamais échouer le déploiement : toute erreur est
// simplement journalisée.

export const SITE = "https://animeofficiel.com";
const HOST = new URL(SITE).host;
const INDEXNOW_KEY = "b7f3c1d94e2a4f5aa1c6d80e39b27c4f";
import { ALL_HOSTS, FEED_FILE } from "./lib/domains.mjs";
const SITEMAPS = [
  `${SITE}/sitemap-index.xml`,
  `${SITE}/sitemap.xml`,
  `${SITE}/sitemap-i18n.xml`,
  `${SITE}/sitemap-images.xml`,
  `${SITE}/sitemap-videos.xml`,
  `${SITE}/rss.xml`,
  `${SITE}/rss-selection.xml`,
  `${SITE}/rss-cinema.xml`,
  `${SITE}/rss-prochainement.xml`,
  `${SITE}/rss-magasin.xml`,
  `${SITE}/rss-magasin-produits.xml`,
  `${SITE}/rss-magasin-numerique.xml`,
  `${SITE}/rss-videos-courtes.xml`,
  `${SITE}/feeds.opml`,
  `${SITE}/news-sitemap.xml`,
  `${SITE}/sitemap-actualites.xml`,
  `${SITE}/sitemap-repertoire.xml`,
];
import { readdirSync } from "node:fs";
import { loadState, saveState, pendingPaths, markNotified, nowSec } from "./lib/trailer-state.mjs";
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
  "/partenaires",
  "/connexion",
  "/thematiques",
  "/nous-ecrire",
  "/podium",
];
// Locales publiées (le français est servi à la racine).
export const LOCALES = ["en", "es", "de", "it", "pt", "ja", "zh", "ko", "ar", "hi", "ru", "tr", "nl", "pl", "id", "vi", "th"];
export const KEY_PATHS = [
  ...BASE_PATHS,
  ...REPERTOIRE,
  ...LOCALES.flatMap((l) => BASE_PATHS.map((p) => (p === "/" ? `/${l}` : `/${l}${p}`))),
];

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export const ALIAS_HOSTS = ALL_HOSTS.filter((h) => h !== HOST);

async function submitBatch(label, batch, host = HOST) {
  try {
    const r = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`, urlList: batch }),
    });
    console.log(`[indexnow] ${label} (${batch.length} urls) → ${r.status}`);
    return r.ok;
  } catch (e) {
    console.warn(`[indexnow] ${label} échec:`, e.message);
    return false;
  }
}

// Pages de bande-annonce nouvelles ou modifiées uniquement (suivi par date de modification,
// scripts/data/trailer-index-state.json). Une page n'est marquée notifiée que si IndexNow a
// répondu 2xx ; en cas d'échec elle est renvoyée à la prochaine exécution.
async function indexNowTrailers({ dryRun = false } = {}) {
  const state = loadState();
  if (!state) {
    console.log("[indexnow] suivi des bandes-annonces absent (lancer npm run catalog:update) — rien à envoyer");
    return;
  }
  // --requeue[=préfixe] : remet en attente des pages déjà notifiées dont le gabarit a changé
  // (ex. --requeue=/trailer/). Le suivi garantit ensuite un seul envoi par page (pas de doublon).
  const rq = process.argv.find((x) => x.startsWith("--requeue"));
  if (rq) {
    const prefix = rq.split("=")[1] || "/trailer/";
    let n = 0;
    for (const [p, e] of Object.entries(state.urls)) if (p.startsWith(prefix) && e[2] >= e[1]) { e[1] = Math.max(e[1], nowSec()); e[2] = 0; n++; }
    console.log(`[indexnow] ${n} pages « ${prefix} » remises en attente`);
    if (!dryRun) saveState(state);
  }
  const pending = pendingPaths(state);
  console.log(`[indexnow] bandes-annonces à notifier : ${pending.length} sur ${Object.keys(state.urls).length}`);
  if (dryRun || !pending.length) return;
  for (const paths of chunk(pending, 10000)) {
    if (await submitBatch("bandes-annonces", paths.map((p) => `${SITE}${p}`))) {
      markNotified(state, paths);
      saveState(state);
    }
  }
}

async function indexNow({ dryRun = false } = {}) {
  // IndexNow couvre Bing/Microsoft, Yandex, Seznam, Naver et Yep (index partagé).
  const urlList = [...KEY_PATHS.map((p) => `${SITE}${p}`), ...SITEMAPS];
  if (!dryRun) for (const batch of chunk([...new Set(urlList)], 10000)) await submitBatch("pages et sitemaps", batch);
  if (!dryRun) {
    const roots = ["/", "/repertoire.html", "/sitemap.xml", ...KEY_PATHS.slice(0, 40)];
    for (const h of ALIAS_HOSTS) await submitBatch(`alias ${h}`, [...new Set(roots)].map((p) => `https://${h}${p}`), h);
    // Chaque flux est notifié sur son propre domaine, même en présence de redirections.
    const feedFiles = readdirSync("public/feeds/" + HOST).filter((f) => FEED_FILE.test(f));
    for (const h of [HOST, ...ALIAS_HOSTS]) {
      await submitBatch(`flux ${h}`, feedFiles.map((f) => `https://${h}/feeds/${h}/${f}`), h);
    }
  }
  await indexNowTrailers({ dryRun });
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
    const r = await fetch(`${base}/webmasters/v3/sites`, { headers, signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    const entries = (j?.siteEntry ?? []).filter((e) => e.permissionLevel !== "siteUnverifiedUser");
    siteUrl =
      entries.find((e) => e.siteUrl === `${SITE}/`)?.siteUrl ||
      entries.find((e) => e.siteUrl === `sc-domain:${HOST}`)?.siteUrl ||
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
         { method: "PUT", headers, signal: AbortSignal.timeout(15000) },
      );
      console.log(`[gsc] sitemap ${sm} → ${r.status}`);
    } catch (e) {
      console.warn(`[gsc] sitemap ${sm} échec:`, e.message);
    }
  }

  // Inspection only reads Google's stored state; it is not an indexing request.
}

if (process.argv[1]?.endsWith("ping-search-engines.mjs")) {
  const dryRun = process.argv.includes("--dry-run");
  await Promise.allSettled([indexNow({ dryRun }), dryRun ? Promise.resolve() : gscSubmit()]);
  console.log("[ping] terminé — notifications, pas de garantie d'indexation");
}
