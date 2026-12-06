import { describe, expect, it } from 'vitest';
import { groupRecentTrailers } from './recentTrailers';
const now = Date.parse('2026-12-06T00:00:00Z');
const t = (id: string, d: string, v = true) => ({ id, title: id, rubric: 'films', cover: '', year: '', description: '', genre: '', genres: [], releaseDate: d, images: [], versions: v ? [{ id: 'x', lang: 'fr' }] : [], aliases: [], source: '', updated: d }) as any;
describe('groupRecentTrailers', () => {
  it('orders week, last week, month, then 24 months and drops older or trailerless', () => {
    const g = groupRecentTrailers([t('old', '2024-01-01'), t('m', '2026-11-20'), t('w', '2026-12-04'), t('lw', '2026-11-28'), t('y', '2025-06-01'), t('nov', '2026-12-05', false)], now);
    expect(g.map(x => x.key)).toEqual(['week', 'lastWeek', 'month', 'twoYears']);
    expect(g.map(x => x.items.map(i => i.id))).toEqual([['w'], ['lw'], ['m'], ['y']]);
  });
});
