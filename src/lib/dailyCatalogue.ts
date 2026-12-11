import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { TrailerVersion } from './trailerVersions';
import type { DirectoryItem } from './repertoire';

export type DailyVersion = TrailerVersion & { published?: string; thumbnail?: string; orientation?: 'vertical' };
export type DailyTitle = { id: string; title: string; rubric: string; cover: string; year: string; description: string; genre: string; genres: string[]; releaseDate?: string; images: string[]; versions: DailyVersion[]; aliases: string[]; source: string; sourceId?: string; updated: string };
export type DailyImportedVideo = { id: string; title: string; thumbnail: string; published?: string; platform: string; workTitle: string; orientation: 'landscape' | 'vertical' };
const CACHE_KEY = 'central20158.daily-catalog.v1';
const normalize = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function cached(): DailyTitle[] { try { const v = JSON.parse(localStorage.getItem(CACHE_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
let pending: Promise<DailyTitle[]> | undefined;
let loadedAt = 0;
export function loadDailyCatalogue(): Promise<DailyTitle[]> {
  if (pending && Date.now() - loadedAt < 60 * 60 * 1000) return pending;
  loadedAt = Date.now();
  pending = (async () => {
    const { data, error } = await supabase.from('daily_catalog_items').select('payload').order('updated_at', { ascending: false }).limit(1000);
    if (error) return cached();
    const incoming = (data || []).map(row => row.payload as unknown as DailyTitle).filter(item => item?.id && item.title);
    const merged = [...new Map([...cached(), ...incoming].map(item => [item.id, item])).values()].sort((a,b) => b.updated.localeCompare(a.updated));
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(merged)); } catch { /* Offline cache is optional. */ }
    return merged;
  })().catch(() => cached());
  return pending;
}
export function useDailyCatalogue() {
  const [items, setItems] = useState<DailyTitle[]>(cached);
  useEffect(() => { let live = true; void loadDailyCatalogue().then(items => { if (live) setItems(items); }); return () => { live = false; }; }, []);
  return items;
}
export async function dailyTitle(title: string): Promise<DailyTitle | undefined> {
  const key = normalize(title);
  return (await loadDailyCatalogue()).find(item => [item.title, ...item.aliases].some(name => normalize(name) === key));
}
export function dailyVideo(item: DailyTitle, locale = 'fr') {
  const trailers = item.versions.filter(version => version.orientation !== 'vertical');
  return trailers.find(version => version.lang === locale)?.id || trailers[0]?.id;
}
export function dailyImportedVideos(items: DailyTitle[]): DailyImportedVideo[] {
  const videos = new Map<string, DailyImportedVideo>();
  for (const item of items) {
    for (const version of item.versions || []) {
      if (!/^[\w-]{11}$/.test(version.id) || videos.has(version.id)) continue;
      videos.set(version.id, {
        id: version.id,
        title: version.title || item.title,
        thumbnail: version.thumbnail || item.cover,
        published: version.published,
        platform: version.p || item.source,
        workTitle: item.title,
        orientation: version.orientation === 'vertical' ? 'vertical' : 'landscape',
      });
    }
  }
  const timestamp = (published?: string) => {
    const value = Date.parse(published || '');
    return Number.isFinite(value) ? value : 0;
  };
  return [...videos.values()].sort((a, b) => timestamp(b.published) - timestamp(a.published));
}
export function dailyVerticalVideos(items: DailyTitle[]) {
  return dailyImportedVideos(items).filter(video => video.orientation === 'vertical');
}
export function dailyTrailerVideos(items: DailyTitle[]) {
  return dailyImportedVideos(items).filter(video => video.orientation === 'landscape');
}
export function dailyDirectoryItem(item: DailyTitle): DirectoryItem {
  const video = dailyVideo(item);
  return { id: item.id, title: item.title, cover: item.cover, year: item.year, genre: item.genre, description: item.description, rubric: item.rubric, ...(video ? { trailer: `https://www.youtube.com/watch?v=${video}`, href: `/lecture/${item.rubric}/${item.id}` } : {}) };
}
function numericId(item: DailyTitle) {
  if (item.source === 'AniList' && /^\d+$/.test(item.sourceId || '')) return Number(item.sourceId);
  let hash = 0; for (const char of item.id) hash = Math.imul(hash, 31) + char.charCodeAt(0) | 0;
  return -Math.abs(hash || 1);
}
export function dailyMovie(item: DailyTitle) {
  return { id: numericId(item), title: item.title, cover: item.cover, banner: item.images[0], year: Number(item.year) || undefined, genres: item.genres, format: item.rubric.includes('films') ? 'MOVIE' : 'TV', kind: item.rubric.includes('films') ? 'movie' as const : 'tv' as const, description: item.description, trailerId: dailyVideo(item), platform: item.source };
}
export function dailyAnime(item: DailyTitle) {
  const video = dailyVideo(item);
  return { id: numericId(item), title: { english: item.title }, coverImage: { extraLarge: item.cover, large: item.cover }, bannerImage: item.images[0], genres: item.genres, format: item.rubric === 'films-anime' ? 'MOVIE' : 'TV', seasonYear: Number(item.year) || undefined, description: item.description, trailer: video ? { id: video, site: 'youtube' } : undefined };
}
export function mergeDailyItems<T>(source: T[], incoming: T[], title: (item: T) => string): T[] {
  const seen = new Set<string>();
  return [...incoming, ...source].filter(item => { const key = normalize(title(item)); if (seen.has(key)) return false; seen.add(key); return true; });
}