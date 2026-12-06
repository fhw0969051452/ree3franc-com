import { describe, expect, it } from 'vitest';
import { parseVersions, versionKey, versionShard } from '@/lib/trailerVersions';

describe('platform trailer versions', () => {
  it('normalises titles the same way as the offline import', () => {
    expect(versionKey('Pokémon : Le Film')).toBe('pokemonlefilm');
    expect(versionKey("L'Attaque des Titans")).toBe('lattaquedestitans');
  });

  it('stores titles in one shard per first letter or digit', () => {
    expect(versionShard('dandadan')).toBe('d');
    expect(versionShard('1923')).toBe('1');
    expect(versionShard('')).toBe('_');
  });

  it('retains French and Spanish trailers published by the same platform', () => {
    const data = parseVersions({ t: 'Film', v: [
      { id: 'aaaaaaaaaaa', ver: 'dub', lang: 'fr', p: 'Prime Video' },
      { id: 'bbbbbbbbbbb', ver: 'dub', lang: 'es', p: 'Prime Video' },
    ] });
    expect(data.versions.map(v => v.lang)).toEqual(['fr', 'es']);
  });

  it('keeps one trailer per version and platform and lists where the title is available', () => {
    const data = parseVersions({ t: 'Dan Da Dan', v: [
      { id: 'aaaaaaaaaaa', ver: 'vostfr', lang: 'fr', p: 'Crunchyroll' },
      { id: 'bbbbbbbbbbb', ver: 'vostfr', lang: 'fr', p: 'Crunchyroll' },
      { id: 'ccccccccccc', ver: 'vf', lang: 'fr', p: 'Netflix' },
      { id: 'bad', ver: 'vo', lang: 'en', p: 'Netflix' },
    ], p: { ADN: ['vf', 'vostfr'] }, u: { ADN: 'https://animationdigitalnetwork.com/video/1' } });
    expect(data.versions.map(v => v.id)).toEqual(['aaaaaaaaaaa', 'ccccccccccc']);
    expect(data.platforms).toEqual([{ name: 'ADN', versions: ['vf', 'vostfr'], url: 'https://animationdigitalnetwork.com/video/1' }]);
  });
});
