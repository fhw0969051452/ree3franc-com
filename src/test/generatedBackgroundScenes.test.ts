import { beforeEach, describe, expect, it } from 'vitest';
import { BACKGROUND_THEME_ROTATION, GENERATED_BACKGROUND_SCENES, getMixedBackgroundScenes, mixBackgroundScenes, nextBackgroundScene, orderBackgroundScenes } from '@/lib/generatedBackgroundScenes';

const seeded = (seed: number) => {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
};
const TOTAL = GENERATED_BACKGROUND_SCENES.length;
const isFresh = (scene: { id: string; fresh?: boolean }) => scene.fresh === true;

describe('generated full-background playlist', () => {
  beforeEach(() => localStorage.clear());
  it('holds each clip once, without duplicates', () => {
    expect(new Set(GENERATED_BACKGROUND_SCENES.map(scene => scene.url)).size).toBe(TOTAL);
    expect(new Set(GENERATED_BACKGROUND_SCENES.map(scene => scene.poster)).size).toBe(TOTAL);
  });
  it('mixes themes without consecutive repeats including the loop boundary', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ordered = mixBackgroundScenes(GENERATED_BACKGROUND_SCENES, seeded(seed));
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(TOTAL);
      ordered.forEach((scene, index) => expect(scene.theme).not.toBe(ordered[(index + 1) % ordered.length]?.theme));
    }
  });
  it('no longer contains the removed two-wolves oasis clip nor the woman jet ski pool clip', () => {
    expect(TOTAL).toBe(57);
    expect(GENERATED_BACKGROUND_SCENES.some(scene => (scene.id as string) === 'uploaded-19')).toBe(false);
    expect(GENERATED_BACKGROUND_SCENES.some(scene => (scene.id as string) === 'uploaded-11')).toBe(false);
  });
  it('no longer contains any quad clip nor the heroes group in the flooded plaza', () => {
    expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.theme === 'quad')).toBe(false);
    expect(BACKGROUND_THEME_ROTATION).not.toContain('quad');
    expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === 'uploaded-48')).toBe(false);
    localStorage.setItem('central:uploaded-background-order:2026-11-25e', JSON.stringify(['uploaded-02', 'uploaded-48', ...GENERATED_BACKGROUND_SCENES.map(scene => scene.id)]));
    const mixed = getMixedBackgroundScenes();
    expect(mixed.some(scene => scene.id === 'uploaded-02' || scene.id === 'uploaded-48')).toBe(false);
  });
  it('excludes the five heroes fighting black robots in the cave from every persisted playlist', () => {
    expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === 'uploaded-65')).toBe(false);
    localStorage.setItem('central:uploaded-background-order:2026-11-25e', JSON.stringify(['uploaded-65', ...GENERATED_BACKGROUND_SCENES.map(scene => scene.id)]));
    expect(getMixedBackgroundScenes().some(scene => scene.id === 'uploaded-65')).toBe(false);
  });
  it('opens with the 23/11 warriors, snow heroine, spaceship and portal man, alternates themes, newest first per theme, wolves at the end of the cycle', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ordered = orderBackgroundScenes(GENERATED_BACKGROUND_SCENES, seeded(seed));
      expect(ordered.slice(0, 5).map(scene => scene.theme)).toEqual(['combat', 'femme', 'vaisseau-mer', 'homme', 'heros']);
      // The 23/11 Drive clips open the cycle: warriors, heroine, spaceship, portal man.
      expect(ordered[0].id).toBe('uploaded-64');
      expect(['uploaded-62', 'uploaded-63']).toContain(ordered[1].id);
      expect(ordered[2].id).toBe('uploaded-58');
      expect(ordered[3].id).toBe('uploaded-59');
      expect(isFresh(ordered[0])).toBe(true);
      const wolfPositions = ordered.flatMap((scene, index) => scene.theme === 'loup' ? [index] : []);
      expect(wolfPositions).toEqual([TOTAL - 5, TOTAL - 3, TOTAL - 1]);
      // The new black wolf opens the wolves block.
      expect(ordered[TOTAL - 5].id).toBe('uploaded-61');
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(TOTAL);
      ordered.forEach((scene, index) => expect(scene.theme).not.toBe(ordered[(index + 1) % ordered.length]?.theme));
      // Within a theme, every newer clip plays before any older one.
      for (const theme of [...BACKGROUND_THEME_ROTATION, 'loup']) {
        const flags = ordered.filter(scene => scene.theme === theme).map(isFresh);
        expect(flags).toEqual([...flags].sort((a, b) => Number(b) - Number(a)));
        const dates = ordered.filter(scene => scene.theme === theme).map(scene => scene.added ?? 0);
        expect(dates).toEqual([...dates].sort((a, b) => b - a));
      }
      // The three heroes clips of 21/11 lead the heroes theme, the first one fifth in the cycle.
      const newHeroes = ['uploaded-45', 'uploaded-46', 'uploaded-47'];
      expect(ordered.filter(scene => scene.theme === 'heros').slice(0, 3).map(scene => scene.id).sort()).toEqual(newHeroes);
      expect(newHeroes).toContain(ordered[4].id);
      // The seven desert cars of 21/11 and the neon race of 25/11 lead the cars theme.
      const newCars = ['uploaded-49', 'uploaded-50', 'uploaded-51', 'uploaded-52', 'uploaded-53', 'uploaded-54', 'uploaded-55', 'uploaded-66'];
      expect(ordered.filter(scene => scene.theme === 'voiture').slice(0, 8).map(scene => scene.id).sort()).toEqual(newCars);
      // The three spaceship clips added on 19/11 still lead the spaceship theme.
      expect(ordered.filter(scene => scene.theme === 'vaisseau').slice(0, 3).map(scene => scene.id).sort()).toEqual(['uploaded-27', 'uploaded-28', 'uploaded-29']);
    }
  });
  it('keeps the order across reloads', () => {
    const first = getMixedBackgroundScenes().map(scene => scene.id);
    expect(getMixedBackgroundScenes().map(scene => scene.id)).toEqual(first);
  });
  it('returns to the first scene only after the full cycle', () => {
    expect(nextBackgroundScene(TOTAL - 2)).toBe(TOTAL - 1);
    expect(nextBackgroundScene(TOTAL - 1)).toBe(0);
  });
});
