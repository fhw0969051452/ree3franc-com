import { describe, expect, it } from 'vitest';
import { DAILY_LIMITS, explicitVersion, isImportableVideo, isTrailer, isVerticalVideo, mergeVersions, providerWorkId, titleKey, trailerName, uniqueImages } from '../../supabase/functions/api/dailyCatalogRules';

describe('bounded official daily import', () => {
  it('limits new titles to 24 and galleries to eight genuine unique images', () => {
    expect(DAILY_LIMITS.newTitles).toBe(24);
    expect(DAILY_LIMITS.updatedTitles).toBe(48);
    expect(DAILY_LIMITS.detailRequests).toBe(12);
    expect(uniqueImages(['https://example.org/1.jpg', 'https://example.org/1.jpg', ...Array.from({length:10}, (_, i)=>`https://example.org/${i}.jpg`)])).toHaveLength(8);
    expect(uniqueImages([])).toEqual([]);
  });
  it('does not claim dubbing or subtitles just from a regional channel', () => {
    expect(explicitVersion('Film | Prime Video España')).toBe('regional');
    expect(explicitVersion('Film — Bande-annonce VOSTFR')).toBe('vostfr');
    expect(explicitVersion('Film — Bande-annonce VF')).toBe('vf');
    expect(explicitVersion('Film — Tráiler doblado')).toBe('dub');
  });
  it('preserves regional videos and older versions without duplicates', () => {
    expect(mergeVersions([{id:'fr',lang:'fr'}], [{id:'es',lang:'es'}, {id:'fr',lang:'fr'}]).map(v=>v.id)).toEqual(['fr','es']);
  });
  it('excludes shorts and extracts a title without combining differently named works', () => {
    expect(isTrailer('Film — Bande-annonce VF')).toBe(true);
    expect(isTrailer('Film official trailer #shorts')).toBe(false);
    expect(isVerticalVideo('Film — extrait officiel #Shorts')).toBe(true);
    expect(isVerticalVideo('Official trailer — Film')).toBe(false);
    expect(isImportableVideo('Film — extrait officiel #Shorts')).toBe(true);
    expect(isImportableVideo('Film — Bande-annonce VF')).toBe(true);
    expect(isImportableVideo('Film — interview')).toBe(false);
    expect(isTrailer('『薬屋』第59話予告')).toBe(false);
    expect(trailerName('Fallout — Official Trailer | Prime Video')).toBe('Fallout');
    expect(titleKey('Pokémon')).toBe('pokemon');
    expect(titleKey('進撃の巨人')).toBe('進撃の巨人');
  });
  it('joins regional distributor links by their explicit work identity, not by guesses', () => {
    expect(providerWorkId('https://www.netflix.com/title/82181515')).toBe('netflix:82181515');
    expect(providerWorkId('https://www.netflix.com/es/title/82181515')).toBe('netflix:82181515');
    expect(providerWorkId('https://primevideo.com/detail/B012345678/')).toBe('prime:B012345678');
    expect(providerWorkId('Watch our translated title')).toBeUndefined();
  });
});