import border2 from '@/assets/border-5635358.webp.asset.json';
import border3 from '@/assets/border-55553252.webp.asset.json';
import border4 from '@/assets/border-56857857.webp.asset.json';

export type BorderImage = { id: string; url: string; label: string };
export const BORDER_EVENT = 'central:border-background-change';
const defaults: BorderImage[] = [border2, border3, border4].map((asset, i) => ({ id: `border-${i + 2}`, url: asset.url, label: `Jardin ${i + 2}` }));
const key = (locale: string) => `central:border-backgrounds:v1:${locale}`;
type Settings = { images: BorderImage[]; removed: string[]; playing: boolean; mode: 'edges' | 'front' | 'minimized' | 'hidden'; pinned: boolean };
export function getBorderSettings(locale: string): Settings {
  try {
    const stored = localStorage.getItem(key(locale));
    const migrationKey = `${key(locale)}:three-images-restart`;
    if (localStorage.getItem(migrationKey) !== 'done') {
      const previous = stored ? JSON.parse(stored) : {};
      const restarted = { images: [], removed: [], ...previous, playing: true, mode: 'edges' as const, pinned: false };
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