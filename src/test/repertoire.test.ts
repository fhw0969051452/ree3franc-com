import { describe, expect, it } from 'vitest';
import { filterDirectory, directoryVideoId, type DirectoryItem } from '@/lib/repertoire';
const items: DirectoryItem[] = [
  { id:'1', title:'Été à Paris', cover:'a', genre:'Drame', year:'2026', description:'Une rencontre', trailer:'https://youtu.be/abcdefghijk', rubric:'films' },
  { id:'2', title:'Autre film', cover:'b', genre:'Action', rubric:'films' },
];
describe('directory filters', () => {
  it('searches titles without accent sensitivity', () => expect(filterDirectory(items, 'ete paris', '', false).map(i => i.id)).toEqual(['1']));
  it('limits results to real trailer entries', () => expect(filterDirectory(items, '', '', true).map(i => i.id)).toEqual(['1']));
  it('filters genres and searches summaries', () => expect(filterDirectory(items, 'rencontre', 'Action', false)).toEqual([]));
  it('extracts the supplied trailer ID', () => expect(directoryVideoId(items[0].trailer)).toBe('abcdefghijk'));
  it('rejects non-YouTube official sites rather than treating them as trailers', () => {
    expect(directoryVideoId('https://www.sky.com/watch/channel/sky-arts/the-directors')).toBeUndefined();
    expect(filterDirectory([{ ...items[0], trailer: 'https://www.sky.com/watch/channel/sky-arts/the-directors' }], '', '', true)).toEqual([]);
  });
  it('rejects lookalike domains and malformed video IDs', () => {
    expect(directoryVideoId('https://notyoutube.com/watch?v=abcdefghijk')).toBeUndefined();
    expect(directoryVideoId('https://youtube.com/watch?v=short')).toBeUndefined();
  });
});