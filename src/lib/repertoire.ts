import { youtubeVideoId } from './youtubeVideoId';

export type DirectoryItem = { id: string; title: string; cover: string; year?: string; description?: string; genre: string; trailer?: string; href?: string; rubric: string };
export const DIRECTORY_RUBRICS = [
  { slug: 'films', name: 'Films' }, { slug: 'series', name: 'Séries' },
  { slug: 'series-anime', name: 'Séries anime et manga' }, { slug: 'films-anime', name: 'Films anime' },
];
export function filterDirectory(items: DirectoryItem[], query: string, genre: string, trailersOnly: boolean) {
  const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  return items.filter(item => (!genre || item.genre === genre) && (!trailersOnly || Boolean(youtubeVideoId(item.trailer))) && terms.every(term => normalize(`${item.title} ${item.description || ''} ${item.genre} ${item.year || ''}`).includes(term)));
}
export const directoryVideoId = youtubeVideoId;