// Lovanet API edge function: translation, news feeds, multilingual trailers.
import bannerMedia from "../_shared/bannerMedia.json" with { type: "json" };
import { createBannerMediaProxy } from "../_shared/bannerMediaProxy.ts";
import { isDailyCatalogAdmin, runDailyCatalog } from './dailyCatalog.ts';
import { runChannelImport } from './channelImport.ts';
import { readImageBodyLimited, redirectToImage } from './imageProxy.ts';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, range",
  "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
  "Access-Control-Expose-Headers": "Accept-Ranges, Content-Length, Content-Range, Content-Type, ETag, Last-Modified",
};
const bannerMediaProxy = createBannerMediaProxy(bannerMedia);

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

/* ---------------------------------- cache --------------------------------- */
const cache = new Map<string, { at: number; value: any }>();
function getCache<T>(key: string, ttlMs: number): T | null {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  return null;
}
function setCache(key: string, value: any) {
  cache.set(key, { at: Date.now(), value });
}

const DISALLOWED_HOST_SUFFIXES = [
  "localhost",
  ".localhost",
  ".local",
  ".internal",
  ".test",
  ".example",
  ".invalid",
];

function isIPv4(value: string) {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(value);
}

function parseIPv4(value: string) {
  const parts = value.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part) || part < 0 || part > 255)) return null;
  return parts;
}

function isPrivateIPv4(value: string) {
  const parts = parseIPv4(value);
  if (!parts) return false;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function isIPv6(value: string) {
  return value.includes(":");
}

function isPrivateIPv6(value: string) {
  const normalized = value.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80:")
  );
}

function isBlockedHost(hostname: string) {
  const lower = hostname.toLowerCase();
  return DISALLOWED_HOST_SUFFIXES.some((suffix) => lower === suffix || lower.endsWith(suffix));
}

async function isPrivateTarget(hostname: string) {
  if (isIPv4(hostname)) return isPrivateIPv4(hostname);
  if (isIPv6(hostname)) return isPrivateIPv6(hostname);
  if (isBlockedHost(hostname)) return true;

  if (typeof Deno.resolveDns === "function") {
    try {
      const records = await Deno.resolveDns(hostname, "A");
      if (records.some(isPrivateIPv4)) return true;
    } catch {
      // ignore DNS resolvers that fail for public names
    }
    try {
      const records = await Deno.resolveDns(hostname, "AAAA");
      if (records.some(isPrivateIPv6)) return true;
    } catch {
      // ignore DNS resolvers that fail for public names
    }
  }

  return false;
}

function getRequestSecret(req: Request) {
  const authHeader = req.headers.get("Authorization") || "";
  return (
    req.headers.get("x-sync-secret") ||
    (authHeader.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : null)
  );
}

async function requireSyncSecret(req: Request) {
  const secret = Deno.env.get("SYNC_SECRET");
  const headerSecret = getRequestSecret(req);
  return typeof secret === "string" && secret.length > 0 && headerSecret === secret;
}

function requirePublicClientKey(req: Request) {
  const apiKey = req.headers.get("apikey") || "";
  // The platform gateway validates the project's publishable key before this
  // handler runs. Publishable keys are intentionally different from the
  // legacy SUPABASE_ANON_KEY, so comparing both values rejects valid clients.
  return apiKey.length > 0;
}

/* ------------------------- persistent (DB) cache -------------------------- */
const CACHE_DB_URL = Deno.env.get("SUPABASE_URL");
const CACHE_DB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

async function readDbCache<T>(key: string): Promise<{ value: T; updatedAt: number } | null> {
  if (!CACHE_DB_URL || !CACHE_DB_KEY) return null;
  try {
    const res = await fetch(
      `${CACHE_DB_URL}/rest/v1/news_cache?key=eq.${encodeURIComponent(key)}&select=payload,updated_at`,
      { headers: { apikey: CACHE_DB_KEY, Authorization: `Bearer ${CACHE_DB_KEY}` } },
    );
    if (!res.ok) return null;
    const rows = await res.json();
    const row = rows?.[0];
    if (!row?.payload) return null;
    return { value: row.payload.value as T, updatedAt: new Date(row.updated_at).getTime() };
  } catch {
    return null;
  }
}

