import { MIX_BACKGROUND } from '@/lib/mixedVideos';
import { isBackgroundMediaDeleted } from '@/lib/backgroundSlideshowConfig';

export type BorderImage = { id: string; url: string; label: string; mediaType?: 'image' | 'video' };
export const BORDER_EVENT = 'central:border-background-change';
// Le ruban de fond ne montre que des vidéos ; seules les images ajoutées à la main restent possibles.
const defaults: BorderImage[] = MIX_BACKGROUND.filter((item, i, list) => list.findIndex(o => o.id === item.id) === i);
const key = (locale: string) => `central:border-backgrounds:v1:${locale}`;
type Settings = { images: BorderImage[]; removed: string[]; playing: boolean; mode: 'edges' | 'front' | 'minimized' | 'hidden'; pinned: boolean };
export function getBorderSettings(locale: string): Settings {
  try {
    const stored = localStorage.getItem(key(locale));
    const migrationKey = `${key(locale)}:two-space-backgrounds`;
    if (localStorage.getItem(migrationKey) !== 'done') {
      const previous = stored ? JSON.parse(stored) : {};
    const restarted = { images: [], removed: [], ...previous, playing: true, mode: 'hidden' as const, pinned: false };
      restarted.removed = restarted.removed.filter((id: string) => !id.startsWith('border-') && !id.startsWith('garden-current-'));
      localStorage.setItem(key(locale), JSON.stringify(restarted));
      localStorage.setItem(migrationKey, 'done');
      return restarted;
    }
    if (stored) return { images: [], removed: [], playing: true, mode: 'hidden', pinned: false, ...JSON.parse(stored) };
  } catch { /* use defaults */ }
  return { images: [], removed: [], playing: true, mode: 'hidden', pinned: false };
}
export const getBorderImages = (locale: string) => [...defaults, ...getBorderSettings(locale).images].filter(item => !isBackgroundMediaDeleted(item.url));
export function saveBorderSettings(locale: string, changes: Partial<Settings>): boolean {
  try {
    localStorage.setItem(key(locale), JSON.stringify({ ...getBorderSettings(locale), ...changes }));
    window.dispatchEvent(new Event(BORDER_EVENT));
    return true;
  } catch { return false; }
}