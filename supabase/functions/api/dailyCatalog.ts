import channels from './dailyChannels.json' with { type: 'json' };
import { DAILY_LIMITS, explicitVersion, isImportableVideo, isVerticalVideo, mergeVersions, providerWorkId, titleKey, trailerName, uniqueImages } from './dailyCatalogRules.ts';

type Version = { id: string; ver: string; lang: string; p: string; title: string; published: string; thumbnail?: string; orientation?: 'vertical' };
type Item = { id: string; title: string; rubric: string; cover: string; year: string; description: string; genre: string; genres: string[]; releaseDate?: string; images: string[]; versions: Version[]; aliases: string[]; source: string; sourceId?: string; providerId?: string; updated: string };
type Channel = typeof channels[number];
const clean = (s = '') => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const headers = () => {
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) throw new Error('Import credentials unavailable');
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
};
async function db(path: string, options: RequestInit = {}) {
  const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/${path}`, { ...options, headers: { ...headers(), ...options.headers } });
  if (!res.ok) throw new Error(`Import storage ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}
async function get(url: string, body?: unknown) {
  const res = await fetch(url, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`Source ${new URL(url).hostname} ${res.status}`);
  return res.json();
}
async function mapBounded<T, R>(list: T[], work: (value: T) => Promise<R>): Promise<R[]> {
  const output: R[] = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(4, list.length) }, async () => {
    while (cursor < list.length) { const value = list[cursor++]; output.push(await work(value)); }
  }));
  return output;
}
function idFor(title: string, year: string) { return `daily-${titleKey(title)}-${year || 'upcoming'}`; }

export async function isDailyCatalogAdmin(req: Request) {
  const authorization = req.headers.get('Authorization');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!authorization?.startsWith('Bearer ') || !anon) return false;
  const response = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: anon, Authorization: authorization } });
  if (!response.ok) return false;
  const user = await response.json();
  if (!user.id) return false;
  const roles = await db(`user_roles?user_id=eq.${encodeURIComponent(user.id)}&role=eq.admin&select=role&limit=1`);
  return Array.isArray(roles) && roles.length > 0;
}

