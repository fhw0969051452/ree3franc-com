/** Helpers for the Chaînes page: classify a media link so it plays in the right player. */
export type MediaKind = "youtube" | "video" | "audio" | "link";

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function mediaKind(url: string): MediaKind {
  if (youtubeId(url)) return "youtube";
  if (/\.(mp4|webm|mov|m3u8)(\?|$)/i.test(url)) return "video";
  if (/\.(mp3|ogg|wav|m4a|aac)(\?|$)/i.test(url)) return "audio";
  return "link";
}

export function posterFor(url: string, poster?: string | null): string | null {
  if (poster) return poster;
  const id = youtubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

/** Only accept GIF links from free public GIF banks. */
export function isAllowedGifUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && /(^|\.)(giphy\.com|tenor\.com|gstatic\.com)$/i.test(u.hostname);
  } catch { return false; }
}

export function reactionTotals(rows: { value: number }[]) {
  let likes = 0, dislikes = 0;
  for (const r of rows) r.value > 0 ? likes++ : dislikes++;
  return { likes, dislikes };
}
