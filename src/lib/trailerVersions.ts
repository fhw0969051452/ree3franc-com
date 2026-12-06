/**
 * Official platform trailer versions (VF, VOSTFR, VO…) imported offline by
 * scripts/fetch-platform-trailers.py into public/trailer-versions/<letter>.json.
 * One small shard is fetched on demand per title; no runtime search.
 */
import { dailyTitle } from './dailyCatalogue';
export type TrailerVersion = { id: string; ver: string; lang: string; p: string; title?: string };
export type TitleVersions = { versions: TrailerVersion[]; platforms: { name: string; versions: string[]; url?: string }[] };
type RawEntry = { t: string; v?: TrailerVersion[]; p?: Record<string, string[]>; u?: Record<string, string> };

export const VERSION_LABEL: Record<string, string> = { vf: 'VF', vostfr: 'VOSTFR', vo: 'VO', dub: 'Doublée', sub: 'Sous-titrée', regional: 'Version publiée' };
export const EMPTY_VERSIONS: TitleVersions = { versions: [], platforms: [] };

/** Same normalisation as the import script: accents dropped, letters and digits only. */
export const versionKey = (title = '') => title.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const versionShard = (key: string) => (/^[a-z0-9]/.test(key) ? key[0] : '_');

const shards = new Map<string, Promise<Record<string, RawEntry>>>();
const loadShard = (shard: string) => {
  if (!shards.has(shard)) shards.set(shard, fetch(`/trailer-versions/${shard}.json`).then(r => (r.ok ? r.json() : {})).catch(() => ({})));
  return shards.get(shard) || Promise.resolve({});
};

export function parseVersions(entry?: RawEntry): TitleVersions {
  if (!entry) return EMPTY_VERSIONS;
  const seen = new Set<string>();
  const videoIds = new Set<string>();
  const versions = (entry.v ?? []).filter(v => /^[\w-]{11}$/.test(v.id) && !videoIds.has(v.id) && !seen.has(`${v.ver}|${v.p}|${v.lang}`) && videoIds.add(v.id) && seen.add(`${v.ver}|${v.p}|${v.lang}`));
  const platforms = Object.entries(entry.p ?? {}).map(([name, list]) => ({ name, versions: list, url: entry.u?.[name] }));
  return { versions, platforms };
}

export async function loadTitleVersions(title: string): Promise<TitleVersions> {
  const key = versionKey(title);
  if (key.length < 3) return EMPTY_VERSIONS;
  const [shard, daily] = await Promise.all([loadShard(versionShard(key)), dailyTitle(title)]);
  const entry = shard[key];
  return parseVersions({ t: title, ...entry, v: [...(daily?.versions || []), ...(entry?.v || [])] });
}
