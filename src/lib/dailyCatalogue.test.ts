import { describe, expect, it } from 'vitest';
import { dailyAnime, dailyDirectoryItem, dailyMovie, dailyVideo, mergeDailyItems, type DailyTitle } from './dailyCatalogue';

const item: DailyTitle = { id: 'daily-example-2027', title: 'Example', rubric: 'series-anime', cover: 'https://example.org/poster.jpg', year: '2027', description: 'Official description', genre: 'Action', genres: ['Action'], images: ['https://example.org/still.jpg'], versions: [{ id: 'aaaaaaaaaaa', ver: 'dub', lang: 'fr', p: 'Prime Video' }, { id: 'bbbbbbbbbbb', ver: 'dub', lang: 'es', p: 'Prime Video' }], aliases: ['Example'], source: 'Prime Video', updated: '2026-12-06' };
describe('daily catalogue integration', () => {
  it('keeps real localized video IDs in directory and existing player adapters', () => {
    expect(dailyVideo(item, 'es')).toBe('bbbbbbbbbbb');
    expect(dailyDirectoryItem(item).trailer).toBe('https://www.youtube.com/watch?v=aaaaaaaaaaa');
    expect(dailyAnime(item).trailer?.id).toBe('aaaaaaaaaaa');
    expect(dailyMovie(item).trailerId).toBe('aaaaaaaaaaa');
    expect(dailyAnime(item).id).toBe(dailyMovie(item).id);
  });
  it('adds new titles without duplicating or discarding unrelated older titles', () => {
    const old = [{ title: 'Example', id: 'old' }, { title: 'Older film', id: 'older' }];
    expect(mergeDailyItems(old, [{title:'Example',id:'new'}], i=>i.title)).toEqual([{title:'Example',id:'new'}, {title:'Older film',id:'older'}]);
  });
});