export type ChannelTab = 'home' | 'videos' | 'shorts' | 'music' | 'playlists' | 'community';
type Item = { kind: string; duration_sec?: number | null; short?: boolean };

/** YouTube Shorts are at most three minutes long. */
export const isShort = (item: Item) => item.short === true || (item.kind !== 'music' && item.duration_sec != null && item.duration_sec > 0 && item.duration_sec <= 180);

/** Only tabs with content appear, matching the selected channel's available sections. */
export function channelTabs(items: Item[], playlistCount: number, communityPostCount = 0): ChannelTab[] {
  const tabs: ChannelTab[] = ['home'];
  if (items.some(i => i.kind !== 'music' && !isShort(i))) tabs.push('videos');
  if (items.some(isShort)) tabs.push('shorts');
  if (items.some(i => i.kind === 'music')) tabs.push('music');
  if (playlistCount > 0) tabs.push('playlists');
  if (communityPostCount > 0) tabs.push('community');
  return tabs;
}

export function channelHandle(channel: { url: string; profile?: { handle?: string | null } | null }) {
  if (channel.profile?.handle) return channel.profile.handle;
  try { return decodeURIComponent(new URL(channel.url).pathname).replace(/^\//, ''); } catch { return channel.url; }
}