/** Called only from the already authenticated refresh task, never by visitors. */
export async function runDailyCatalog() {
  if (!(await db('rpc/claim_daily_catalog', { method: 'POST', body: '{}' }))) return { skipped: 'already-attempted-today' };
  const day = new Date().toISOString().slice(0, 10);
  const report: Record<string, unknown> = { day, limits: DAILY_LIMITS, warnings: [] };
  const warnings = report.warnings as string[];
  try {
    const key = Deno.env.get('YOUTUBE_API_KEY');
    if (!key) throw new Error('YouTube access not configured');
    const stored = await db('daily_catalog_items?select=payload&order=updated_at.desc&limit=2000') as { payload: Item }[];
    const previous = new Map(stored.map(row => [row.payload.id, row.payload]));
    const pool: Item[] = [];
    for (const kind of ['movie', 'series']) {
      try {
        const result = await get(`https://v3-cinemeta.strem.io/catalog/${kind}/year.json`);
        for (const m of (result.metas || []).slice(0, 100)) {
          const title = m.name; if (!title || !m.id) continue;
          const year = String(m.year || m.releaseInfo || '').slice(0, 4);
          if (!/^\d{4}$/.test(year) || Number(year) < Number(day.slice(0, 4)) - 1) continue;
          pool.push({ id: idFor(title, year), title, year, rubric: kind === 'movie' ? 'films' : 'series', cover: m.poster || '', description: clean(m.description), genre: m.genres?.[0] || '', genres: m.genres || [], images: uniqueImages([m.background, m.poster]), versions: [], aliases: [title], source: 'Cinemeta', sourceId: m.id, updated: day, ...(m.released ? { releaseDate: m.released } : {}) });
        }
      } catch (e) { warnings.push(String(e)); }
    }
    try {
      const result = await get('https://graphql.anilist.co', { query: '{Page(page:1,perPage:50){media(type:ANIME,isAdult:false,sort:UPDATED_AT_DESC){id format seasonYear startDate{year month day} title{english romaji native} synonyms description(asHtml:false) genres bannerImage coverImage{extraLarge} trailer{id site}}}}' });
      for (const m of result.data?.Page?.media || []) {
        const title = m.title.english || m.title.romaji || m.title.native;
        const year = String(m.startDate?.year || m.seasonYear || '');
        const aliases = [title, ...Object.values(m.title), ...(m.synonyms || [])].filter((s): s is string => typeof s === 'string' && Boolean(s));
        const versions: Version[] = m.trailer?.site?.toLowerCase() === 'youtube' ? [{ id: m.trailer.id, ver: 'regional', lang: 'und', p: 'AniList', title, published: day }] : [];
        pool.push({ id: idFor(title, year), title, year, rubric: m.format === 'MOVIE' ? 'films-anime' : 'series-anime', cover: m.coverImage?.extraLarge || '', description: clean(m.description), genre: m.genres?.[0] || '', genres: m.genres || [], images: uniqueImages([m.bannerImage, m.coverImage?.extraLarge]), versions, aliases, source: 'AniList', sourceId: String(m.id), updated: day, ...(m.startDate?.month && m.startDate?.day ? { releaseDate: `${year}-${String(m.startDate.month).padStart(2, '0')}-${String(m.startDate.day).padStart(2, '0')}` } : {}) });
      }
    } catch (e) { warnings.push(String(e)); }
    const byTitle = new Map<string, Item>();
    const byProvider = new Map<string, Item>();
    for (const item of [...previous.values(), ...pool]) for (const alias of item.aliases) if (titleKey(alias)) byTitle.set(titleKey(alias), item);
    for (const item of previous.values()) { const provider = item.providerId || providerWorkId(item.description); if (provider) byProvider.set(provider, item); }
    const uploads = await mapBounded(channels.slice(0, DAILY_LIMITS.channels), async (channel: Channel) => {
      try {
        const data = await get(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=${DAILY_LIMITS.uploadsPerChannel}&playlistId=UU${channel.id.slice(2)}&key=${encodeURIComponent(key)}`);
        return (data.items || []).filter((v: any) => isImportableVideo(v.snippet?.title || '')).map((v: any) => ({ channel, snippet: v.snippet, id: v.snippet.resourceId?.videoId }));
      } catch (e) { warnings.push(`${channel.handle}: ${String(e)}`); return []; }
    });
    const changed = new Map<string, Item>();
    let added = 0;
    const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
    const videos = uploads.flat().filter((video: any) => video.snippet.publishedAt >= cutoff && isImportableVideo(video.snippet.title || '')).sort((a: any, b: any) => String(b.snippet.publishedAt).localeCompare(String(a.snippet.publishedAt)));
    for (const video of videos) {
      if (!/^[\w-]{11}$/.test(video.id || '')) continue;
      const title = trailerName(video.snippet.title);
      const lookup = titleKey(title); if (lookup.length < 3) continue;
      const provider = providerWorkId(video.snippet.description || '');
      const vertical = isVerticalVideo(video.snippet.title || '');
      let item = (provider ? byProvider.get(provider) : undefined) || byTitle.get(lookup);
      if (!item) {
        const anime = video.channel.anime || /\banime\b|jojo|アニメ/i.test(video.snippet.title);
        const rubric = anime ? (/film|movie|劇場版/i.test(video.snippet.title) ? 'films-anime' : 'series-anime') : /season|saison|series|série|temporada|staffel|beast games/i.test(video.snippet.title) ? 'series' : 'films';
        item = { id: idFor(title, ''), title, rubric, year: '', cover: video.snippet.thumbnails?.high?.url || '', description: clean(video.snippet.description || ''), genre: '', genres: [], images: [], versions: [], aliases: [title], source: video.channel.platform, updated: day };
        byTitle.set(lookup, item);
      }
      const old = previous.get(item.id);
      if (!old && !changed.has(item.id) && added >= DAILY_LIMITS.newTitles) continue;
      if (!changed.has(item.id) && changed.size >= DAILY_LIMITS.updatedTitles) continue;
      if (!old && !changed.has(item.id)) added++;
      const base = changed.get(item.id) || { ...item, images: uniqueImages([...(old?.images || []), ...item.images]), versions: mergeVersions(old?.versions || [], item.versions) };
      base.versions = mergeVersions(base.versions, [{ id: video.id, ver: explicitVersion(video.snippet.title), lang: video.channel.lang, p: video.channel.platform, title: video.snippet.title, published: video.snippet.publishedAt, thumbnail: video.snippet.thumbnails?.maxres?.url || video.snippet.thumbnails?.high?.url || video.snippet.thumbnails?.default?.url, ...(vertical ? { orientation: 'vertical' as const } : {}) }]);
      base.description ||= clean(video.snippet.description || '');
      base.aliases = [...new Set([...base.aliases, title])];
      if (provider) { base.providerId = provider; byProvider.set(provider, base); }
      byTitle.set(lookup, base);
      base.updated = day;
      changed.set(base.id, base);
    }
    for (const item of pool.filter(v => v.versions.length)) {
      if (changed.has(item.id) || previous.has(item.id) || added >= DAILY_LIMITS.newTitles || changed.size >= DAILY_LIMITS.updatedTitles) continue;
      changed.set(item.id, item); added++;
    }
    // Enrich known series and anime within a hard request budget.
    let details = 0;
    for (const item of changed.values()) {
      if (item.images.length >= DAILY_LIMITS.images || details >= DAILY_LIMITS.detailRequests) continue;
      if (item.rubric.endsWith('-anime')) {
        if (details + 2 > DAILY_LIMITS.detailRequests) continue;
        details += 2;
        try {
          const data = await get(`https://kitsu.io/api/edge/anime?filter[text]=${encodeURIComponent(item.title)}&page[limit]=5`);
          const match = (data.data || []).find((entry: any) => [entry.attributes.canonicalTitle, ...Object.values(entry.attributes.titles || {})].some((name: any) => typeof name === 'string' && item.aliases.some(alias => titleKey(name) === titleKey(alias))));
          if (match) {
            const episodes = await get(`https://kitsu.io/api/edge/anime/${match.id}/episodes?page[limit]=20`);
            item.images = uniqueImages([...item.images, ...(episodes.data || []).map((ep: any) => ep.attributes?.thumbnail?.original)]);
          }
        } catch (e) { warnings.push(`Anime gallery: ${String(e)}`); }
        continue;
      }
      if (item.rubric !== 'series') continue;
      details++;
      try {
        const show = await get(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(item.title)}&embed=episodes`);
        if (titleKey(show.name) !== titleKey(item.title)) continue;
        const images = (show._embedded?.episodes || []).map((ep: any) => ep.image?.original).filter(Boolean);
        item.images = uniqueImages([...item.images, ...images, show.image?.original]);
        item.description ||= clean(show.summary);
        item.releaseDate ||= show.premiered || undefined;
        item.genres = item.genres.length ? item.genres : show.genres || [];
        item.genre ||= item.genres[0] || '';
      } catch (e) { warnings.push(`Details: ${String(e)}`); }
    }
    if (!changed.size && warnings.length) throw new Error('No source returned importable content');
    if (changed.size) await db('daily_catalog_items?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([...changed.values()].map(item => ({ id: item.id, title: item.title, payload: item, updated_at: new Date().toISOString() }))) });
    Object.assign(report, { added, updated: changed.size, channels: channels.length, trailers: videos.length, details });
    await db(`daily_catalog_runs?day=eq.${day}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: warnings.length ? 'partial' : 'completed', completed_at: new Date().toISOString(), report }) });
    return report;
  } catch (e) {
    report.error = String(e);
    await db(`daily_catalog_runs?day=eq.${day}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'failed', completed_at: new Date().toISOString(), report }) });
    return report;
  }
}