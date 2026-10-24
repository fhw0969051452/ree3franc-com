import type { UpcomingMedia } from "@/lib/upcomingFeed";
import { youtubeVideoId } from "@/lib/youtubeVideoId";

export const wrapTrailerIndex = (index: number, count: number) => count > 0 ? ((index % count) + count) % count : 0;
export type StaticTrailer = { s: string; t: string; i?: string; tr?: string; d?: string; g?: string; y?: string };
export function normalizeStaticTrailers(rows: StaticTrailer[]): UpcomingMedia[] {
  const seen = new Set<string>();
  const result: UpcomingMedia[] = [];
  for (const row of rows) {
    const video = youtubeVideoId(row.tr);
    if (!video || seen.has(video)) continue;
    seen.add(video);
    result.push({ id: -(result.length + 1), title: { romaji: row.t, english: row.t },
      coverImage: { extraLarge: row.i, large: row.i }, description: row.d,
      genres: row.g ? [row.g] : [], seasonYear: Number(row.y) || undefined,
      trailer: { id: video, site: "youtube" } });
  }
  return result;
}

export async function loadStaticTrailers(signal: AbortSignal): Promise<UpcomingMedia[]> {
  const groups = await Promise.all(["films", "series", "series-anime", "films-anime"].map(async group => {
    const response = await fetch(`/trailer-catalog/${group}.json`, { signal });
    if (!response.ok) throw new Error("Catalogue indisponible");
    return await response.json() as StaticTrailer[];
  }));
  return normalizeStaticTrailers(groups.flat());
}