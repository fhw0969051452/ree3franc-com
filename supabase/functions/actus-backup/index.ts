import { CHANNEL_BACKUP_LIMITS, refreshChannels, type ChannelsPayload } from "./channels.ts";
import { collectOfficialShorts, type OfficialShort } from "./officialShorts.ts";
import officialSources from "../api/dailyChannels.json" with { type: "json" };

type NewsSource = {
  id: string;
  name: string;
  url: string;
  categories: string[];
  group: string;
  language: string;
  site: string;
};

type NewsItem = Record<string, unknown> & {
  id: string;
  slug: string;
  title: string;
  categories: string[];
  published_at: string;
  source_id: string;
  source_name: string;
  source_path: string;
  trending_score: number;
};

const SOURCES: NewsSource[] = [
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
  { id: "livedoor-anime", name: "Livedoor Anime News", url: "https://news.livedoor.com/topics/rss/ent.xml", categories: ["anime", "pop-culture"], group: "Livedoor", language: "ja", site: "https://news.livedoor.com" },
];

const DB_URL = Deno.env.get("SUPABASE_URL");
const DB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const REFRESH_SECRET = Deno.env.get("ACTUS_BACKUP_REFRESH_SECRET");
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-actus-refresh-secret",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

function plain(value: string) {
  return decode(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function tag(block: string, name: string) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = block.match(new RegExp(`<${escaped}[^>]*>([\\s\\S]*?)</${escaped}>`, "i"));
  return match ? decode(match[1]).trim() : "";
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 90);
}