async function writeDbCache(key: string, value: unknown) {
  if (!CACHE_DB_URL || !CACHE_DB_KEY) return;
  try {
    await fetch(`${CACHE_DB_URL}/rest/v1/news_cache?on_conflict=key`, {
      method: "POST",
      headers: {
        apikey: CACHE_DB_KEY,
        Authorization: `Bearer ${CACHE_DB_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify([{ key, payload: { value }, updated_at: new Date().toISOString() }]),
    });
  } catch (error) {
    console.error("db cache write failed", key, error);
  }
}

/* -------------------------------- translate ------------------------------- */

// Chaque fournisseur a un délai court : sans cela une miroir lent bloque la fonction jusqu'au 504 IDLE_TIMEOUT (150 s).
const PROVIDER_TIMEOUT_MS = 3500;
function tfetch(input: string, init: RequestInit = {}): Promise<Response> {
  return fetch(input, { ...init, signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS) });
}


async function googleTranslateApi(texts: string[], target: string): Promise<string[]> {
  const key = Deno.env.get("GOOGLE_API_KEY");
  if (!key) throw new Error("missing-google-key");
  const res = await tfetch(`https://translation.googleapis.com/language/translate/v2?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ q: texts.map((t) => t.slice(0, 4500)), target, format: "text" }),
  });
  if (!res.ok) throw new Error(`gapi-${res.status}`);
  const data = await res.json();
  const rows = data?.data?.translations;
  if (!Array.isArray(rows) || rows.length !== texts.length) throw new Error("gapi-shape");
  return rows.map((r: any, i: number) => String(r?.translatedText || texts[i]));
}

// Free translation providers, tried in order. Google's public gtx endpoint often
// answers 429 from datacenter IPs, so we keep community mirrors as fallbacks.
async function gtxTranslate(text: string, target: string): Promise<string> {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=` +
    encodeURIComponent(text.slice(0, 4500));
  const res = await tfetch(url);
  if (!res.ok) throw new Error(`gtx-${res.status}`);
  const data = await res.json();
  const chunks = Array.isArray(data?.[0]) ? data[0] : [];
  const out = chunks.map((c: any) => (Array.isArray(c) ? c[0] : "")).join("");
  if (!out) throw new Error("gtx-empty");
  const detected = String(data?.[2] || "").toLowerCase();
  // Same text is a legitimate result when the source language already matches the target.
  if (out.trim() === text.trim() && detected && !detected.startsWith(target)) throw new Error("gtx-noop");
  return out;
}

async function myMemoryTranslate(text: string, target: string, source: string): Promise<string> {
  if (!source || source === "auto" || source === target) throw new Error("mm-source");
  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}` +
    `&langpair=${encodeURIComponent(source)}|${encodeURIComponent(target)}`;
  const res = await tfetch(url);
  if (!res.ok) throw new Error(`mm-${res.status}`);
  const data = await res.json();
  const out = String(data?.responseData?.translatedText || "");
  const match = Number(data?.responseData?.match || 0);
  if (!out || /MYMEMORY WARNING|INVALID|SELECT TWO DISTINCT|QUERY LENGTH|QUOTA/i.test(out)) throw new Error("mm-empty");
  if (match && match < 0.5) throw new Error("mm-low-match");
  return out;
}


const LIBRE_ENDPOINTS = [
  "https://translate.disroot.org/translate",
  "https://translate.terraprint.co/translate",
  "https://libretranslate.com/translate",
];

async function libreTranslate(text: string, target: string, source: string): Promise<string> {
  let lastError: unknown = null;
  for (const endpoint of LIBRE_ENDPOINTS) {
    try {
      const res = await tfetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
        },
        body: JSON.stringify({ q: text.slice(0, 4500), source: source || "auto", target, format: "text" }),
      });
      if (!res.ok) {
        const detail = (await res.text().catch(() => "")).slice(0, 160);
        throw new Error(`libre-${res.status}:${endpoint}:${detail}`);
      }
      const data = await res.json();
      const out = String(data?.translatedText || "");
      if (!out) throw new Error("libre-empty");
      const detected = String(data?.detectedLanguage?.language || "").toLowerCase();
      // Identical output is only valid when the text was already in the target language.
      if (out.trim() === text.trim() && detected && detected !== target) throw new Error("libre-noop");
      return out;
    } catch (error) {
      lastError = error;
      console.warn("libre endpoint failed", endpoint, String((error as Error)?.message || error));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("libre-failed");
}

const LINGVA_ENDPOINTS = ["https://lingva.ml/api/v1", "https://lingva.garudalinux.org/api/v1"];

async function lingvaTranslate(text: string, target: string, source: string): Promise<string> {
  const from = source && source !== "auto" ? source : "auto";
  let lastError: unknown = null;
  for (const base of LINGVA_ENDPOINTS) {
    try {
      const res = await tfetch(`${base}/${from}/${target}/${encodeURIComponent(text.slice(0, 2000))}`);
      if (!res.ok) throw new Error(`lingva-${res.status}`);
      const data = await res.json();
      const out = String(data?.translation || "");
      if (!out) throw new Error("lingva-empty");
      const detected = String(data?.info?.detectedSource || "").toLowerCase();
      if (out.trim() === text.trim() && detected && detected !== target) throw new Error("lingva-noop");
      return out;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("lingva-failed");
}

async function translateOne(text: string, target: string, source = "auto"): Promise<string> {
  const mmSource = source && source !== "auto" ? source : /[à-ÿ]|(^|\s)(le|la|les|des|une|est|dans|pour)(\s|$)/i.test(text) ? "fr" : "en";
  const providers = [
    () => libreTranslate(text, target, source || "auto"),
    () => gtxTranslate(text, target),
    () => lingvaTranslate(text, target, source || "auto"),
    () => myMemoryTranslate(text, target, mmSource),
  ];
  let lastError: unknown = null;
  const deadline = Date.now() + 9000;
  for (const run of providers) {
    if (Date.now() > deadline) break;
    try {
      const out = await run();
      if (out && out.trim()) return out;
    } catch (error) {
      lastError = error;
      console.warn("translate provider failed", target, String((error as Error)?.message || error));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("translate-failed");
}

async function handleTranslate(req: Request) {
  const body = await req.json().catch(() => ({}));
  const texts: string[] = Array.isArray(body?.texts) ? body.texts : body?.text ? [body.text] : [];
  const target = String(body?.target_lang || body?.target || "fr").toLowerCase();
  const rawSource = String(body?.source_lang || body?.source || "auto").toLowerCase();
  // Never trust a declared source: content mixes FR/EN/JA. Auto-detection happens per provider.
  const source = "auto";
  const clean = Array.from(new Set(texts.map((t) => String(t || "").trim()).filter(Boolean))).slice(0, 40);
  if (!clean.length) return json({ translations: [] });
  void rawSource;


  const requestDeadline = Date.now() + 25_000;
  const translations: Array<{ original_text: string; translated_text: string }> = [];
  for (let i = 0; i < clean.length; i += 20) {
    const slice = clean.slice(i, i + 20);
    const pending: string[] = [];
    const done = await Promise.all(
      slice.map(async (text) => {
        const key = `tr:${target}:${text}`;
        const cached = getCache<string>(key, 86_400_000);
        if (cached) return { original_text: text, translated_text: cached };
        if (Date.now() > requestDeadline) return { original_text: text, translated_text: text };
        try {
          const translated = await translateOne(text, target, source);
          setCache(key, translated);
          return { original_text: text, translated_text: translated };
        } catch {
          pending.push(text);
          return { original_text: text, translated_text: text };
        }
      }),
    );
    // Traduction IA payante entièrement supprimée : aucun crédit consommé.

    translations.push(...done);
  }
  return json({ translations, target_lang: target });
}

/* --------------------------- multilingual trailers ------------------------ */
type TrailerHit = { id: string; title: string; source: string };

function classifyVersion(title: string, channel: string): string | null {
  const t = `${title} ${channel}`.toLowerCase();
  if (/\bvf\b|version fran|doubl(é|e) fran|french dub/.test(t)) return "vf";
  if (/vostfr|sous-titr|vost fr|bande[- ]annonce/.test(t)) return "vostfr";
  if (/english dub|dub\b|doublage anglais/.test(t)) return "endub";
  if (/english sub|eng sub|subtitled/.test(t)) return "ensub";
  if (/pv|予告|trailer|teaser|official/.test(t)) return "vo";
  return null;
}

async function ytScrapeSearch(query: string): Promise<TrailerHit[]> {
  try {
    const res = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok) {
      console.error("youtube scrape http", res.status);
      return [];
    }
    const html = await res.text();
    const unescape = (value: string) =>
      value.replace(/\\u0026/g, "&").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
    const chunks = html.split('"videoRenderer":{"videoId":"').slice(1);
    const hits: TrailerHit[] = [];
    const seen = new Set<string>();
    for (const chunk of chunks) {
      const id = chunk.slice(0, 11);
      if (!/^[\w-]{11}$/.test(id) || seen.has(id)) continue;
      const window = chunk.slice(0, 3000);
      const title = window.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1];
      const channel =
        window.match(/"longBylineText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1] ||
        window.match(/"ownerText":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/)?.[1] ||
        "YouTube";
      if (!title) continue;
      seen.add(id);
      hits.push({ id, title: unescape(title), source: unescape(channel) });
      if (hits.length >= 8) break;
    }
    return hits;
  } catch (error) {
    console.error("youtube scrape failed", error);
    return [];
  }
}

async function ytApiSearch(query: string, key: string): Promise<TrailerHit[]> {
  const url =
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&videoEmbeddable=true&q=` +
    `${encodeURIComponent(query)}&key=${key}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error("youtube search failed", res.status, await res.text().catch(() => ""));
    return [];
  }
  const data = await res.json();
  return (data?.items || [])
    .map((item: any) => ({
      id: item?.id?.videoId,
      title: item?.snippet?.title || "",
      source: item?.snippet?.channelTitle || "YouTube",
    }))
    .filter((hit: TrailerHit) => Boolean(hit.id));
}

async function ytSearch(query: string, key?: string): Promise<TrailerHit[]> {
  // Prefer the official YouTube Data API (GOOGLE_API_KEY / YOUTUBE_API_KEY):
  // more reliable VO/VF/VOSTFR metadata than HTML scraping.
  if (key) {
    const api = await ytApiSearch(query, key);
    if (api.length) return api;
  }
  return await ytScrapeSearch(query);
}

async function handleMultilingualTrailers(url: URL) {
  const q = (url.searchParams.get("q") || "").trim();
  if (!q) return json({ results: {} });
  const cacheKey = `mt:${q.toLowerCase()}`;
  const cached = getCache<any>(cacheKey, 6 * 3600_000);
  if (cached) return json({ results: cached, cached: true });

  const key = Deno.env.get("YOUTUBE_API_KEY") || Deno.env.get("GOOGLE_API_KEY") || undefined;

  const queries: Array<[string, string]> = [
    ["vostfr", `${q} bande annonce VOSTFR`],
    ["vf", `${q} bande annonce VF officielle`],
    ["vo", `${q} anime official trailer PV`],
    ["ensub", `${q} official trailer english subtitles`],
    ["endub", `${q} english dub trailer`],
  ];

  const results: Record<string, TrailerHit[]> = {};
  const searched = await Promise.all(queries.map(([code, query]) => ytSearch(query, key).then((hits) => [code, hits] as const)));
  for (const [code, hits] of searched) {
    const strict = hits.filter((hit) => classifyVersion(hit.title, hit.source) === code);
    const chosen = (strict.length ? strict : code === "vo" ? hits : []).slice(0, 4);
    if (chosen.length) results[code] = chosen;
  }
  setCache(cacheKey, results);
  return json({ results });
}

/* ----------------------------------- news --------------------------------- */
const NEWS_SOURCES = [
  { id: "anime-news-network-fr", name: "Anime News Network FR", url: "https://www.animenewsnetwork.com/all/rss.xml", categories: ["anime", "manga"], group: "Anime News Network", language: "en", site: "https://www.animenewsnetwork.com" },
  { id: "manga-news", name: "Manga News", url: "https://www.manga-news.com/index.php/rss/news", categories: ["manga", "anime"], group: "Manga News", language: "fr", site: "https://www.manga-news.com" },
  { id: "adala-news", name: "Adala News", url: "https://adala-news.fr/feed/", categories: ["anime", "manga"], group: "Adala News", language: "fr", site: "https://adala-news.fr" },
  { id: "anime-otaku", name: "Anime Otaku", url: "https://www.animeotaku.fr/feed/", categories: ["anime"], group: "Anime Otaku", language: "fr", site: "https://www.animeotaku.fr" },
  { id: "planete-jeunesse", name: "Planète Jeunesse", url: "https://www.planete-jeunesse.com/rss.xml", categories: ["anime"], group: "Planète Jeunesse", language: "fr", site: "https://www.planete-jeunesse.com" },
  { id: "nautiljon", name: "Nautiljon", url: "https://www.nautiljon.com/rss/news.xml", categories: ["anime", "manga", "pop-culture"], group: "Nautiljon", language: "fr", site: "https://www.nautiljon.com" },
  { id: "otakugame", name: "OtakuGame", url: "https://otakugame.fr/feed/", categories: ["anime", "gaming"], group: "OtakuGame", language: "fr", site: "https://otakugame.fr" },
  { id: "coyote-mag", name: "Coyote Mag", url: "https://www.coyotemag.fr/feed/", categories: ["manga", "anime"], group: "Coyote Mag", language: "fr", site: "https://www.coyotemag.fr" },
  { id: "mangamag", name: "Manga Mag", url: "https://www.mangamag.fr/feed/", categories: ["manga"], group: "Manga Mag", language: "fr", site: "https://www.mangamag.fr" },
  { id: "crunchyroll-news", name: "Crunchyroll News", url: "https://feeds.feedburner.com/crunchyroll/rss/anime", categories: ["anime", "streaming"], group: "Crunchyroll", language: "en", site: "https://www.crunchyroll.com" },
  { id: "anime-uk-news", name: "Anime UK News", url: "https://animeuknews.net/feed/", categories: ["anime", "manga"], group: "Anime UK News", language: "en", site: "https://animeuknews.net" },
  { id: "comic-book-resources-anime", name: "CBR Anime", url: "https://www.cbr.com/feed/category/anime/", categories: ["anime", "manga"], group: "CBR", language: "en", site: "https://www.cbr.com" },
  { id: "otaquest", name: "OTAQUEST", url: "https://www.otaquest.com/feed/", categories: ["anime", "pop-culture"], group: "OTAQUEST", language: "en", site: "https://www.otaquest.com" },
  { id: "kotaku-anime", name: "Kotaku", url: "https://kotaku.com/rss", categories: ["gaming", "anime"], group: "Kotaku", language: "en", site: "https://kotaku.com" },
  { id: "kotaku-anime", name: "Kotaku", url: "https://kotaku.com/rss", categories: ["gaming", "anime"], group: "Kotaku", language: "en", site: "https://kotaku.com" },
  { id: "anime-hunch", name: "Anime Hunch", url: "https://animehunch.com/feed/", categories: ["anime"], group: "Anime Hunch", language: "en", site: "https://animehunch.com" },
  { id: "anime-corner", name: "Anime Corner", url: "https://animecorner.me/feed/", categories: ["anime"], group: "Anime Corner", language: "en", site: "https://animecorner.me" },
  { id: "anime-motivation", name: "Anime Motivation", url: "https://animemotivation.com/feed/", categories: ["anime", "pop-culture"], group: "Anime Motivation", language: "en", site: "https://animemotivation.com" },
  { id: "anime-trending", name: "Anime Trending", url: "https://www.animetrending.net/feed/", categories: ["anime"], group: "Anime Trending", language: "en", site: "https://www.animetrending.net" },
  { id: "netflix-tudum", name: "Netflix Tudum", url: "https://www.netflix.com/tudum/rss", categories: ["streaming", "anime"], group: "Netflix", language: "en", site: "https://www.netflix.com" },
  { id: "millenium-jv", name: "Millenium", url: "https://www.millenium.org/rss/news.xml", categories: ["gaming"], group: "Millenium", language: "fr", site: "https://www.millenium.org" },
  { id: "gameblog", name: "Gameblog", url: "https://www.gameblog.fr/rss/news.xml", categories: ["gaming"], group: "Gameblog", language: "fr", site: "https://www.gameblog.fr" },
  { id: "ign-fr", name: "IGN France", url: "https://fr.ign.com/feed.xml", categories: ["gaming", "streaming"], group: "IGN", language: "fr", site: "https://fr.ign.com" },
  { id: "ign-en", name: "IGN", url: "https://feeds.feedburner.com/ign/all", categories: ["gaming"], group: "IGN", language: "en", site: "https://www.ign.com" },
  { id: "gamespot", name: "GameSpot", url: "https://www.gamespot.com/feeds/mashup/", categories: ["gaming"], group: "GameSpot", language: "en", site: "https://www.gamespot.com" },
  { id: "polygon", name: "Polygon", url: "https://www.polygon.com/rss/index.xml", categories: ["gaming", "anime"], group: "Polygon", language: "en", site: "https://www.polygon.com" },
  { id: "eurogamer", name: "Eurogamer", url: "https://www.eurogamer.net/feed", categories: ["gaming"], group: "Eurogamer", language: "en", site: "https://www.eurogamer.net" },
  { id: "sora-news-24", name: "SoraNews24", url: "https://soranews24.com/feed/", categories: ["pop-culture", "anime"], group: "SoraNews24", language: "en", site: "https://soranews24.com" },
  { id: "japan-info", name: "Japan Info", url: "https://jpninfo.com/feed", categories: ["pop-culture"], group: "Japan Info", language: "en", site: "https://jpninfo.com" },
  { id: "japan-info", name: "Japan Info", url: "https://jpninfo.com/feed", categories: ["pop-culture"], group: "Japan Info", language: "en", site: "https://jpninfo.com" },
  { id: "livedoor-anime", name: "Livedoor Anime News", url: "https://news.livedoor.com/topics/rss/ent.xml", categories: ["anime", "pop-culture"], group: "Livedoor", language: "ja", site: "https://news.livedoor.com" },
];

type NewsItem = Record<string, any>;

function decodeEntities(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&hellip;/g, "…")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&amp;/g, "&");
}

function tag(block: string, name: string) {
  const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match ? decodeEntities(match[1]).trim() : "";
}

function stripHtml(value: string) {
  return decodeEntities(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 90);
}

// Feeds sometimes hand us a YouTube player or a WordPress emoji instead of a picture:
// turn players into their real thumbnail and drop emoji glyphs.
function normalizeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let parsed: URL;
  try { parsed = new URL(raw); } catch { return raw; }
  const host = parsed.hostname.toLowerCase();
  if (host === "s.w.org" && parsed.pathname.includes("/emoji/")) return null;
  if (/(^|\.)youtube(-nocookie)?\.com$/.test(host) || host === "youtu.be") {
    const id =
      parsed.pathname.match(/\/(?:embed|shorts|v)\/([\w-]{6,})/)?.[1] ||
      parsed.searchParams.get("v") ||
      (host === "youtu.be" ? parsed.pathname.slice(1) : "");
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
  }
  // Prime Video / Amazon originals can exceed the size limit: ask Amazon's CDN for a 1000 px copy.
  if (/(^|\.)(media-amazon|ssl-images-amazon)\.com$/.test(host) && /\._V1_\.(jpe?g|png|webp)$/i.test(parsed.pathname)) {
    parsed.pathname = parsed.pathname.replace(/\._V1_\.(jpe?g|png|webp)$/i, "._V1_SX1000_.$1");
    return parsed.toString();
  }
  return raw;
}

