import { describe, expect, it } from 'vitest';
import { GENERATED_BACKGROUND_SCENES, nextBackgroundScene } from '@/lib/generatedBackgroundScenes';

describe('generated full-background playlist', () => {
  it('plays the four new scenes before the two existing backgrounds', () => {
    expect(GENERATED_BACKGROUND_SCENES.map(scene => scene.id)).toEqual([
      'ice-quad', 'ice-race', 'desert-quad', 'future-city', 'ferry-city', 'atmosphere',
    ]);
    expect(new Set(GENERATED_BACKGROUND_SCENES.map(scene => scene.url)).size).toBe(6);
  });
  it('returns to the first scene after the last existing video', () => {
    expect(nextBackgroundScene(3)).toBe(4);
    expect(nextBackgroundScene(5)).toBe(0);
  });
});