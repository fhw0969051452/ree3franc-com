import gardenStairs from '@/assets/space-background-1.webp.asset.json';
import gardenSky from '@/assets/space-background-2.webp.asset.json';

import { MIX_BACKGROUND } from '@/lib/mixedVideos';

export type BorderImage = { id: string; url: string; label: string; mediaType?: 'image' | 'video' };
export const BORDER_EVENT = 'central:border-background-change';
const images: BorderImage[] = [gardenStairs, gardenSky].map((asset, i) => ({ id: `garden-current-${i + 1}`, url: asset.url, label: `Univers ${i + 1}` }));
// Alterne images et vidéos pour un équilibre visuel.
const defaults: BorderImage[] = MIX_BACKGROUND.reduce<BorderImage[]>((list, clip, i) => {
  list.push(clip);
  if (i % 4 === 3) list.push(images[(i >> 2) % images.length]);
  return list;
}, [...images]).filter((item, i, list) => list.findIndex(o => o.id === item.id) === i);
const key = (locale: string) => `central:border-backgrounds:v1:${locale}`;
type Settings = { images: BorderImage[]; removed: string[]; playing: boolean; mode: 'edges' | 'front' | 'minimized' | 'hidden'; pinned: boolean };
export function getBorderSettings(locale: string): Settings {
  try {
    const stored = localStorage.getItem(key(locale));
    const migrationKey = `${key(locale)}:two-space-backgrounds`;
    if (localStorage.getItem(migrationKey) !== 'done') {
      const previous = stored ? JSON.parse(stored) : {};
      const restarted = { images: [], removed: [], ...previous, playing: true, mode: 'edges' as const, pinned: false };
      restarted.removed = restarted.removed.filter((id: string) => !id.startsWith('border-') && !id.startsWith('garden-current-'));
      localStorage.setItem(key(locale), JSON.stringify(restarted));
      localStorage.setItem(migrationKey, 'done');
      return restarted;
    }
    if (stored) return { images: [], removed: [], playing: true, mode: 'edges', pinned: false, ...JSON.parse(stored) };
  } catch { /* use defaults */ }
  return { images: [], removed: [], playing: true, mode: 'edges', pinned: false };
}
export const getBorderImages = (locale: string) => [...defaults, ...getBorderSettings(locale).images];
export function saveBorderSettings(locale: string, changes: Partial<Settings>): boolean {
  try {
    localStorage.setItem(key(locale), JSON.stringify({ ...getBorderSettings(locale), ...changes }));
    window.dispatchEvent(new Event(BORDER_EVENT));
    return true;
  } catch { return false; }
}