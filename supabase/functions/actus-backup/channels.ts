// Backup copy of "Nos chaînes": clips/Shorts come from YouTube's public feeds.
// No API key, no AI: only public RSS and public channel pages are read.

export type BackupChannel = Record<string, unknown> & {
  id: string;
  name: string;
  platform: string;
  url: string;
  content_kind?: string;
  import_enabled?: boolean;
  youtube_id?: string | null;
};

export type BackupItem = Record<string, unknown> & {
  id: string;
  channel_id: string | null;
  kind: string;
  title: string;
  description: string | null;
  poster_url: string | null;
  media_url: string;
  published_at: string;
  duration_sec: number | null;
  source_video_id: string | null;
  short?: boolean;
};

export type ChannelsPayload = {
  channels: BackupChannel[];
  items: BackupItem[];
  refreshed_at: string;
  primary_synced_at: string | null;
  excluded_items?: string[];
};

export const CHANNEL_BACKUP_LIMITS = { channels: 20, perChannel: 80, refreshHours: 3 } as const;

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
const YT_HOSTS = ["youtube.com", "www.youtube.com", "music.youtube.com"];

function decode(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");
}

function tag(block: string, name: string) {
  const match = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match ? decode(match[1]).trim() : "";
}

/** Only official YouTube channel links are followed; never an arbitrary URL. */
export function youtubeChannelPage(value: string): { id?: string; page?: string } | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !YT_HOSTS.includes(url.hostname)) return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "channel" && /^UC[\w-]{22}$/.test(parts[1] ?? "")) return { id: parts[1] };
    if (parts[0]?.startsWith("@") || parts[0]?.startsWith("%40") || parts[0] === "user" || parts[0] === "c") {
      const path = parts[0] === "user" || parts[0] === "c" ? `${parts[0]}/${parts[1] ?? ""}` : parts[0];
      return { page: `https://www.youtube.com/${path}` };
    }
    return null;
  } catch {
    return null;
  }
}

export function parseChannelId(html: string): string | null {
  const match = /rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/.exec(html)
    ?? /"externalId":"(UC[\w-]{22})"/.exec(html)
    ?? /"browseId":"(UC[\w-]{22})"/.exec(html);
  return match ? match[1] : null;
}

/** UULF lists a channel's long videos and UUSH its Shorts, both as public feeds. */
export function channelFeedUrls(channelId: string) {
  const tail = channelId.slice(2);
  return {
    videos: `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${tail}`,
    shorts: `https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH${tail}`,
  };
}

export function parseVideoFeed(xml: string, channel: BackupChannel, short: boolean): BackupItem[] {
  const blocks = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
  return blocks.flatMap((block) => {
    const videoId = tag(block, "yt:videoId");
    const title = tag(block, "title");
    if (!/^[\w-]{11}$/.test(videoId) || !title) return [];
    const stamp = Date.parse(tag(block, "published"));
    if (!Number.isFinite(stamp)) return [];
    const description = tag(block, "media:description");
    return [{
      id: `yt-${videoId}`,
      channel_id: channel.id,
      kind: channel.content_kind || "video",
      title,
      description: description ? description.slice(0, 2000) : null,
      poster_url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      media_url: `https://www.youtube.com/watch?v=${videoId}`,
      published_at: new Date(stamp).toISOString(),
      duration_sec: null,
      source_video_id: videoId,
      short,
    }];
  });
}

const itemKey = (item: BackupItem) => `${item.channel_id}:${item.source_video_id ?? item.id}`;

/** Adds new publications to what is already kept; a failed feed never empties a channel. */
export function mergeChannelItems(previous: BackupItem[], incoming: BackupItem[], perChannel = CHANNEL_BACKUP_LIMITS.perChannel): BackupItem[] {
  const merged = new Map<string, BackupItem>();
  for (const item of previous) merged.set(itemKey(item), item);
  for (const item of incoming) {
    const kept = merged.get(itemKey(item));
    merged.set(itemKey(item), kept
      ? { ...kept, ...item, id: kept.id, kind: kept.kind, duration_sec: item.duration_sec ?? kept.duration_sec, short: Boolean(item.short || kept.short) }
      : item);
  }
  const counts = new Map<string, number>();
  return [...merged.values()]
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
    .filter((item) => {
      const seen = counts.get(String(item.channel_id)) ?? 0;
      counts.set(String(item.channel_id), seen + 1);
      return seen < perChannel;
    });
}

type Fetcher = typeof fetch;