function extractImage(block: string) {
  const match = block.match(/<media:(?:content|thumbnail)[^>]*url=["']([^"']+)["']/i)
    || block.match(/<enclosure[^>]*url=["']([^"']+)["'][^>]*type=["']image/i)
    || block.match(/<img[^>]*src=["']([^"']+)["']/i);
  if (!match) return null;
  try {
    const url = new URL(decode(match[1]));
    return ["http:", "https:"].includes(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function parseFeed(xml: string, source: NewsSource): NewsItem[] {
  const blocks = xml.match(/<(item|entry)[\s\S]*?<\/(item|entry)>/gi) || [];
  return blocks.slice(0, 20).flatMap((block) => {
    const title = plain(tag(block, "title"));
    if (!title) return [];
    const link = (tag(block, "link") || block.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1] || "").trim();
    if (!/^https?:\/\//i.test(link)) return [];
    const slug = `${source.id}-${slugify(title)}`;
    const description = plain(tag(block, "description") || tag(block, "summary") || tag(block, "content:encoded"));
    const published = tag(block, "pubDate") || tag(block, "updated") || tag(block, "published");
    const timestamp = Date.parse(published);
    const publishedAt = Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : new Date().toISOString();
    let domain = "";
    try { domain = new URL(link).hostname; } catch { /* link already validated */ }
    return [{
      id: slug,
      slug,
      title,
      description: description.slice(0, 480),
      excerpt: description.slice(0, 220),
      content: description,
      image: extractImage(block),
      published_at: publishedAt,
      source_name: source.name,
      source_group: source.group,
      source_id: source.id,
      source_path: link,
      source_domain: domain,
      categories: source.categories,
      categoryLabels: source.categories,
      verified: true,
      is_breaking: false,
      trending_score: 0,
    }];
  });
}

async function fetchFeed(source: NewsSource): Promise<NewsItem[]> {
  try {
    const response = await fetch(source.url, {
      signal: AbortSignal.timeout(8000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LovanetBot/1.0)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
    });
    return response.ok ? parseFeed(await response.text(), source) : [];
  } catch {
    return [];
  }
}

async function readNews(): Promise<{ items: NewsItem[]; updatedAt: string } | null> {
  if (!DB_URL || !DB_KEY) return null;
  const response = await fetch(
    `${DB_URL}/rest/v1/news_cache?key=eq.all&select=payload,updated_at`,
    { headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}` } },
  );
  if (!response.ok) throw new Error(`backup-cache-read-${response.status}`);
  const [row] = await response.json();
  return Array.isArray(row?.payload?.items)
    ? { items: row.payload.items as NewsItem[], updatedAt: row.updated_at }
    : null;
}

async function refreshNews() {
  if (!DB_URL || !DB_KEY) throw new Error("backup-database-not-configured");
  const feeds = await Promise.all(SOURCES.map(fetchFeed));
  const items = feeds.flat().sort((a, b) => b.published_at.localeCompare(a.published_at));
  if (!items.length) throw new Error("no-rss-items-received; existing cache retained");
  items.forEach((item, index) => {
    item.trending_score = Math.max(1, 100 - index);
    item.is_featured = index < 8;
    item.is_breaking = index < 3;
  });
  const response = await fetch(`${DB_URL}/rest/v1/news_cache?on_conflict=key`, {
    method: "POST",
    headers: {
      apikey: DB_KEY,
      Authorization: `Bearer ${DB_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates",
    },
    body: JSON.stringify([{
      key: "all",
      payload: { items },
      updated_at: new Date().toISOString(),
    }]),
  });
  if (!response.ok) throw new Error(`backup-cache-write-${response.status}: ${await response.text()}`);
  return items.length;
}

async function readChannels(): Promise<{ payload: ChannelsPayload; updatedAt: string } | null> {
  if (!DB_URL || !DB_KEY) return null;
  const response = await fetch(
    `${DB_URL}/rest/v1/news_cache?key=eq.channels&select=payload,updated_at`,
    { headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}` } },
  );
  if (!response.ok) throw new Error(`backup-cache-read-${response.status}`);
  const [row] = await response.json();
  return Array.isArray(row?.payload?.channels) && typeof row.updated_at === "string"
    ? { payload: row.payload as ChannelsPayload, updatedAt: row.updated_at }
    : null;
}

/** Channels refresh at most every few hours, however often the news refresh is called. */
async function refreshChannelsCache(force: boolean) {
  if (!DB_URL || !DB_KEY) throw new Error("backup-database-not-configured");
  const previous = await readChannels();
  const age = previous ? Date.now() - Date.parse(previous.payload.refreshed_at) : Infinity;
  if (!force && age < CHANNEL_BACKUP_LIMITS.refreshHours * 3600_000) return { skipped: "fresh" };
  const { payload, warnings } = await refreshChannels(previous?.payload ?? null);
  if (!payload.channels.length) return { skipped: "no-channels-known-yet", warnings };
  const response = await fetch(`${DB_URL}/rest/v1/rpc/backup_save_channels_refresh`, {
    method: "POST",
    headers: {
      apikey: DB_KEY,
      Authorization: `Bearer ${DB_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ expected_updated_at: previous?.updatedAt, next_payload: payload }),
  });
  if (!response.ok) throw new Error(`backup-cache-write-${response.status}: ${await response.text()}`);
  if (!await response.json()) return { skipped: "concurrent-admin-change", warnings };
  return { channels: payload.channels.length, items: payload.items.length, warnings };
}

async function readOfficialShorts(): Promise<{ items: OfficialShort[]; updatedAt: string } | null> {
  if (!DB_URL || !DB_KEY) return null;
  const response = await fetch(`${DB_URL}/rest/v1/news_cache?key=eq.official-shorts&select=payload,updated_at`, {
    headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}` },
  });
  if (!response.ok) throw new Error(`official-shorts-read-${response.status}`);
  const [row] = await response.json();
  return Array.isArray(row?.payload?.items) ? { items: row.payload.items, updatedAt: row.updated_at } : null;
}

async function refreshOfficialShorts(force: boolean) {
  if (!DB_URL || !DB_KEY) throw new Error("backup-database-not-configured");
  const previous = await readOfficialShorts();
  if (!force && previous && Date.now() - Date.parse(previous.updatedAt) < CHANNEL_BACKUP_LIMITS.refreshHours * 3600_000) return { skipped: "fresh" };
  const result = await collectOfficialShorts(officialSources, previous?.items ?? []);
  if (!result.items.length) return { skipped: "no-shorts", warnings: result.warnings };
  const response = await fetch(`${DB_URL}/rest/v1/news_cache?on_conflict=key`, {
    method: "POST",
    headers: { apikey: DB_KEY, Authorization: `Bearer ${DB_KEY}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([{ key: "official-shorts", payload: { items: result.items }, updated_at: new Date().toISOString() }]),
  });
  if (!response.ok) throw new Error(`official-shorts-write-${response.status}`);
  return { count: result.items.length, warnings: result.warnings };
}

function sourcesPayload(items: NewsItem[], updatedAt: string) {
  return SOURCES.map((source) => {
    const count = items.filter((item) => item.source_id === source.id).length;
    return {
      id: source.id,
      name: source.name,
      source_group: source.group,
      categories: source.categories,
      priority: 1,
      status: count ? "ok" : "empty",
      last_success_at: updatedAt,
      last_count: count,
      last_error: count ? null : "no-items",
      site_url: source.site || source.url,
      language: source.language,
      region: source.language === "fr" ? "FR" : "INT",
    };
  });
}

function homePayload(items: NewsItem[], updatedAt: string) {
  const byCategory = (category: string) =>
    items.filter((item) => item.categories.includes(category)).slice(0, 14);
  return {
    hero: items.slice(0, 5),
    featured: items.slice(0, 10),
    latest: items.slice(0, 24),
    rails: {
      anime: byCategory("anime"),
      manga: byCategory("manga"),
      gaming: byCategory("gaming"),
      "pop-culture": byCategory("pop-culture"),
    },
    trending: [...items].sort((a, b) => b.trending_score - a.trending_score).slice(0, 12),
    calendar: items.slice(0, 12),
    sources: sourcesPayload(items, updatedAt),
    updated_at: updatedAt,
  };
}

async function handleNews(route: string, url: URL) {
  const cached = await readNews();
  if (!cached) return json({ error: "backup-cache-empty" }, 503);
  if (route === "news/home") return json(homePayload(cached.items, cached.updatedAt));
  if (route === "news") {
    const limit = Math.max(1, Math.min(60, Number(url.searchParams.get("limit")) || 24));
    const offset = Math.max(0, Number(url.searchParams.get("offset")) || 0);
    const category = url.searchParams.get("category");
    const source = url.searchParams.get("source");
    const query = (url.searchParams.get("q") || "").toLowerCase().trim();
    let filtered = cached.items;
    if (category && category !== "all") filtered = filtered.filter((item) => item.categories.includes(category));
    if (source && source !== "all") filtered = filtered.filter((item) => item.source_id === source);
    if (query) filtered = filtered.filter((item) =>
      `${item.title} ${String(item.description || "")}`.toLowerCase().includes(query));
    if (url.searchParams.get("sort") === "trending") {
      filtered = [...filtered].sort((a, b) => b.trending_score - a.trending_score);
    }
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
  if (route.startsWith("news/")) {
    const slug = decodeURIComponent(route.slice("news/".length));
    const item = cached.items.find((entry) => entry.slug === slug);
    if (!item) return json({ error: "not-found" }, 404);
    const related = cached.items.filter((entry) =>
      entry.slug !== slug && entry.categories.some((category) => item.categories.includes(category)))
      .slice(0, 8);
    return json({ item, related, source: item.source_id });
  }
  return json({ error: "not-found" }, 404);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = new URL(request.url);
  const route = url.pathname.replace(/^.*\/actus-backup\/?/, "");
  try {
    if (route === "refresh" && request.method === "POST") {
      if (!REFRESH_SECRET || request.headers.get("x-actus-refresh-secret") !== REFRESH_SECRET) {
        return json({ error: "unauthorized" }, 401);
      }
      // Each part keeps its own result: a failed news refresh must not block the channels.
      const [news, channels, shorts] = await Promise.allSettled([
        refreshNews(),
        refreshChannelsCache(url.searchParams.get("channels") === "force"),
        refreshOfficialShorts(url.searchParams.get("channels") === "force"),
      ]);
      if (channels.status === "rejected") console.error("Channels backup refresh failed", channels.reason);
      if (shorts.status === "rejected") console.error("Official Shorts refresh failed", shorts.reason);
      if (news.status === "rejected") throw news.reason;
      return json({
        ok: true,
        count: news.value,
        channels: channels.status === "fulfilled" ? channels.value : { error: String(channels.reason) },
        shorts: shorts.status === "fulfilled" ? shorts.value : { error: String(shorts.reason) },
      });
    }
    if (request.method !== "GET") return json({ error: "method-not-allowed" }, 405);
    if (route === "channels") {
      const cached = await readChannels();
      return cached ? json(cached.payload) : json({ error: "backup-cache-empty" }, 503);
    }
    if (route === "official-shorts") {
      const cached = await readOfficialShorts();
      return cached ? json(cached) : json({ error: "backup-cache-empty" }, 503);
    }
    return await handleNews(route, url);
  } catch (error) {
    console.error("Actus backup request failed", error);
    return json({ error: "backup-unavailable" }, 503);
  }
});
