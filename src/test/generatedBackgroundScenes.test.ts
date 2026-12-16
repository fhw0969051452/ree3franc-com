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
    expect(TOTAL).toBe(69);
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
  it('alternates themes, puts the newest clips first per theme and keeps wolves at the end of the cycle', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ordered = orderBackgroundScenes(GENERATED_BACKGROUND_SCENES, seeded(seed));
      expect(ordered.slice(0, 5).map(scene => scene.theme)).toEqual(['ville', 'heros', 'femme', 'heros', 'ville']);
      // The two new urban clips open the cycle, then the ice-cube relic.
      expect(ordered[0].id).toBe('uploaded-101');
      expect(isFresh(ordered[0])).toBe(true);
      const wolfPositions = ordered.flatMap((scene, index) => scene.theme === 'loup' ? [index] : []);
      expect(wolfPositions).toEqual([TOTAL - 3, TOTAL - 1]);
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(TOTAL);
      ordered.forEach((scene, index) => expect(scene.theme).not.toBe(ordered[(index + 1) % ordered.length]?.theme));
      // Within a theme, every newer clip plays before any older one.
      for (const theme of [...BACKGROUND_THEME_ROTATION, 'loup']) {
        const flags = ordered.filter(scene => scene.theme === theme).map(isFresh);
        expect(flags).toEqual([...flags].sort((a, b) => Number(b) - Number(a)));
        const dates = ordered.filter(scene => scene.theme === theme).map(scene => scene.added ?? 0);
        expect(dates).toEqual([...dates].sort((a, b) => b - a));
      }
      // The new urban clips lead the heroes theme, the relic sits third in the cycle.
      const newHeroes = ['uploaded-103'];
      expect(ordered.filter(scene => scene.theme === 'heros').slice(0, 1).map(scene => scene.id).sort()).toEqual(newHeroes);
      expect(ordered[5].id).toBe('uploaded-87');
      // The seven desert cars of 21/11 and the neon race of 25/11 lead the cars theme.
      const newCars = ['uploaded-66', 'uploaded-80', 'uploaded-81', 'uploaded-82'];
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === 'uploaded-79')).toBe(false);
      expect(ordered.filter(scene => scene.theme === 'voiture').slice(0, 4).map(scene => scene.id).sort()).toEqual([...newCars].sort());
      const olderCars = ['uploaded-17', 'uploaded-49', 'uploaded-50', 'uploaded-51', 'uploaded-52', 'uploaded-53', 'uploaded-54', 'uploaded-55'];
      expect(ordered.filter(scene => scene.theme === 'voiture').slice(4, 12).map(scene => scene.id).sort()).toEqual(olderCars);
      // The remaining 19/11 spaceship still leads that theme.
      expect(ordered.filter(scene => scene.theme === 'vaisseau')[0].id).toBe('uploaded-27');
    }
  });
  it('removes the warrior women with the black wolf and the spaceship racing over the water', () => {
    for (const id of ['uploaded-60', 'uploaded-29']) {
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === id)).toBe(false);
    }
    for (const file of ['ville-loup-cite-verte-01', 'vaisseau-bolide-mer']) {
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.url.includes(file))).toBe(false);
    }
  });
  it('excludes the black-coat portal man even from a saved older cycle', () => {
    localStorage.setItem('central:uploaded-background-order:2026-12-04d', JSON.stringify(['uploaded-59', ...GENERATED_BACKGROUND_SCENES.map(scene => scene.id)]));
    expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === 'uploaded-59')).toBe(false);
    expect(getMixedBackgroundScenes().some(scene => scene.url.includes('homme-portail-cite-verte-01'))).toBe(false);
  });
  it('removes the bearded man with the forehead ship and the blonde hologram warrior', () => {
    for (const id of ['uploaded-28', 'uploaded-64']) {
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === id)).toBe(false);
    }
    for (const file of ['vaisseau-ciel-tours', 'combat-guerrieres-cite-01']) {
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.url.includes(file))).toBe(false);
    }
  });
  it('removes the white tracksuit man, white-boot women, caped heroes on ships and the man with the wolf', () => {
    for (const id of ['uploaded-01', 'uploaded-05', 'uploaded-08', 'uploaded-10', 'uploaded-12', 'uploaded-63', 'uploaded-25', 'uploaded-45', 'uploaded-46', 'uploaded-61']) {
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === id)).toBe(false);
    }
  });
  it('includes the Anubis battle and the night-city ship once, with numbered source-free filenames', () => {
    const additions = GENERATED_BACKGROUND_SCENES.filter(scene => scene.id === 'uploaded-84' || scene.id === 'uploaded-85');
    expect(additions.map(scene => scene.id).sort()).toEqual(['uploaded-84', 'uploaded-85']);
    expect(additions.find(scene => scene.id === 'uploaded-84')?.theme).toBe('combat');
    expect(additions.find(scene => scene.id === 'uploaded-85')?.theme).toBe('vaisseau-ville');
    expect(additions.find(scene => scene.id === 'uploaded-84')?.url).toContain('bg-2612-09.mp4');
    expect(additions.find(scene => scene.id === 'uploaded-85')?.url).toContain('bg-2612-10.mp4');
  });
  it('adds the three December 6 originals once with new names and current dates', () => {
    const additions = GENERATED_BACKGROUND_SCENES.filter(scene => ['uploaded-87', 'uploaded-88', 'uploaded-89'].includes(scene.id));
    expect(additions.map(scene => scene.label)).toEqual(['Relique des étoiles', 'Citadelle des géants', 'Gardien des cristaux']);
    expect(additions.map(scene => scene.added)).toEqual([20261207, 20261206, 20261206]);
    expect(additions.map(scene => scene.url.split('/').pop())).toEqual(['relique-des-etoiles.mp4', 'citadelle-des-geants.mp4', 'gardien-des-cristaux.mp4']);
  });
  it('places the complete new clip after the five existing opening videos', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const ordered = orderBackgroundScenes(GENERATED_BACKGROUND_SCENES, () => (seed * 0.137) % 1);
      expect(ordered.slice(0, 11).map(scene => scene.id)).toEqual(['uploaded-101', 'uploaded-103', 'uploaded-102', 'uploaded-97', 'uploaded-98', 'uploaded-87', 'uploaded-99', 'uploaded-100', 'uploaded-90', 'uploaded-91', 'uploaded-92']);
      expect(new Set(ordered.map(scene => scene.id)).size).toBe(GENERATED_BACKGROUND_SCENES.length);
    }
  });
  it('removes the seven older versions of the giant-city scene but keeps its new replacement', () => {
    for (const id of ['uploaded-04', 'uploaded-67', 'uploaded-68', 'uploaded-69', 'uploaded-70', 'uploaded-74', 'uploaded-83']) {
      expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === id)).toBe(false);
    }
    expect(getMixedBackgroundScenes().some(scene => scene.id === 'uploaded-88')).toBe(true);
  });
  it('replaces a saved cycle starting with only one of the three recent clips', () => {
    const ordered = orderBackgroundScenes();
    const rotated = [...ordered.slice(1), ordered[0]];
    localStorage.setItem('central:uploaded-background-order:2026-12-07a', JSON.stringify(rotated.map(scene => scene.id)));
    expect(getMixedBackgroundScenes().slice(0, 3).map(scene => scene.id)).toEqual(['uploaded-101', 'uploaded-103', 'uploaded-102']);
  });
  it('keeps the opening trio even when removals force the theme mixer fallback', () => {
    const subset = GENERATED_BACKGROUND_SCENES.filter(scene => ['uploaded-101', 'uploaded-102', 'uploaded-103', 'uploaded-75'].includes(scene.id));
    expect(getMixedBackgroundScenes(subset).slice(0, 3).map(scene => scene.id)).toEqual(['uploaded-101', 'uploaded-103', 'uploaded-102']);
  });
  it('keeps the order across reloads', () => {
    const first = getMixedBackgroundScenes().map(scene => scene.id);
    expect(first[8]).toBe('uploaded-90');
    expect(getMixedBackgroundScenes().map(scene => scene.id)).toEqual(first);
    expect(getMixedBackgroundScenes(GENERATED_BACKGROUND_SCENES, true)[8]?.id).toBe('uploaded-90');
  });
  it('excludes the removed luminous-pad musician even from a saved cycle', () => {
    localStorage.setItem('central:uploaded-background-order:2026-12-05b', JSON.stringify(['uploaded-86', ...GENERATED_BACKGROUND_SCENES.map(scene => scene.id)]));
    expect(GENERATED_BACKGROUND_SCENES.some(scene => scene.id === 'uploaded-86')).toBe(false);
    expect(getMixedBackgroundScenes().some(scene => scene.url.includes('261205-003.mp4'))).toBe(false);
    expect(GENERATED_BACKGROUND_SCENES.some(scene => /261205-00[12]\.mp4/.test(scene.url))).toBe(false);
  });
  it('returns to the first scene only after the full cycle', () => {
    expect(nextBackgroundScene(TOTAL - 2)).toBe(TOTAL - 1);
    expect(nextBackgroundScene(TOTAL - 1)).toBe(0);
  });
});