async function text(fetcher: Fetcher, url: string, headers: Record<string, string> = {}) {
  const response = await fetcher(url, { headers: { "User-Agent": UA, ...headers }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.text();
}

type PageVideo = { id: string; title: string };
const youtubeHeaders = { Cookie: "CONSENT=YES+1; SOCS=CAI", "Accept-Language": "en-US,en;q=0.9" };
const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;

export function parseChannelPage(html: string, short: boolean): PageVideo[] {
  const match = /var ytInitialData = (\{.*?\});<\/script>/s.exec(html)
    ?? /window\["ytInitialData"\] = (\{.*?\});/s.exec(html);
  if (!match) throw new Error("YouTube channel data missing");
  const data = record(JSON.parse(match[1]));
  if (!data?.contents) throw new Error("YouTube channel contents missing");
  const found: PageVideo[] = [];
  const seen = new Set<string>();
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object" || found.length >= 15) return;
    if (Array.isArray(value)) { value.forEach(walk); return; }
    const node = record(value);
    if (!node) return;
    const model = record(node[short ? "shortsLockupViewModel" : "lockupViewModel"]);
    if (model) {
      const onTap = record(model.onTap);
      const command = record(onTap?.innertubeCommand);
      const endpoint = record(command?.reelWatchEndpoint);
      const metadata = record(record(model.metadata)?.lockupMetadataViewModel);
      const titleNode = short ? record(record(model.overlayMetadata)?.primaryText) : record(metadata?.title);
      const id = short ? endpoint?.videoId : model.contentId;
      const title = titleNode?.content;
      if ((!short && model.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO") || typeof id !== "string"
        || !/^[\w-]{11}$/.test(id) || typeof title !== "string" || !title.trim() || seen.has(id)) return;
      seen.add(id);
      found.push({ id, title });
      return;
    }
    Object.values(node).forEach(walk);
  };
  walk(data.contents);
  return found;
}

async function readChannelPage(
  fetcher: Fetcher, channel: BackupChannel, short: boolean, previous: BackupItem[], warnings: string[],
): Promise<BackupItem[]> {
  try {
    const tab = short ? "shorts" : "videos";
    const html = await text(fetcher, `https://www.youtube.com/channel/${channel.youtube_id}/${tab}?hl=en`, youtubeHeaders);
    const videos = parseChannelPage(html, short);
    const results: BackupItem[] = [];
    for (let offset = 0; offset < videos.length; offset += 4) {
      const batch = await Promise.all(videos.slice(offset, offset + 4).map(async (video): Promise<BackupItem | null> => {
        const existing = previous.find((item) => item.channel_id === channel.id && item.source_video_id === video.id);
        let published = existing?.published_at;
        if (!published) {
          try {
            const watch = await text(fetcher, `https://www.youtube.com/watch?v=${video.id}&hl=en`, youtubeHeaders);
            const stamp = /"publishDate":"([^"]+)"/.exec(watch)?.[1];
            if (!stamp || !Number.isFinite(Date.parse(stamp))) throw new Error("publication date missing");
            published = new Date(stamp).toISOString();
          } catch (error) {
            warnings.push(`${channel.name} (${video.id}): ${String(error)}`);
            return null;
          }
        }
        return {
          id: `yt-${video.id}`, channel_id: channel.id, kind: channel.content_kind || "video",
          title: video.title, description: existing?.description ?? null,
          poster_url: `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
          media_url: `https://www.youtube.com/watch?v=${video.id}`, published_at: published,
          duration_sec: existing?.duration_sec ?? null, source_video_id: video.id, short,
        };
      }));
      results.push(...batch.filter((item): item is BackupItem => item !== null));
    }
    return results;
  } catch (error) {
    warnings.push(`${channel.name} (${short ? "Shorts" : "vidéos"} page): ${String(error)}`);
    return [];
  }
}

export async function refreshChannels(
  previous: ChannelsPayload | null,
  options: { fetcher?: Fetcher; now?: Date } = {},
): Promise<{ payload: ChannelsPayload; warnings: string[] }> {
  const fetcher = options.fetcher ?? fetch;
  const now = (options.now ?? new Date()).toISOString();
  const warnings: string[] = [];
  const channels = previous?.channels ?? [];
  const items = previous?.items ?? [];

  const fresh: BackupItem[] = [];
  const youtube = channels.filter((channel) => channel.platform === "youtube" && channel.import_enabled !== false)
    .slice(0, CHANNEL_BACKUP_LIMITS.channels);
  for (const channel of youtube) {
    try {
      if (!channel.youtube_id) {
        const lookup = youtubeChannelPage(channel.url);
        if (!lookup) throw new Error("lien non reconnu");
        channel.youtube_id = lookup.id
          ?? parseChannelId(await text(fetcher, lookup.page as string, { Cookie: "CONSENT=YES+1; SOCS=CAI", "Accept-Language": "fr-FR,fr;q=0.9" }));
        if (!channel.youtube_id) throw new Error("chaîne introuvable");
      }
      const feeds = channelFeedUrls(channel.youtube_id);
      // A channel without long videos or without Shorts answers 404 for that feed.
      const readFeed = async (url: string, label: string, short: boolean) => {
        try { return await text(fetcher, url); }
        catch (error) {
          warnings.push(`${channel.name} (${label}): ${String(error)}`);
          return readChannelPage(fetcher, channel, short, items, warnings);
        }
      };
      const [videos, shorts] = await Promise.all([
        readFeed(feeds.videos, "vidéos", false),
        readFeed(feeds.shorts, "Shorts", true),
      ]);
      fresh.push(...(typeof videos === "string" ? parseVideoFeed(videos, channel, false) : videos));
      fresh.push(...(typeof shorts === "string" ? parseVideoFeed(shorts, channel, true) : shorts));
    } catch (error) {
      warnings.push(`${channel.name}: ${String(error)}`);
    }
  }

  const excluded = new Set(previous?.excluded_items ?? []);
  return {
    payload: {
      channels,
      items: mergeChannelItems(items, fresh).filter((item) => !excluded.has(itemKey(item))),
      refreshed_at: now,
      primary_synced_at: previous?.primary_synced_at ?? null,
      excluded_items: [...excluded],
    },
    warnings,
  };
}
