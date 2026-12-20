import { describe, expect, it } from 'vitest';
import { channelTabs, isShort } from '@/lib/channelProfile';

describe('channel tabs', () => {
  it('separates shorts from videos and music', () => {
    expect(isShort({ kind: 'video', duration_sec: 45 })).toBe(true);
    expect(isShort({ kind: 'video', duration_sec: 600 })).toBe(false);
    expect(isShort({ kind: 'music', duration_sec: 45 })).toBe(false);
    expect(isShort({ kind: 'music', short: true })).toBe(true);
  });
  it('shows only tabs with content', () => {
    expect(channelTabs([{ kind: 'video', duration_sec: 40 }], 0)).toEqual(['home', 'shorts']);
    expect(channelTabs([{ kind: 'video', duration_sec: 400 }, { kind: 'music' }], 2)).toEqual(['home', 'videos', 'music', 'playlists']);
    expect(channelTabs([], 0, 1)).toEqual(['home', 'community']);
  });
});
