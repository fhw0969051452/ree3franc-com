import { describe, expect, it } from 'vitest';
import { isVisibleChannelPublication } from '@/lib/channelVisibility';

describe('unavailable channel publications', () => {
  it('hides the unavailable videos of l_愛y愛yl愛a愛b愛o愛+l', () => {
    expect(isVisibleChannelPublication({ channel_id: 'e0086776-087c-4359-8cc4-26aded68839e' })).toBe(false);
  });
  it('retains other channels and manually added unassigned publications', () => {
    expect(isVisibleChannelPublication({ channel_id: '52b3cd5b-b823-442b-bcf8-617eac438935' })).toBe(true);
    expect(isVisibleChannelPublication({ channel_id: null })).toBe(true);
  });
});