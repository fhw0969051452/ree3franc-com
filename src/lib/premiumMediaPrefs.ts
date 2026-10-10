import { useEffect, useState } from 'react';

export type FocalPoint = { x: number; y: number };
type Preferences = { tranquil: boolean; transition: 'fade' | 'slide'; focal: Record<string, FocalPoint> };
const KEY = 'central20158.media-preferences.v1';
export const MEDIA_PREFS_EVENT = 'central20158:media-preferences';
const defaults: Preferences = { tranquil: false, transition: 'fade', focal: {} };
export function getMediaPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    return { tranquil: saved?.tranquil === true, transition: saved?.transition === 'slide' ? 'slide' : 'fade', focal: saved?.focal && typeof saved.focal === 'object' ? saved.focal : {} };
  } catch { return defaults; }
}
export function saveMediaPreferences(patch: Partial<Preferences>) {
  const next = { ...getMediaPreferences(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Device storage optional. */ }
  window.dispatchEvent(new Event(MEDIA_PREFS_EVENT));
}
export function saveMediaFocal(id: string, point: FocalPoint) {
  const bounded = (value: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 50;
  saveMediaPreferences({ focal: { ...getMediaPreferences().focal, [id]: { x: bounded(point.x), y: bounded(point.y) } } });
}
export function useMediaPreferences() {
  const [prefs, setPrefs] = useState(getMediaPreferences);
  useEffect(() => {
    const sync = () => setPrefs(getMediaPreferences());
    window.addEventListener(MEDIA_PREFS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(MEDIA_PREFS_EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);
  return prefs;
}