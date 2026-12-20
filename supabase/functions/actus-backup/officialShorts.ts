import { channelFeedUrls, parseVideoFeed, type BackupChannel } from "./channels.ts";

type Source = { id: string; platform: string; handle: string };
export type OfficialShort = { id: string; title: string; thumbnail: string; published: string; platform: string; workTitle: string; orientation: "vertical" };

export async function collectOfficialShorts(sources: Source[], previous: OfficialShort[], fetcher: typeof fetch = fetch) {
  const found: OfficialShort[] = [];
  const warnings: string[] = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(4, sources.length) }, async () => {
    while (cursor < sources.length) {
      const source = sources[cursor++];
      if (!/^UC[\w-]{22}$/.test(source.id)) {
        warnings.push(`${source.handle}: invalid channel ID`);
        continue;
      }
      try {
        const response = await fetcher(channelFeedUrls(source.id).shorts, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const channel: BackupChannel = { id: source.id, name: source.platform, platform: "youtube", url: `https://www.youtube.com/channel/${source.id}` };
        for (const item of parseVideoFeed(await response.text(), channel, true)) {
          if (!item.source_video_id || !item.poster_url) continue;
          found.push({ id: item.source_video_id, title: item.title, thumbnail: item.poster_url, published: item.published_at, platform: source.platform, workTitle: item.title, orientation: "vertical" });
        }
      } catch (error) {
        warnings.push(`${source.handle}: ${String(error)}`);
      }
    }
  }));
  const videos = new Map([...previous, ...found].map(video => [video.id, video]));
  return { items: [...videos.values()].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 1000), warnings };
}