function extractImage(block: string) {
  const media =
    block.match(/<media:(?:content|thumbnail)[^>]*url="([^"]+)"/i) ||
    block.match(/<enclosure[^>]*url="([^"]+)"[^>]*type="image/i) ||
    block.match(/<img[^>]*src="([^"]+)"/i) ||
    block.match(/&lt;img[^&]*src=&quot;([^&]+)&quot;/i);
  if (media) return normalizeImageUrl(decodeEntities(media[1]));
  const loose = decodeEntities(block).match(/https?:\/\/[^\s"'<>]+\.(?:jpg|jpeg|png|webp|gif)(?:\?[^\s"'<>]*)?/i);
  return loose ? normalizeImageUrl(loose[0]) : null;
}

/* --------------------------- og:image enrichment -------------------------- */
const OG_TTL = 7 * 24 * 3600_000;

async function fetchOgImage(link: string): Promise<string | null> {
  if (!link) return null;
  const key = `og:${link}`;
  const cached = getCache<string | null>(key, OG_TTL);
  if (cached !== null && cached !== undefined) return cached;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(link, {
      signal: controller.signal,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LovanetBot/1.0)", "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8" },
    });
    clearTimeout(timer);
    if (!res.ok) { setCache(key, ""); return null; }
    const html = (await res.text()).slice(0, 260_000);
    const found =
      html.match(/<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1] ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i)?.[1] ||
      null;
    const abs = found
      ? (() => { try { return new URL(decodeEntities(found), link).toString(); } catch { return null; } })()
      : null;
    setCache(key, abs || "");
    return abs;
  } catch {
    setCache(key, "");
    return null;
  }
}

async function enrichImages(items: NewsItem[]) {
  const missing = items.filter((item) => !item.image && item.source_path).slice(0, 60);
  const CONCURRENCY = 12;
  for (let i = 0; i < missing.length; i += CONCURRENCY) {
    const slice = missing.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (item) => {
        const image = await fetchOgImage(String(item.source_path));
        if (image) item.image = image;
      }),
    );
  }
}

async function fetchFeed(source: (typeof NEWS_SOURCES)[number]): Promise<NewsItem[]> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; LovanetBot/1.0)", Accept: "application/rss+xml, application/xml, text/xml" },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const blocks = xml.match(/<(item|entry)[\s\S]*?<\/(item|entry)>/gi) || [];
    return blocks.slice(0, 20).map((block) => {
      const title = stripHtml(tag(block, "title"));
      const linkTag = tag(block, "link");
      const link = linkTag || (block.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? "");
      const description = stripHtml(tag(block, "description") || tag(block, "summary") || tag(block, "content:encoded"));
      const published = tag(block, "pubDate") || tag(block, "updated") || tag(block, "published");
      const publishedAt = published ? new Date(published) : new Date();
      return {
        id: `${source.id}-${slugify(title)}`,
        slug: `${source.id}-${slugify(title)}`,
        title,
        description: description.slice(0, 480),
        excerpt: description.slice(0, 220),
        content: description,
        image: extractImage(block),
        published_at: (isNaN(publishedAt.getTime()) ? new Date() : publishedAt).toISOString(),
        source_name: source.name,
        source_group: source.group,
        source_id: source.id,
        source_path: link,
        source_domain: (() => {
          try {
            return new URL(link).hostname;
          } catch {
            return "";
          }
        })(),
        categories: source.categories,
        categoryLabels: source.categories,
        verified: true,
        is_breaking: false,
        trending_score: 0,
      } as NewsItem;
    }).filter((item) => item.title);
  } catch {
    return [];
  }
}

/* --------------------------- persistent news cache ------------------------ */
const DB_URL = Deno.env.get("SUPABASE_URL");
const DB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const NEWS_TTL_MS = 12 * 60_000;

