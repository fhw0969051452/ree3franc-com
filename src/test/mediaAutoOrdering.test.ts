import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

beforeEach(() => { vi.resetModules(); localStorage.clear(); });
afterEach(() => vi.restoreAllMocks());

describe('automatic video cycle renewal', () => {
  it('starts the background on the newest remaining batch after the musician removal', async () => {
    const lib = await import('@/lib/generatedBackgroundScenes');
    expect(lib.getMixedBackgroundScenes()[0]?.id).toBe('uploaded-97');
  });
  it('draws a new banner order after the complete cycle rather than rotating it forever', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.42);
    const lib = await import('@/lib/footerBannerMedia');
    const total = lib.getBannerMediaState().items.length;
    lib.peekNextBannerMedia();
    const initialDraws = random.mock.calls.length;
    for (let i = 0; i < total; i++) lib.stepBannerMedia(1);
    expect(random.mock.calls.length).toBeGreaterThan(initialDraws);
  });
  it('preloading does not reset the banner cycle cursor', async () => {
    const lib = await import('@/lib/footerBannerMedia');
    const total = lib.getBannerMediaState().items.length;
    const seen: string[] = [];
    for (let i = 0; i < total; i++) {
      const state = lib.getBannerMediaState();
      seen.push(state.items[state.index].id);
      lib.peekNextBannerMedia();
      lib.peekNextBannerMedia();
      lib.stepBannerMedia(1);
    }
    expect(new Set(seen).size).toBe(total);
  });
});
