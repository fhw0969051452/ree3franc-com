export const CHANNEL_IMPORT_LIMITS = { channels: 12, newVideos: 15, retainedPerChannel: 50 } as const;
export const shouldSkipChannelImport = (claimed: boolean, force: boolean) => !claimed && !force;

/** Only official public channel URLs are resolved; never request arbitrary URLs. */
export function channelLookup(value: string): { id?: string; forHandle?: string; forUsername?: string } | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !['youtube.com', 'www.youtube.com', 'music.youtube.com'].includes(url.hostname)) return null;
    const parts = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if (parts[0]?.startsWith('@') && parts[0].length > 1) return { forHandle: parts[0] };
    if (parts[0] === 'channel' && /^UC[\w-]{22}$/.test(parts[1] ?? '')) return { id: parts[1] };
    if (parts[0] === 'user' && parts[1]) return { forUsername: parts[1] };
    return null;
  } catch { return null; }
}

export function playableYouTubeVideo(video: { id?: string; status?: { privacyStatus?: string; embeddable?: boolean } }) {
  return /^[\w-]{11}$/.test(video.id ?? '') && video.status?.privacyStatus === 'public' && video.status?.embeddable === true;
}