async function readDbNews(): Promise<{ items: NewsItem[]; updatedAt: number } | null> {
  if (!DB_URL || !DB_KEY) return null;
  try {
    const res = await fetch(`${DB_URL}/rest/v1/news_cache?key=eq.all&select=payload,updated_at`, {
      headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}` },
    });
    if (!res.ok) return null;
    const rows = await res.json();
    const row = rows?.[0];
    if (!row?.payload?.items) return null;
    return { items: row.payload.items as NewsItem[], updatedAt: new Date(row.updated_at).getTime() };
  } catch {
    return null;
  }
}

async function writeDbNews(items: NewsItem[]) {
  if (!DB_URL || !DB_KEY) return;
  try {
    await fetch(`${DB_URL}/rest/v1/news_cache?on_conflict=key`, {
      method: "POST",
      headers: {
        apikey: DB_KEY,
        Authorization: `Bearer ${DB_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify([{ key: "all", payload: { items }, updated_at: new Date().toISOString() }]),
    });
  } catch (error) {
    console.error("news cache write failed", error);
  }
}

/* ---------------------- banner media signed URLs ------------------------- */
// Files of the floating banner live in the private "banner-media" bucket.
// Visitors never read the bucket directly: this route hands out a short-lived
// link, and only for a file the administrator has actually published.
const BANNER_BUCKET = "banner-media";
const BANNER_ROW = "banner_media";
const BANNER_URL_TTL_S = 6 * 60 * 60;
const bannerUrlCache = new Map<string, { at: number; url: string }>();

async function publishedBannerPaths(): Promise<string[]> {
  if (!DB_URL || !DB_KEY) return [];
  try {
    const res = await fetch(`${DB_URL}/rest/v1/site_appearance?id=eq.${BANNER_ROW}&select=value`, {
      headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}` },
    });
    if (!res.ok) return [];
    const rows = await res.json();
    const items = rows?.[0]?.value?.items;
    if (!Array.isArray(items)) return [];
    return items.map((i: any) => String(i?.path ?? "")).filter(Boolean);
  } catch {
    return [];
  }
}

async function handleBannerMediaUrl(req: Request): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { path?: unknown } | null;
  const path = typeof body?.path === "string" ? body.path : "";
  if (!path || path.includes("..") || path.includes("/")) return json({ error: "invalid-path" }, 400);
  const published = await publishedBannerPaths();
  if (!published.includes(path)) return json({ error: "not-published" }, 404);
  const hit = bannerUrlCache.get(path);
  if (hit && Date.now() - hit.at < (BANNER_URL_TTL_S - 600) * 1000) return json({ url: hit.url });
  if (!DB_URL || !DB_KEY) return json({ error: "unavailable" }, 503);
  const res = await fetch(
    `${DB_URL}/storage/v1/object/sign/${BANNER_BUCKET}/${encodeURIComponent(path)}`,
    {
      method: "POST",
      headers: {
        apikey: DB_KEY,
        Authorization: `Bearer ${DB_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: BANNER_URL_TTL_S }),
    },
  );
  if (!res.ok) return json({ error: "signing-failed" }, 502);
  const data = await res.json();
  const signed = typeof data?.signedURL === "string" ? data.signedURL : "";
  if (!signed) return json({ error: "signing-failed" }, 502);
  // Le service de stockage renvoie un chemin relatif : on le rend complet.
  const absolute = signed.startsWith("http")
    ? signed
    : `${DB_URL}/storage/v1${signed.startsWith("/") ? "" : "/"}${signed}`;
  bannerUrlCache.set(path, { at: Date.now(), url: absolute });
  return json({ url: absolute });
}

/**
 * Retire du stockage les fichiers de la bannière qui ne sont plus publiés
 * (orphelins). Jamais de média publié n'est supprimé : la vidéo et les images
 * visibles par les visiteurs restent en place.
 */
async function handleBannerMediaCleanup(): Promise<Response> {
  if (!DB_URL || !DB_KEY) return json({ error: "unavailable" }, 503);
  const published = await publishedBannerPaths();
  const listRes = await fetch(`${DB_URL}/storage/v1/object/list/${BANNER_BUCKET}`, {
    method: "POST",
    headers: {
      apikey: DB_KEY,
      Authorization: `Bearer ${DB_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prefix: "", limit: 1000 }),
  });
  if (!listRes.ok) return json({ error: "list-failed" }, 502);
  const entries = (await listRes.json()) as Array<{ name?: string }>;
  const orphans = entries
    .map((e) => e.name)
    .filter((n): n is string => typeof n === "string" && !n.includes("/") && !published.includes(n));
  if (orphans.length) {
    await fetch(`${DB_URL}/storage/v1/object/${BANNER_BUCKET}`, {
      method: "DELETE",
      headers: {
        apikey: DB_KEY,
        Authorization: `Bearer ${DB_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: orphans }),
    });
  }
  return json({ ok: true, removed: orphans });
}

async function buildNews(): Promise<NewsItem[]> {
  const lists = await Promise.all(NEWS_SOURCES.map(fetchFeed));
  const items = lists.flat().sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
  await enrichImages(items);
  items.forEach((item, index) => {
    item.trending_score = Math.max(1, 100 - index);
    item.is_featured = index < 8;
    item.is_breaking = index < 3;
  });
  return items;
}

async function loadNews(force = false): Promise<NewsItem[]> {
  const cached = getCache<NewsItem[]>("news:all", force ? 0 : NEWS_TTL_MS);
  if (cached) return cached;

  if (!force) {
    const db = await readDbNews();
    if (db && Date.now() - db.updatedAt < NEWS_TTL_MS) {
      setCache("news:all", db.items);
      return db.items;
    }
    if (db?.items?.length) {
      // Serve slightly stale content immediately, refresh in the background.
      setCache("news:all", db.items);
      (async () => {
        const fresh = await buildNews();
        setCache("news:all", fresh);
        await writeDbNews(fresh);
      })().catch((error) => console.error("news background refresh failed", error));
      return db.items;
    }
  }

  const items = await buildNews();
  setCache("news:all", items);
  await writeDbNews(items);
  return items;
}

function sourcesPayload(items: NewsItem[]) {
  return NEWS_SOURCES.map((source) => {
    const count = items.filter((item) => item.source_id === source.id).length;
    return {
      id: source.id,
      name: source.name,
      source_group: source.group,
      categories: source.categories,
      priority: 1,
      status: count ? "ok" : "empty",
      last_success_at: new Date().toISOString(),
      last_count: count,
      last_error: count ? null : "no-items",
      site_url: source.site || source.url,
      language: source.language,
      region: source.language === "fr" ? "FR" : "INT",
    };
  });
}

async function handleNewsHome() {
  const items = await loadNews();
  const byCategory = (cat: string) => items.filter((item) => (item.categories || []).includes(cat)).slice(0, 14);
  return json({
    hero: items.slice(0, 5),
    featured: items.slice(0, 10),
    latest: items.slice(0, 24),
    rails: {
      anime: byCategory("anime"),
      manga: byCategory("manga"),
      gaming: byCategory("gaming"),
      "pop-culture": byCategory("pop-culture"),
    },
    trending: [...items].sort((a, b) => (b.trending_score || 0) - (a.trending_score || 0)).slice(0, 12),
    calendar: items.slice(0, 12),
    sources: sourcesPayload(items),
    updated_at: new Date().toISOString(),
  });
}

async function handleNewsList(url: URL) {
  const items = await loadNews();
  const limit = Math.min(60, Number(url.searchParams.get("limit") || 24));
  const offset = Number(url.searchParams.get("offset") || 0);
  const category = url.searchParams.get("category");
  const source = url.searchParams.get("source");
  const sort = url.searchParams.get("sort") || "recent";
  const q = (url.searchParams.get("q") || "").toLowerCase().trim();

  let filtered = items;
  if (category && category !== "all") filtered = filtered.filter((item) => (item.categories || []).includes(category));
  if (source && source !== "all") filtered = filtered.filter((item) => item.source_id === source);
  if (q) filtered = filtered.filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(q));
  if (sort === "trending") filtered = [...filtered].sort((a, b) => (b.trending_score || 0) - (a.trending_score || 0));

  return json({
    items: filtered.slice(offset, offset + limit),
    total: filtered.length,
    offset,
    limit,
    source: source || "all",
    categories: [
      { id: "anime", label: "Anime" },
      { id: "manga", label: "Manga" },
      { id: "gaming", label: "Gaming" },
      { id: "streaming", label: "Streaming" },
      { id: "pop-culture", label: "Culture pop japonaise" },
    ],
  });
}

async function handleNewsDetail(slug: string) {
  const items = await loadNews();
  const item = items.find((entry) => entry.slug === slug);
  if (!item) return json({ error: "not-found" }, 404);
  const related = items
    .filter((entry) => entry.slug !== slug && (entry.categories || []).some((cat: string) => (item.categories || []).includes(cat)))
    .slice(0, 8);
  return json({ item, related, source: item.source_id });
}

const MAX_IMAGE_BYTES = Number(Deno.env.get("MAX_IMAGE_BYTES") || 5 * 1024 * 1024);
const IMAGE_FETCH_TIMEOUT_MS = 8000;
const ARCHIVE_IMAGE_BATCH_LIMIT = 10;

async function validateProxyTarget(candidate: URL): Promise<string | null> {
  if (candidate.username || candidate.password) return "bad-url";
  if (!["http:", "https:"].includes(candidate.protocol)) return "unsupported-scheme";
  if (await isPrivateTarget(candidate.hostname)) return "blocked-host";
  return null;
}

