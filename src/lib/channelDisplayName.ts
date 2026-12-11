const CURRENT_YOUTUBE_NAMES = new Map([
  ["yinwinwlotokyosquad", "yinwinwloTOKYOSQUAD「団 画"],
  ["yinwiwlopradooaquandë", "@yinwinwloTOKYOSQUAD「団 画"],
  ["coasscc.coasscclondonasquad", "Coass cc & Coass cc Londona Squad「団 画"],
  ["愛soihall愛愛a愛b愛o愛p", "愛S O I H A LL愛j「団 画"],
  ["愛a愛b愛o愛pluxce", "愛a愛b愛o愛pluxce「団 画"],
  ["l_愛y愛yl愛a愛b愛o愛", "l_愛y愛yl愛a愛b愛o「団 画"],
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
