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
});