// Only relay images from the news sources we publish (and their known image CDNs),
// so the relay cannot be used as an open fetcher for arbitrary websites.
const EXTRA_IMAGE_HOSTS = [
  "animenewsnetwork.cc", "kinja-img.com", "vox-cdn.com", "crunchyroll.com", "crunchyrollsvc.com",
  "nflxso.net", "feedburner.com", "googleusercontent.com", "wp.com", "livedoor.jp", "blogimg.jp",
  // Picture CDNs used by Eurogamer, IGN, Polygon, CBR and YouTube thumbnails.
  "gnwcdn.com", "ignimgs.com", "polygonimages.com", "cbrimages.com", "ytimg.com",
  // Streaming platforms and catalogue artwork: ADN, Prime Video / Amazon, Crunchyroll,
  // Netflix, Disney+, Apple TV+, Canal+, Max, Paramount+, TMDB, TVMaze, AniList, Metahub.
  "animationdigitalnetwork.com", "animationdigitalnetwork.fr", "media-amazon.com", "ssl-images-amazon.com",
  "primevideo.com", "aiv-cdn.net", "disney-plus.net", "bamgrid.com", "dssott.com", "mzstatic.com",
  "canal-plus.com", "canalplus.com", "hbomaxcdn.com", "max.com", "paramountplus.com", "cbsistatic.com",
  "tmdb.org", "tvmaze.com", "anilist.co", "metahub.space",
];
function baseDomain(host: string) {
  return host.toLowerCase().replace(/^www\./, "").split(".").slice(-2).join(".");
}
const ALLOWED_IMAGE_DOMAINS = new Set<string>([
  ...NEWS_SOURCES.flatMap((s) => [baseDomain(new URL(s.url).hostname), baseDomain(new URL(s.site).hostname)]),
  ...EXTRA_IMAGE_HOSTS,
]);
function isAllowedImageHost(host: string) {
  const h = host.toLowerCase();
  for (const d of ALLOWED_IMAGE_DOMAINS) if (h === d || h.endsWith(`.${d}`)) return true;
  return false;
}

async function fetchRemoteImage(parsed: URL): Promise<{ body: ArrayBuffer; contentType: string } | Response> {
  const initialError = await validateProxyTarget(parsed);
  if (initialError) return json({ error: initialError }, initialError === "blocked-host" ? 403 : 400);

  // Follow redirects ourselves so every hop is re-validated against the SSRF rules.
  let current = parsed;
  let res: Response | null = null;

  for (let hop = 0; hop < 3; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);
    try {
      res = await fetch(current.toString(), {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
          Referer: `${current.origin}/`,
        },
      });
    } catch {
      clearTimeout(timer);
      return json({ error: "fetch-failed" }, 502);
    }
    clearTimeout(timer);

    if (res.status >= 300 && res.status < 400 && res.headers.has("location")) {
      let next: URL;
      try {
        next = new URL(res.headers.get("location") || "", current);
      } catch {
        return json({ error: "bad-url" }, 400);
      }
      const hopError = await validateProxyTarget(next);
      if (hopError) return json({ error: hopError }, hopError === "blocked-host" ? 403 : 400);
      // A redirect must stay on an approved picture site, never jump elsewhere.
      if (!isAllowedImageHost(next.hostname)) return json({ error: "blocked-host" }, 403);
      await res.body?.cancel();
      current = next;
      res = null;
      continue;
    }
    break;
  }

  if (!res) return json({ error: "too-many-redirects" }, 502);
  if (!res.ok) {
    await res.body?.cancel();
    // Let the browser load approved originals when the proxy cannot serve them.
    return redirectToImage(current, corsHeaders);
  }

  const contentType = String(res.headers.get("content-type") || "").toLowerCase();
  if (!contentType.startsWith("image/")) {
    await res.body?.cancel();
    return json({ error: "not-an-image" }, 415);
  }

  const declaredLength = Number(res.headers.get("content-length") || 0);
  if (declaredLength && declaredLength > MAX_IMAGE_BYTES) {
    await res.body?.cancel();
    return redirectToImage(current, corsHeaders);
  }

  let body: ArrayBuffer | null;
  try {
    body = await readImageBodyLimited(res.body, MAX_IMAGE_BYTES);
  } catch {
    return json({ error: "fetch-failed" }, 502);
  }
  if (body === null) return redirectToImage(current, corsHeaders);
  return { body, contentType };
}

async function handleImageProxy(url: URL) {
  const target = url.searchParams.get("url");
  if (!target) return json({ error: "missing-url" }, 400);

  const normalized = normalizeImageUrl(target);
  if (!normalized) return json({ error: "not-an-image" }, 415);
  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return json({ error: "bad-url" }, 400);
  }
  if (!isAllowedImageHost(parsed.hostname)) return json({ error: "blocked-host" }, 403);

  const result = await fetchRemoteImage(parsed);
  if (result instanceof Response) return result;

  return new Response(result.body, {
    headers: {
      ...corsHeaders,
      "Content-Type": result.contentType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}

// Picture URLs that appear in the published news feed. The archive relay only
// copies these, so callers can never choose which website the server contacts.
function canonicalImageKey(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return null;
  }
}

async function publishedNewsImageUrls(): Promise<Set<string>> {
  const set = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return;
    const key = canonicalImageKey(value);
    if (key) set.add(key);
  };
  const items = await loadNews();
  for (const item of items) {
    add(item.image);
    add(item.thumbnail);
    add(item.cover);
    if (Array.isArray(item.images)) item.images.forEach(add);
    const html = [item.content, item.description, item.excerpt].filter((v) => typeof v === "string").join(" ");
    for (const match of html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) add(match[1]);
  }
  return set;
}

async function handleArchiveImages(req: Request) {
  if (!requirePublicClientKey(req) && !(await requireSyncSecret(req))) return json({ error: "unauthorized" }, 401);
  const publishedImages = await publishedNewsImageUrls();

  const body = await req.json().catch(() => null);
  const urls = Array.isArray(body?.urls)
    ? body.urls.filter((value: unknown): value is string => typeof value === "string" && value.length <= 2048)
    : [];

  if (!urls.length) return json({ images: [], failed: [] });
  if (urls.length > ARCHIVE_IMAGE_BATCH_LIMIT) return json({ error: "too-many-urls", limit: ARCHIVE_IMAGE_BATCH_LIMIT }, 400);

  const uniqueUrls = Array.from(new Set(urls));
  const images: Array<{ url: string; dataUrl: string; contentType: string; bytes: number }> = [];
  const failed: Array<{ url: string; error: string }> = [];

  for (const target of uniqueUrls) {
    let parsed: URL;
    try {
      parsed = new URL(target);
    } catch {
      failed.push({ url: target, error: "bad-url" });
      continue;
    }
    // Only pictures from articles we publish, on approved picture sites: never an open fetcher.
    const key = canonicalImageKey(target);
    if (!key || !publishedImages.has(key)) {
      failed.push({ url: target, error: "not-in-feed" });
      continue;
    }
    if (!isAllowedImageHost(parsed.hostname)) {
      failed.push({ url: target, error: "blocked-host" });
      continue;
    }

    const result = await fetchRemoteImage(parsed);
    if (result instanceof Response) {
      let error = "fetch-failed";
      try {
        const payload = await result.clone().json();
        if (typeof payload?.error === "string") error = payload.error;
      } catch {
        // keep generic error
      }
      failed.push({ url: target, error });
      continue;
    }

    images.push({
      url: target,
      dataUrl: `data:${result.contentType};base64,${arrayBufferToBase64(result.body)}`,
      contentType: result.contentType,
      bytes: result.body.byteLength,
    });
  }

  return json({ images, failed });
}

/* ---------------------------------- router -------------------------------- */
/* ------------------------------ prime catalog ----------------------------- */
const PRIME_PROVIDERS: Record<string, { name: string; logo: string; native?: boolean }> = {
  "amazon prime video": {
    name: "Amazon Prime Video",
    logo: "https://upload.wikimedia.org/wikipedia/commons/1/11/Amazon_Prime_Video_logo.svg",
    native: true,
  },
  "prime video": {
    name: "Amazon Prime Video",
    logo: "https://upload.wikimedia.org/wikipedia/commons/1/11/Amazon_Prime_Video_logo.svg",
    native: true,
  },
  amazon: {
    name: "Amazon Prime Video",
    logo: "https://upload.wikimedia.org/wikipedia/commons/1/11/Amazon_Prime_Video_logo.svg",
    native: true,
  },
  crunchyroll: { name: "Crunchyroll", logo: "https://static.crunchyroll.com/favicons/apple-touch-icon.png" },
  netflix: { name: "Netflix", logo: "https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg" },
  youtube: { name: "YouTube", logo: "https://www.youtube.com/s/desktop/favicon.ico" },
  bilibili: { name: "Bilibili", logo: "https://www.bilibili.com/favicon.ico" },
  "bilibili tv": { name: "Bilibili", logo: "https://www.bilibili.com/favicon.ico" },
  hulu: { name: "Hulu", logo: "https://www.hulu.com/favicon.ico" },
  hidive: { name: "HIDIVE", logo: "https://www.hidive.com/favicon.ico" },
  "hbo max": { name: "HBO Max", logo: "https://www.max.com/favicon.ico" },
  max: { name: "HBO Max", logo: "https://www.max.com/favicon.ico" },
  "disney plus": { name: "Disney+", logo: "https://www.disneyplus.com/favicon.ico" },
  "disney+": { name: "Disney+", logo: "https://www.disneyplus.com/favicon.ico" },
  iqiyi: { name: "iQIYI", logo: "https://www.iq.com/favicon.ico" },
  "iq.com": { name: "iQIYI", logo: "https://www.iq.com/favicon.ico" },
};

