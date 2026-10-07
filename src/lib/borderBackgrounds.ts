import gardenStairs from '@/assets/garden-stairs-current.png.asset.json';
import gardenSky from '@/assets/garden-sky-current.webp.asset.json';

export type BorderImage = { id: string; url: string; label: string };
export const BORDER_EVENT = 'central:border-background-change';
const defaults: BorderImage[] = [gardenStairs, gardenSky].map((asset, i) => ({ id: `garden-current-${i + 1}`, url: asset.url, label: `Jardin ${i + 1}` }));
const key = (locale: string) => `central:border-backgrounds:v1:${locale}`;
type Settings = { images: BorderImage[]; removed: string[]; playing: boolean; mode: 'edges' | 'front' | 'minimized' | 'hidden'; pinned: boolean };
export function getBorderSettings(locale: string): Settings {
  try {
    const stored = localStorage.getItem(key(locale));
    const migrationKey = `${key(locale)}:two-new-gardens`;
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