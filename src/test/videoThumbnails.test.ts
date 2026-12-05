import { describe, expect, it, vi } from 'vitest';
import { getVideoThumbnail } from '@/lib/videoThumbnails';
describe('thumbnail scheduling', () => {
  it('does not create a decoder for a request that is no longer visible', async () => {
    const create = vi.spyOn(document, 'createElement');
    expect(await getVideoThumbnail('/not-visible.mp4', () => false)).toBeUndefined();
    expect(create).not.toHaveBeenCalledWith('video');
    create.mockRestore();
  });
});