const ANILIST_QUERY = `
query ($page: Int, $sort: [MediaSort]) {
  Page(page: $page, perPage: 50) {
    media(type: ANIME, sort: $sort, isAdult: false) {
      id
      title { romaji english }
      coverImage { large color }
      bannerImage
      averageScore
      seasonYear
      format
      episodes
      genres
      description(asHtml: false)
      trailer { id site }
      externalLinks { site url type }
    }
  }
}`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function anilistPage(page: number, sort: string[] = ["POPULARITY_DESC"], attempt = 0): Promise<any[]> {
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: ANILIST_QUERY, variables: { page, sort } }),
    });
    if (res.status === 429 || res.status >= 500) {
      if (attempt >= 4) return [];
      const retryAfter = Number(res.headers.get("retry-after") || 0);
      await sleep(retryAfter > 0 ? retryAfter * 1000 : 1500 * (attempt + 1));
      return await anilistPage(page, sort, attempt + 1);
    }
    if (!res.ok) return [];
    const data = await res.json();
    return data?.data?.Page?.media || [];
  } catch {
    if (attempt >= 3) return [];
    await sleep(1000 * (attempt + 1));
    return await anilistPage(page, sort, attempt + 1);
  }
}

function mapPrimeMedia(media: any) {
  const links = Array.isArray(media?.externalLinks) ? media.externalLinks : [];
  const sources: any[] = [];
  const seen = new Set<string>();
  for (const link of links) {
    if (link?.type && link.type !== "STREAMING") continue;
    const provider = PRIME_PROVIDERS[String(link?.site || "").toLowerCase().trim()];
    if (!provider || !link?.url) continue;
    if (seen.has(provider.name)) continue;
    seen.add(provider.name);
    sources.push({
      provider: provider.name,
      url: link.url,
      isNative: Boolean(provider.native),
      isPrimeBundle: true,
      logo: provider.logo,
    });
  }
  if (!sources.length) return null;
  const nativeSource = sources.find((source) => source.isNative);
  // Native Amazon entry should always sort last, like the reference layout.
  sources.sort((a, b) => Number(a.isNative) - Number(b.isNative));
  return {
    id: media.id,
    title: media?.title?.english || media?.title?.romaji || "",
    cover: media?.coverImage?.large || "",
    banner: media?.bannerImage || "",
    color: media?.coverImage?.color || "#1f6feb",
    score: media?.averageScore ?? null,
    year: media?.seasonYear ?? null,
    format: media?.format || "TV",
    episodes: media?.episodes ?? null,
    genres: media?.genres || [],
    description: String(media?.description || "").replace(/<[^>]+>/g, "").trim(),
    primeUrl: nativeSource?.url || null,
    isOnPrime: Boolean(nativeSource),
    sources,
    trailerId: media?.trailer?.site === "youtube" ? media?.trailer?.id || null : null,
  };
}

const PRIME_CACHE_KEY = "prime_catalog";
const PRIME_TTL_MS = 12 * 60 * 60_000;

// Plusieurs axes de tri pour couvrir à la fois les nouveautés, les tendances,
// les classiques anciens et les titres populaires.
const PRIME_SORT_PLAN: { sort: string[]; pages: number }[] = [
  { sort: ["POPULARITY_DESC"], pages: 56 },
  { sort: ["START_DATE_DESC"], pages: 24 },
  { sort: ["TRENDING_DESC"], pages: 12 },
  { sort: ["SCORE_DESC"], pages: 20 },
];

async function buildPrimeCatalog() {
  const byId = new Map<number, any>();
  const chunkSize = 3;
  for (const plan of PRIME_SORT_PLAN) {
    const pages = Array.from({ length: plan.pages }, (_, index) => index + 1);
    for (let index = 0; index < pages.length; index += chunkSize) {
      const batch = await Promise.all(
        pages.slice(index, index + chunkSize).map((page) => anilistPage(page, plan.sort)),
      );
      for (const media of batch.flat()) {
        const mapped = mapPrimeMedia(media);
        if (mapped?.title && !byId.has(mapped.id)) byId.set(mapped.id, mapped);
      }
      await sleep(700);
    }
  }
  return Array.from(byId.values());
}

async function loadPrimeCatalog(force = false) {
  const memory = getCache<any[]>(PRIME_CACHE_KEY, force ? 0 : PRIME_TTL_MS);
  if (memory) return memory;
  if (!force) {
    const db = await readDbCache<any[]>(PRIME_CACHE_KEY);
    if (db?.value?.length) {
      setCache(PRIME_CACHE_KEY, db.value);
      if (Date.now() - db.updatedAt >= PRIME_TTL_MS) {
        buildPrimeCatalog()
          .then(async (fresh) => {
            if (fresh.length) {
              setCache(PRIME_CACHE_KEY, fresh);
              await writeDbCache(PRIME_CACHE_KEY, fresh);
            }
          })
          .catch((error) => console.error("prime refresh failed", error));
      }
      return db.value;
    }
  }
  const items = await buildPrimeCatalog();
  const existing = getCache<any[]>(PRIME_CACHE_KEY, Number.MAX_SAFE_INTEGER) || [];
  if (items.length && items.length >= existing.length * 0.8) {
    setCache(PRIME_CACHE_KEY, items);
    await writeDbCache(PRIME_CACHE_KEY, items);
    return items;
  }
  return existing.length ? existing : items;
}

async function handlePrimeCatalog(url: URL) {
  const force = url.searchParams.get("refresh") === "1";
  const limit = Math.min(Number(url.searchParams.get("limit") || 4000) || 4000, 4000);
  const items = await loadPrimeCatalog(force);
  const sliced = items.slice(0, limit);
  return json({ items: sliced, count: sliced.length });
}

/* --------------------------- films & séries (hors anime) ------------------ */
// Catalogue films / séries construit depuis la recherche publique iTunes
// (gratuite, sans clé). Les bandes-annonces multilingues sont ensuite
// résolues via YouTube (route prime/multilingual-trailers).
const MOVIE_CACHE_KEY = "movies_catalog";
const MOVIE_TTL_MS = 24 * 60 * 60_000;

const MOVIE_CURSOR_KEY = "movies_catalog_cursor";
const MOVIE_BUILD_BUDGET_MS = 45_000;

const MOVIE_TERMS = [
  "action", "aventure", "comédie", "drame", "thriller", "science fiction", "fantastique",
  "horreur", "policier", "guerre", "western", "romance", "famille", "animation",
  "documentaire", "biopic", "super héros", "espionnage", "braquage", "survie",
  "post apocalyptique", "comédie romantique", "mystère", "sport", "musical",
  "catastrophe", "arts martiaux", "gangster", "adolescent", "noël",
  "enquête", "prison", "vengeance", "road movie", "huis clos", "fantôme", "sorcière",
  "pirates", "dinosaures", "robot", "intelligence artificielle", "extraterrestre",
  "voyage dans le temps", "dystopie", "médiéval", "samouraï", "far west", "mafia",
  "série française", "série britannique", "série coréenne", "série espagnole",
  "téléfilm", "mini série", "saison 1", "thriller psychologique", "comédie française",
  "film culte", "classique", "nouveauté", "cinéma", "aventure familiale",
];

const MOVIE_TERMS_EN = [
  "blockbuster", "crime", "spy", "heist", "space", "zombie", "detective", "legal drama",
  "medical drama", "historical", "adventure", "supernatural", "teen", "comedy series",
  "sci fi series", "fantasy series", "true crime", "reality", "sitcom", "mockumentary",
  "superhero", "apocalypse", "survival", "spy thriller", "police procedural", "courtroom",
  "coming of age", "romantic drama", "dark comedy", "monster", "vampire", "werewolf",
  "kaiju", "martial arts", "war drama", "political drama", "spy comedy", "musical",
  "documentary series", "nature documentary", "biography", "sports drama", "heist series",
];

// Termes orientés distributeurs / plateformes : ils font remonter les titres
// originaux des grandes plateformes (Netflix, Prime Video, HBO, Disney+, etc.).
const MOVIE_TERMS_PLATFORM = [
  "netflix", "amazon original", "prime video", "hbo", "max original", "disney",
  "apple tv", "paramount", "peacock", "hulu", "canal", "arte", "bbc", "itv",
  "showtime", "starz", "amc", "fx", "nbc", "cbs", "abc", "sky", "crunchyroll",
  "warner", "universal", "sony pictures", "lionsgate", "a24", "marvel", "dc",
  "pixar", "dreamworks", "studiocanal", "gaumont", "pathé", "netflix série",
];

const MOVIE_COUNTRIES_FR = ["fr", "ca", "be", "ch"];
const MOVIE_COUNTRIES_EN = ["us", "gb", "au"];

