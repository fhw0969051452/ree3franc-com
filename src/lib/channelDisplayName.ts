const CURRENT_YOUTUBE_NAMES = new Map([
  ["yinwinwlotokyosquad", "yinwinwloTOKYOSQUAD「団 画"],
]);

export function channelDisplayName(name: string, url: string): string {
  try {
    const channelUrl = new URL(url);
    if (!["youtube.com", "www.youtube.com", "music.youtube.com"].includes(channelUrl.hostname.toLowerCase())) return name;

    const handle = decodeURIComponent(channelUrl.pathname.split("/").filter(Boolean)[0] ?? "");
    if (!handle.startsWith("@")) return name;

    return CURRENT_YOUTUBE_NAMES.get(handle.slice(1).toLowerCase()) ?? name;
  } catch {
    return name;
  }
}
