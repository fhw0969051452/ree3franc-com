export type DirectoryItem = { id: string; title: string; cover: string; year?: string; description?: string; genre: string; trailer?: string; href?: string; rubric: string };
export const DIRECTORY_RUBRICS = [
  { slug: 'films', name: 'Films' }, { slug: 'series', name: 'Séries' },
  { slug: 'series-anime', name: 'Séries anime et manga' }, { slug: 'films-anime', name: 'Films anime' },
];
export function filterDirectory(items: DirectoryItem[], query: string, genre: string, trailersOnly: boolean) {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  return items.filter(item => (!genre || item.genre === genre) && (!trailersOnly || Boolean(item.trailer)) && terms.every(term => normalize(`${item.title} ${item.description || ''} ${item.genre} ${item.year || ''}`).includes(term)));
}
export function directoryVideoId(url = '') {
  return url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/)?.[1];
}