// TVMaze : base libre et sans clé, riche en séries de toutes les plateformes
// (network + webChannel = Netflix, HBO, Prime Video, Disney+, Crunchyroll...).
const TVMAZE_PAGES = 40;

// Cinemeta (catalogues publics IMDb, sans clé) : films et séries de toutes les
// plateformes de distribution, par genre et par pages de 50.
const CINEMETA_GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Thriller", "Sci-Fi", "Fantasy",
  "Horror", "Crime", "Mystery", "Romance", "Family", "Documentary", "Biography",
  "History", "War", "Western", "Music", "Musical", "Sport",
];
const CINEMETA_PAGES = 12; // 12 × 50 = 600 titres par genre et par type



function isAnimeLike(genre: string, title: string, artist: string) {
  const blob = `${genre} ${title} ${artist}`.toLowerCase();
  return /anime|manga|japanese animation|animation japonaise|studio ghibli|shonen|toei/.test(blob);
}

function mapItunesItem(raw: any, kind: "movie" | "tv") {
  const title = String(raw?.trackName || raw?.collectionName || "").trim();
  if (!title) return null;
  const genre = String(raw?.primaryGenreName || "");
  const artist = String(raw?.artistName || "");
  if (isAnimeLike(genre, title, artist)) return null;
  const artwork = String(raw?.artworkUrl100 || raw?.artworkUrl60 || "");
  const cover = artwork ? artwork.replace(/\/\d+x\d+bb\.jpg$/, "/600x600bb.jpg") : "";
  const id = Number(raw?.trackId || raw?.collectionId || 0);
  if (!id) return null;
  const year = raw?.releaseDate ? Number(String(raw.releaseDate).slice(0, 4)) : null;
  return {
    id,
    title,
    cover,
    banner: "",
    color: "#1f6feb",
    score: null,
    year: Number.isFinite(year) ? year : null,
    format: kind === "movie" ? "Film" : "Série",
    kind,
    episodes: raw?.trackCount ?? null,
    genres: genre ? [genre] : [],
    studio: artist || "",
    platform: "",
    description: String(raw?.longDescription || raw?.shortDescription || raw?.description || "").trim(),
    externalUrl: raw?.trackViewUrl || raw?.collectionViewUrl || null,
    trailerId: null,
  };
}

