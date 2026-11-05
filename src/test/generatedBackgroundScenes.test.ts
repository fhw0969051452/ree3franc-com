import { beforeEach, describe, expect, it } from 'vitest';
import { GENERATED_BACKGROUND_SCENES, getMixedBackgroundScenes, mixBackgroundScenes, nextBackgroundScene } from '@/lib/generatedBackgroundScenes';

describe('generated full-background playlist', () => {
  beforeEach(() => localStorage.clear());
  it('replaces all old videos with the thirteen supplied clips without duplicates', () => {
    expect(GENERATED_BACKGROUND_SCENES).toHaveLength(13);
    expect(GENERATED_BACKGROUND_SCENES.every(scene => scene.id.startsWith('uploaded-'))).toBe(true);
    expect(new Set(GENERATED_BACKGROUND_SCENES.map(scene => scene.url)).size).toBe(13);
  });
  it('mixes themes without consecutive repeats including the loop boundary', () => {
    for (let seed = 1; seed <= 50; seed++) {
      let value = seed;
      const ordered = mixBackgroundScenes(GENERATED_BACKGROUND_SCENES, () => {
        value = (value * 16807) % 2147483647;
        return value / 2147483647;
      });
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(13);
      ordered.forEach((scene, index) => expect(scene.theme).not.toBe(ordered[(index + 1) % ordered.length]?.theme));
    }
  });
  it('keeps the mixed order across reloads', () => {
    expect(getMixedBackgroundScenes().map(scene => scene.id)).toEqual(getMixedBackgroundScenes().map(scene => scene.id));
  });
  it('returns to the first scene only after the full thirteen-video cycle', () => {
    expect(nextBackgroundScene(11)).toBe(12);
    expect(nextBackgroundScene(12)).toBe(0);
  });
});