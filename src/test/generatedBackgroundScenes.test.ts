import { beforeEach, describe, expect, it } from 'vitest';
import { GENERATED_BACKGROUND_SCENES, getMixedBackgroundScenes, mixBackgroundScenes, nextBackgroundScene, orderBackgroundScenes } from '@/lib/generatedBackgroundScenes';

const seeded = (seed: number) => {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
};
const NEW_IDS = ['uploaded-14', 'uploaded-15', 'uploaded-16', 'uploaded-17', 'uploaded-18', 'uploaded-19', 'uploaded-20'];

describe('generated full-background playlist', () => {
  beforeEach(() => localStorage.clear());
  it('holds the thirteen earlier clips plus the seven added on November 10, without duplicates', () => {
    expect(GENERATED_BACKGROUND_SCENES).toHaveLength(20);
    expect(new Set(GENERATED_BACKGROUND_SCENES.map(scene => scene.url)).size).toBe(20);
    expect(new Set(GENERATED_BACKGROUND_SCENES.map(scene => scene.poster)).size).toBe(20);
  });
  it('mixes themes without consecutive repeats including the loop boundary', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ordered = mixBackgroundScenes(GENERATED_BACKGROUND_SCENES, seeded(seed));
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(20);
      ordered.forEach((scene, index) => expect(scene.theme).not.toBe(ordered[(index + 1) % ordered.length]?.theme));
    }
  });
  it('plays the seven newest videos first, before any older one, with no theme twice in a row', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ordered = orderBackgroundScenes(seeded(seed));
      expect(ordered.slice(0, 7).map(scene => scene.id).sort()).toEqual(NEW_IDS);
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(20);
      ordered.forEach((scene, index) => expect(scene.theme).not.toBe(ordered[(index + 1) % ordered.length]?.theme));
    }
  });
  it('starts the slideshow on a new video and keeps the order across reloads', () => {
    const first = getMixedBackgroundScenes().map(scene => scene.id);
    expect(NEW_IDS).toContain(first[0]);
    expect(getMixedBackgroundScenes().map(scene => scene.id)).toEqual(first);
  });
  it('returns to the first scene only after the full twenty-video cycle', () => {
    expect(nextBackgroundScene(18)).toBe(19);
    expect(nextBackgroundScene(19)).toBe(0);
  });
});
