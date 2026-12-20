import { describe, expect, it, vi } from "vitest";
import { channelFeedUrls, parseVideoFeed, refreshChannels, type BackupChannel, type ChannelsPayload } from "../../supabase/functions/actus-backup/channels";
import { collectOfficialShorts } from "../../supabase/functions/actus-backup/officialShorts";

const channel: BackupChannel = {
  id: "channel-1", name: "Example", platform: "youtube", url: "https://www.youtube.com/channel/UC1234567890123456789012",
  youtube_id: "UC1234567890123456789012", content_kind: "video",
};
const xml = `<feed><entry><yt:videoId>abcdefghijk</yt:videoId><title>Clip &amp; short</title><published>2026-01-01T00:00:00Z</published></entry></feed>`;

describe("channel backup", () => {
  it("imports identified Shorts with their original YouTube link", () => {
    const [item] = parseVideoFeed(xml, channel, true);
    expect(item).toMatchObject({ title: "Clip & short", source_video_id: "abcdefghijk", short: true, media_url: "https://www.youtube.com/watch?v=abcdefghijk" });
    expect(channelFeedUrls(channel.youtube_id!).shorts).toContain("playlist_id=UUSH");
  });

  it("preserves cached publications when YouTube feeds fail", async () => {
    const previous: ChannelsPayload = { channels: [channel], items: parseVideoFeed(xml, channel, true), refreshed_at: "2026-01-01T00:00:00Z", primary_synced_at: null };
    const fetcher = vi.fn().mockRejectedValue(new Error("offline"));
    const { payload, warnings } = await refreshChannels(previous, {
      fetcher, now: new Date("2026-02-01"),
    });
    expect(payload.items).toEqual(previous.items);
    expect(payload.channels).toEqual(previous.channels);
    expect(warnings.length).toBeGreaterThan(0);
  });

  it("does not restore an administratively removed video on refresh", async () => {
    const previous: ChannelsPayload = {
      channels: [channel], items: [], refreshed_at: "2026-01-01T00:00:00Z",
      primary_synced_at: null, excluded_items: ["channel-1:abcdefghijk"],
    };
    const { payload } = await refreshChannels(previous, {
      fetcher: vi.fn().mockResolvedValue(new Response(xml)),
    });
    expect(payload.items).toEqual([]);
    expect(payload.excluded_items).toEqual(previous.excluded_items);
  });

  it("uses channel pages and real watch dates when RSS fails", async () => {
    const initialData = { contents: [
      { lockupViewModel: { contentId: "abcdefghijk", contentType: "LOCKUP_CONTENT_TYPE_VIDEO", metadata: { lockupMetadataViewModel: { title: { content: "Clip" } } } } },
      { shortsLockupViewModel: { onTap: { innertubeCommand: { reelWatchEndpoint: { videoId: "12345678901" } } }, overlayMetadata: { primaryText: { content: "Short" } } } },
    ] };
    const page = `var ytInitialData = ${JSON.stringify(initialData)};</script>`;
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      const path = String(url);
      if (path.includes("/feeds/")) return new Response("", { status: 503 });
      if (path.includes("/watch?")) return new Response('{"publishDate":"2026-02-01T10:00:00Z"}');
      return new Response(page);
    });
    const previous: ChannelsPayload = { channels: [channel], items: [], refreshed_at: "1970-01-01", primary_synced_at: null };
    const { payload } = await refreshChannels(previous, { fetcher: fetcher as typeof fetch });
    expect(payload.items).toMatchObject([
      { source_video_id: "abcdefghijk", title: "Clip", short: false, published_at: "2026-02-01T10:00:00.000Z" },
      { source_video_id: "12345678901", title: "Short", short: true, published_at: "2026-02-01T10:00:00.000Z" },
    ]);
  });

  it("does not invent dates when page metadata is unavailable", async () => {
    const page = `var ytInitialData = ${JSON.stringify({ contents: [{ lockupViewModel: {
      contentId: "abcdefghijk", contentType: "LOCKUP_CONTENT_TYPE_VIDEO",
      metadata: { lockupMetadataViewModel: { title: { content: "Clip" } } },
    } }] })};</script>`;
    const fetcher = vi.fn(async (url: string | URL | Request) =>
      new Response(String(url).includes("/feeds/") ? "" : page, { status: String(url).includes("/feeds/") ? 503 : 200 }));
    const previous: ChannelsPayload = { channels: [channel], items: [], refreshed_at: "1970-01-01", primary_synced_at: null };
    const { payload, warnings } = await refreshChannels(previous, { fetcher: fetcher as typeof fetch });
    expect(payload.items).toEqual([]);
    expect(warnings.some((warning) => warning.includes("publication date missing"))).toBe(true);
  });

  it("collects official Shorts and retains cached entries when a feed fails", async () => {
    const sources = [{ id: channel.youtube_id!, platform: "Official", handle: "official" }];
    const result = await collectOfficialShorts(sources, [], vi.fn().mockResolvedValue(new Response(xml)));
    expect(result.items).toMatchObject([{ id: "abcdefghijk", platform: "Official", orientation: "vertical" }]);
    const failed = await collectOfficialShorts(sources, result.items, vi.fn().mockRejectedValue(new Error("offline")));
    expect(failed.items).toEqual(result.items);
    expect(failed.warnings).toHaveLength(1);
  });
});