async function itunesSearch(term: string, kind: "movie" | "tv", country: string) {
  const url = new URL("https://itunes.apple.com/search");
  url.searchParams.set("term", term);
  url.searchParams.set("country", country);
  url.searchParams.set("limit", "200");
  url.searchParams.set("media", kind === "movie" ? "movie" : "tvShow");
  url.searchParams.set("entity", kind === "movie" ? "movie" : "tvSeason");
  try {
    const res = await fetch(url.toString());
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

const TVMAZE_ID_OFFSET = 900_000_000;

function mapTvmazeShow(raw: any) {
  const title = String(raw?.name || "").trim();
  const id = Number(raw?.id || 0);
  if (!title || !id) return null;
  const genres: string[] = Array.isArray(raw?.genres) ? raw.genres.filter(Boolean) : [];
  const platform = String(raw?.webChannel?.name || raw?.network?.name || "").trim();
  if (isAnimeLike(genres.join(" "), title, platform)) return null;
  const year = raw?.premiered ? Number(String(raw.premiered).slice(0, 4)) : null;
  const cover = String(raw?.image?.original || raw?.image?.medium || "");
  return {
    id: TVMAZE_ID_OFFSET + id,
    title,
    cover,
    banner: "",
    color: "#1f6feb",
    score: raw?.rating?.average ?? null,
    year: Number.isFinite(year) ? year : null,
    format: "Série",
    kind: "tv" as const,
    episodes: null,
    genres,
    studio: platform,
    platform,
    description: String(raw?.summary || "").replace(/<[^>]+>/g, "").trim(),
    externalUrl: raw?.officialSite || raw?.url || null,
    trailerId: null,
  };
}

async function tvmazePage(page: number) {
  try {
    const res = await fetch(`https://api.tvmaze.com/shows?page=${page}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

const CINEMETA_ID_OFFSET = 100_000_000;

function mapCinemetaItem(raw: any, kind: "movie" | "tv") {
  const title = String(raw?.name || "").trim();
  const imdb = String(raw?.imdb_id || raw?.id || "");
  const numeric = Number(imdb.replace(/\D/g, ""));
  if (!title || !Number.isFinite(numeric) || !numeric) return null;
  const genres: string[] = Array.isArray(raw?.genre) ? raw.genre.filter(Boolean) : (Array.isArray(raw?.genres) ? raw.genres.filter(Boolean) : []);
  if (isAnimeLike(genres.join(" "), title, String(raw?.country || ""))) return null;
  const year = Number(String(raw?.year || raw?.releaseInfo || "").slice(0, 4));
  return {
    id: CINEMETA_ID_OFFSET + numeric,
    title,
    cover: String(raw?.poster || ""),
    banner: String(raw?.background || ""),
    color: "#1f6feb",
    score: raw?.imdbRating ? Number(raw.imdbRating) : null,
    year: Number.isFinite(year) ? year : null,
    format: kind === "movie" ? "Film" : "Série",
    kind,
    episodes: null,
    genres,
    studio: Array.isArray(raw?.director) ? String(raw.director[0] || "") : "",
    platform: "",
    description: String(raw?.description || "").trim(),
    externalUrl: imdb.startsWith("tt") ? `https://www.imdb.com/title/${imdb}/` : null,
    trailerId: cinemetaTrailerId(raw),
  };
}

// Trailer YouTube fourni gratuitement par Cinemeta (champ trailers / trailerStreams).
function cinemetaTrailerId(raw: any): string | null {
  const list = [
    ...(Array.isArray(raw?.trailers) ? raw.trailers.map((t: any) => t?.source) : []),
    ...(Array.isArray(raw?.trailerStreams) ? raw.trailerStreams.map((t: any) => t?.ytId) : []),
  ];
  const id = list.find((value) => typeof value === "string" && /^[\w-]{11}$/.test(value));
  return id || null;
}

// Années récentes explorées en priorité pour remonter les nouveaux trailers.
const CINEMETA_RECENT_YEARS = (() => {
  const now = new Date().getFullYear();
  return [now + 1, now, now - 1, now - 2].map(String);
})();

async function cinemetaCatalog(kind: "movie" | "tv", genre: string, skip: number, catalog = "top") {
  const type = kind === "movie" ? "movie" : "series";
  const suffix = skip > 0 ? `genre=${encodeURIComponent(genre)}&skip=${skip}` : `genre=${encodeURIComponent(genre)}`;
  try {
    const res = await fetch(`https://v3-cinemeta.strem.io/catalog/${type}/${catalog}/${suffix}.json`, {
      headers: { accept: "application/json" },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.metas) ? data.metas : [];
  } catch {
    return [];
  }
}

type MoviePlan =
  | ["itunes", string, "movie" | "tv", string]
  | ["tvmaze", string, "tv", string]
  | ["cinemeta", string, "movie" | "tv", string]
  | ["cinemeta-year", string, "movie" | "tv", string];

function buildMoviePlans(): MoviePlan[] {
  const plans: MoviePlan[] = [];
  // Nouveautés d'abord : sorties récentes et à venir (avec trailers).
  for (const year of CINEMETA_RECENT_YEARS) {
    for (let page = 0; page < 6; page += 1) {
      plans.push(["cinemeta-year", year, "movie", String(page * 50)]);
      plans.push(["cinemeta-year", year, "tv", String(page * 50)]);
    }
  }
  // Films & séries IMDb (Cinemeta) : la source principale pour les films.
  for (const genre of CINEMETA_GENRES) {
    for (let page = 0; page < CINEMETA_PAGES; page += 1) {
      plans.push(["cinemeta", genre, "movie", String(page * 50)]);
      plans.push(["cinemeta", genre, "tv", String(page * 50)]);
    }
  }
  // Séries TVMaze (plateformes de diffusion : Netflix, HBO, Prime Video...).
  for (let page = 0; page < TVMAZE_PAGES; page += 1) {
    plans.push(["tvmaze", String(page), "tv", ""]);
  }
  // Compléments iTunes (séries et titres localisés en français).
  for (const term of MOVIE_TERMS) {
    for (const country of MOVIE_COUNTRIES_FR) {
      plans.push(["itunes", term, "tv", country]);
    }
  }
  for (const term of MOVIE_TERMS_EN) {
    for (const country of MOVIE_COUNTRIES_EN) {
      plans.push(["itunes", term, "tv", country]);
    }
  }
  for (const term of MOVIE_TERMS_PLATFORM) {
    plans.push(["itunes", term, "tv", "fr"], ["itunes", term, "tv", "us"]);
  }
  return plans;
}

const titleKeyOf = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");

/**
 * Exploration progressive : chaque passage reprend là où le précédent s'est
 * arrêté (curseur en base) et fusionne ses résultats avec le catalogue déjà
 * constitué. Aucun appel IA, uniquement des sources publiques gratuites.
 */
async function buildMoviesCatalog(previous: any[] = []) {
  const byId = new Map<number, any>();
  const byTitle = new Set<string>();
  for (const item of previous) {
    const id = Number(item?.id || 0);
    if (!id) continue;
    byId.set(id, item);
    const key = titleKeyOf(String(item?.title || ""));
    if (key) byTitle.add(key);
  }

  // Titres déjà présents dans la section anime : on ne les reprend pas.
  try {
    const anime = getCache<any[]>(PRIME_CACHE_KEY, Number.MAX_SAFE_INTEGER) || (await readDbCache<any[]>(PRIME_CACHE_KEY))?.value || [];
    for (const item of anime) {
      const key = titleKeyOf(String(item?.title || ""));
      if (key) byTitle.add(key);
    }
  } catch { /* le dédoublonnage reste optionnel */ }

  const plans = buildMoviePlans();
  const cursorRow = await readDbCache<{ index: number }>(MOVIE_CURSOR_KEY).catch(() => null);
  let cursor = Number(cursorRow?.value?.index || 0);
  if (!Number.isFinite(cursor) || cursor < 0 || cursor >= plans.length) cursor = 0;

  const startedAt = Date.now();
  const chunk = 4;
  let index = cursor;
  let processed = 0;

  while (processed < plans.length && Date.now() - startedAt < MOVIE_BUILD_BUDGET_MS) {
    const slice: MoviePlan[] = [];
    for (let step = 0; step < chunk; step += 1) {
      slice.push(plans[(index + step) % plans.length]);
    }
    const batch = await Promise.all(
      slice.map((plan) => {
        if (plan[0] === "tvmaze") return tvmazePage(Number(plan[1]));
        if (plan[0] === "cinemeta") return cinemetaCatalog(plan[2], plan[1], Number(plan[3]));
        if (plan[0] === "cinemeta-year") return cinemetaCatalog(plan[2], plan[1], Number(plan[3]), "year");
        return itunesSearch(plan[1], plan[2], plan[3]);
      }),
    );
    for (let slot = 0; slot < batch.length; slot += 1) {
      const plan = slice[slot];
      for (const raw of batch[slot]) {
        const mapped = plan[0] === "tvmaze"
          ? mapTvmazeShow(raw)
          : plan[0] === "cinemeta" || plan[0] === "cinemeta-year"
            ? mapCinemetaItem(raw, plan[2])
            : mapItunesItem(raw, plan[2]);
        if (!mapped) continue;
        const key = titleKeyOf(mapped.title);
        if (!key) continue;
        if (byTitle.has(key)) {
          // Titre connu : on complète seulement son trailer s'il manquait.
          const existing = byId.get(mapped.id);
          if (existing && !existing.trailerId && mapped.trailerId) existing.trailerId = mapped.trailerId;
          continue;
        }
        byTitle.add(key);
        byId.set(mapped.id, mapped);
      }
    }
    index = (index + chunk) % plans.length;
    processed += chunk;
    await sleep(200);
  }

  await writeDbCache(MOVIE_CURSOR_KEY, { index }).catch(() => {});
  return Array.from(byId.values());
}

async function loadMoviesCatalog(force = false) {
  const memory = getCache<any[]>(MOVIE_CACHE_KEY, force ? 0 : MOVIE_TTL_MS);
  if (memory && !force) return memory;
  const db = await readDbCache<any[]>(MOVIE_CACHE_KEY).catch(() => null);
  const previous = Array.isArray(db?.value) ? db!.value : (memory ?? []);
  if (!force && previous.length) {
    setCache(MOVIE_CACHE_KEY, previous);
    if (!db || Date.now() - db.updatedAt >= MOVIE_TTL_MS) {
      buildMoviesCatalog(previous)
        .then(async (fresh) => {
          if (fresh.length) {
            setCache(MOVIE_CACHE_KEY, fresh);
            await writeDbCache(MOVIE_CACHE_KEY, fresh);
          }
        })
        .catch((error) => console.error("movies refresh failed", error));
    }
    return previous;
  }
  const items = await buildMoviesCatalog(previous);
  if (items.length) {
    setCache(MOVIE_CACHE_KEY, items);
    await writeDbCache(MOVIE_CACHE_KEY, items);
  }
  return items;
}

async function handleMoviesCatalog(url: URL) {
  const force = url.searchParams.get("refresh") === "1";
  const limit = Math.min(Number(url.searchParams.get("limit") || 8000) || 8000, 20000);
  const items = await loadMoviesCatalog(force);
  const sliced = items.slice(0, limit);
  return json({ items: sliced, count: sliced.length });
}

const PREWARM_TITLES = [
  "One Piece", "Jujutsu Kaisen", "Demon Slayer", "Chainsaw Man",
  "Solo Leveling", "Attack on Titan", "My Hero Academia", "Spy x Family",
];

async function handleRefresh(req: Request, url: URL) {
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const scope = String(body?.scope || url.searchParams.get("scope") || "all").toLowerCase();
  const report: Record<string, unknown> = { scope };

  if (scope === "all" || scope === "translations") {
    let cleared = 0;
    for (const key of [...cache.keys()]) if (key.startsWith("tr:")) { cache.delete(key); cleared += 1; }
    report.translations_cleared = cleared;
  }
  if (scope === "all" || scope === "trailers") {
    for (const key of [...cache.keys()]) if (key.startsWith("mt:")) cache.delete(key);
    const key = Deno.env.get("YOUTUBE_API_KEY") || Deno.env.get("GOOGLE_API_KEY") || undefined;
    const warmed = await Promise.all(
      PREWARM_TITLES.map(async (title) => {
        const target = new URL(url.toString());
        target.searchParams.set("q", title);
        try { await handleMultilingualTrailers(target); return title; } catch { return null; }
      }),
    );
    report.trailers_prewarmed = warmed.filter(Boolean).length;
    report.youtube_api = Boolean(key);
  }
  if (scope === "all" || scope === "news") {
    const items = await loadNews(true);
    report.news_items = items.length;
  }

  return json({ ok: true, ...report, updated_at: new Date().toISOString() });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/functions\/v1/, "").replace(/^\/api/, "").replace(/^\/?api/, "");
  const route = path.replace(/^\/?api\b/, "").replace(/^\//, "").replace(/^api\//, "");

  try {
    // Translation uses the free provider only. Accept the public app key while
    // keeping internal synchronization routes protected by SYNC_SECRET.
    if (route === "translate" && req.method === "POST") {
      if (!requirePublicClientKey(req)) return json({ error: "unauthorized" }, 401);
      return await handleTranslate(req);
    }
    if (route === "prime/multilingual-trailers") {
      // Lecture publique (même niveau que prime/catalog) : la clé publique suffit.
      if (!requirePublicClientKey(req) && !(await requireSyncSecret(req))) {
        return json({ error: "unauthorized" }, 401);
      }
      return await handleMultilingualTrailers(url);
    }
    if (route === "banner-media/url" && req.method === "POST") {
      // Lecture publique : la clé du site suffit, mais seuls les fichiers
      // publiés par un administrateur reçoivent un lien.
      if (!requirePublicClientKey(req)) return json({ error: "unauthorized" }, 401);
      return await handleBannerMediaUrl(req);
    }
    if (route.startsWith("banner-media/") && (req.method === "GET" || req.method === "HEAD")) {
      return await bannerMediaProxy(req);
    }
    if (route === "banner-media/cleanup" && req.method === "POST") {
      if (!(await requireSyncSecret(req))) return json({ error: "unauthorized" }, 401);
      return await handleBannerMediaCleanup();
    }
    if (route === "prime/catalog") return await handlePrimeCatalog(url);
    if (route === "movies/catalog") return await handleMoviesCatalog(url);
    if (route === "news/home") return await handleNewsHome();
    if (route === "news/archive-images" && req.method === "POST") return await handleArchiveImages(req);
    if (route === "news/image-proxy") return await handleImageProxy(url);
    if (route === "image-proxy") return await handleImageProxy(url);
    if (route === "sync/news" && req.method === "POST") {
      if (!(await requireSyncSecret(req))) return json({ error: "unauthorized" }, 401);
      const items = await loadNews(true);
      return json({ ok: true, count: items.length, updated_at: new Date().toISOString() });
    }
    if (route === "sync/refresh" || route === "refresh") {
      if (!(await requireSyncSecret(req))) return json({ error: "unauthorized" }, 401);
      EdgeRuntime.waitUntil(runChannelImport().then(report => console.info('channel import', JSON.stringify(report))).catch(error => console.error('channel import failed', String(error))));
      EdgeRuntime.waitUntil(runDailyCatalog().then(report => { console.info('daily catalogue', JSON.stringify(report)); }).catch(error => console.error('daily catalogue failed', String(error))));
      return await handleRefresh(req, url);
    }
    if (route === 'catalog/daily' && req.method === 'POST') {
      if (!(await isDailyCatalogAdmin(req))) return json({ error: 'unauthorized' }, 401);
      return json(await runDailyCatalog());
    }
    if (route === 'channels/import' && req.method === 'POST') {
      const syncAuthorized = await requireSyncSecret(req);
      const admin = await isDailyCatalogAdmin(req);
      if (!syncAuthorized && !admin) return json({ error: 'unauthorized' }, 401);
      return json(await runChannelImport({ force: admin }));
    }
    if (route === "news") return await handleNewsList(url);
    if (route.startsWith("news/")) return await handleNewsDetail(route.slice("news/".length));
    return json({ error: "not-found", route }, 404);
  } catch (error) {
    console.error("api error", route, error);
    return json({ error: String((error as Error)?.message || error) }, 500);
  }
});