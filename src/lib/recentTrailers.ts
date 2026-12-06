import type { DailyTitle } from './dailyCatalogue';

export const RECENT_TIERS = [
  { key: 'week', label: 'Cette semaine', days: 7 },
  { key: 'lastWeek', label: 'La semaine dernière', days: 14 },
  { key: 'month', label: 'Ce mois-ci', days: 31 },
  { key: 'twoYears', label: 'Les 24 derniers mois', days: 731 },
] as const;

const DAY = 86_400_000;
function stamp(item: DailyTitle) {
  const t = Date.parse(item.releaseDate || item.updated || '');
  return Number.isFinite(t) ? t : NaN;
}

/** Trailers of the last 24 months grouped newest tier first, each tier newest first. */
export function groupRecentTrailers(items: DailyTitle[], now = Date.now()) {
  const groups = RECENT_TIERS.map(tier => ({ ...tier, items: [] as DailyTitle[] }));
  for (const item of items) {
    if (!item.versions?.length) continue;
    const t = stamp(item);
    if (!Number.isFinite(t) || t > now + 7 * DAY) continue;
    const age = Math.max(0, now - t) / DAY;
    const group = groups.find(g => age < g.days);
    if (group) group.items.push(item);
  }
  groups.forEach(g => g.items.sort((a, b) => stamp(b) - stamp(a)));
  return groups.filter(g => g.items.length);
}
