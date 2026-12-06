import { useEffect, useMemo, useState } from 'react';

const HISTORY_KEY = 'central20158.carousel-discovery.v1';
type Card = Record<string, any>;

export function discoveryIdentity(item: Card): string {
  const title = typeof item.title === 'string' ? item.title : item.title?.english || item.title?.romaji || item.title?.userPreferred || item.name || item.t;
  return String(title || item.id || item.slug || item.s || '').trim().toLocaleLowerCase();
}

function hash(value: string): number {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return result >>> 0;
}

/** Stable within a visit; recent discoveries move behind unseen titles. */
export function varyDiscoveryCards<T extends Card>(source: T[], seed: string, recent: string[] = []): T[] {
  const seen = new Set<string>();
  const previous = new Set(recent);
  return source.filter(item => {
    const id = discoveryIdentity(item);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  }).map(item => ({ item, id: discoveryIdentity(item), rank: hash(`${seed}:${discoveryIdentity(item)}`) }))
    .sort((a, b) => Number(previous.has(a.id)) - Number(previous.has(b.id)) || a.rank - b.rank || a.id.localeCompare(b.id))
    .map(entry => entry.item);
}

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(value) ? value.filter(id => typeof id === 'string') : [];
  } catch { return []; }
}

export function useVariedDiscoveryCards<T extends Card>(source: T[], scope: string): T[] {
  const [visit] = useState(() => ({ seed: `${Date.now()}:${Math.random()}`, recent: readRecent() }));
  const path = typeof window === 'undefined' ? '' : window.location.pathname + window.location.search;
  const varied = useMemo(() => varyDiscoveryCards(source, `${visit.seed}:${path}:${scope}`, visit.recent), [source, visit, path, scope]);
  const opening = varied.slice(0, 20).concat(varied.slice(-4)).map(discoveryIdentity).join('\n');
  useEffect(() => {
    if (!opening) return;
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify([...new Set([...opening.split('\n'), ...readRecent()])].slice(0, 80))); } catch { /* Discovery still varies without storage. */ }
  }, [opening]);
  return varied;
}