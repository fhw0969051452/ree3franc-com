import { createClient } from 'npm:@supabase/supabase-js@2';
import { fetchChannelPosts } from './channelPosts.ts';
import { CHANNEL_IMPORT_LIMITS, channelLookup, playableYouTubeVideo, shouldSkipChannelImport } from './channelImportRules.ts';

type Video = { id: string; snippet: { channelId: string; categoryId?: string; title: string; description: string; publishedAt: string; thumbnails?: Record<string, { url: string }> }; status: { privacyStatus: string; embeddable: boolean }; contentDetails?: { duration?: string } };
const seconds = (iso?: string) => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso ?? ''); return m ? (+(m[1] ?? 0)) * 86400 + (+(m[2] ?? 0)) * 3600 + (+(m[3] ?? 0)) * 60 + (+(m[4] ?? 0)) : null; };

/** Public metadata only. The existing protected refresh owns scheduling, not visitors. */
export async function runChannelImport({ force = false }: { force?: boolean } = {}) {
  const url = Deno.env.get('SUPABASE_URL');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const key = Deno.env.get('YOUTUBE_API_KEY');
  if (!url || !service || !key) throw new Error('Accès YouTube non configuré');
  const db = createClient(url, service, { auth: { persistSession: false } });
  const { data: channels, error } = await db.from('social_channels').select('*').eq('platform', 'youtube').order('last_import_at', { ascending: true, nullsFirst: true }).order('position').limit(CHANNEL_IMPORT_LIMITS.channels);
  if (error) throw error;
  if (!channels?.length) return { skipped: 'no-channels' };
  const { data: claimed, error: claimError } = await db.rpc('claim_channel_import');
  if (claimError) throw claimError;
  if (shouldSkipChannelImport(Boolean(claimed), force)) return { skipped: 'already-attempted-today' };
  const day = new Date().toISOString().slice(0, 10);
  const report = { day, channels: 0, imported: 0, renamed: 0, warnings: [] as string[], limits: CHANNEL_IMPORT_LIMITS };
  const api = async (endpoint: string, params: Record<string, string>) => {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/${endpoint}?${new URLSearchParams({ ...params, key })}`, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) {
      const details = await response.text();
      console.error(`YouTube ${response.status}: ${details}`);
      throw new Error(`YouTube [${response.status}]: ${details}`);
    }
    return response.json();
  };
  try {
    for (const channel of channels) {
      try {
        const lookup = channelLookup(channel.url);
        if (!lookup) throw new Error('Lien de chaîne YouTube non reconnu');
        const result = await api('channels', { ...lookup, part: 'snippet,contentDetails,statistics,brandingSettings' });
        const source = result.items?.[0];
        const playlist = source?.contentDetails?.relatedPlaylists?.uploads;
        if (!source?.id || (channel.import_enabled && !playlist)) throw new Error('Chaîne introuvable avec ce lien');
        if (!channel.import_enabled) {
          const profile = { ...(channel.profile ?? {}), handle: source.snippet.customUrl ?? null, subscribers: source.statistics?.hiddenSubscriberCount ? null : Number(source.statistics?.subscriberCount ?? 0), videos: Number(source.statistics?.videoCount ?? 0), views: Number(source.statistics?.viewCount ?? 0), country: source.snippet.country ?? null };
          const { error: channelError } = await db.from('social_channels').update({ profile, name: source.snippet.title, description: source.snippet.description, avatar_url: source.snippet.thumbnails?.high?.url ?? source.snippet.thumbnails?.default?.url ?? null, banner_url: channel.profile?.custom_banner ?? (source.brandingSettings?.image?.bannerExternalUrl ? `${source.brandingSettings.image.bannerExternalUrl}=w2560-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj` : null), last_import_at: new Date().toISOString() }).eq('id', channel.id);
          if (channelError) throw channelError;
          if (channel.name !== source.snippet.title) report.renamed++;
          report.channels++;
          continue;
        }
        // YouTube returns playlistNotFound for channels with no public uploads.
        const uploads = source.statistics?.videoCount === '0' ? { items: [] } : await api('playlistItems', { part: 'snippet', playlistId: playlist, maxResults: String(CHANNEL_IMPORT_LIMITS.newVideos) });
        const { data: previous, error: previousError } = await db.from('channel_items').select('source_video_id').eq('channel_id', channel.id).not('source_video_id', 'is', null).order('published_at', { ascending: false }).limit(CHANNEL_IMPORT_LIMITS.retainedPerChannel);
        if (previousError) throw previousError;
        const ids = [...new Set<string>([...(uploads.items ?? []).map((item: { snippet?: { resourceId?: { videoId?: string } } }) => item.snippet?.resourceId?.videoId), ...(previous ?? []).map(item => item.source_video_id)].filter((id): id is string => typeof id === 'string' && /^[\w-]{11}$/.test(id)))];
        const videos: Video[] = [];
        for (let offset = 0; offset < ids.length; offset += 50) {
          const data = await api('videos', { part: 'snippet,status,contentDetails', id: ids.slice(offset, offset + 50).join(',') });
          videos.push(...(data.items ?? []));
        }
        const retained = videos.filter(video => playableYouTubeVideo(video) && video.snippet.channelId === source.id).sort((a, b) => b.snippet.publishedAt.localeCompare(a.snippet.publishedAt)).slice(0, CHANNEL_IMPORT_LIMITS.retainedPerChannel);
        const now = new Date().toISOString();
        if (retained.length) {
          const { error: writeError } = await db.from('channel_items').upsert(retained.map(video => ({ channel_id: channel.id, source_video_id: video.id, media_url: `https://www.youtube.com/watch?v=${video.id}`, title: video.snippet.title, description: video.snippet.description, kind: video.snippet.categoryId === '10' ? 'music' : channel.content_kind, poster_url: video.snippet.thumbnails?.high?.url ?? video.snippet.thumbnails?.medium?.url ?? null, published_at: video.snippet.publishedAt, duration_sec: seconds(video.contentDetails?.duration), imported_at: now })), { onConflict: 'channel_id,source_video_id' });
          if (writeError) throw writeError;
        }
        // Remove unavailable / overflow imports only; manual content is never touched.
        let removal = db.from('channel_items').delete().eq('channel_id', channel.id).not('source_video_id', 'is', null);
        if (retained.length) removal = removal.not('source_video_id', 'in', `(${retained.map(video => video.id).join(',')})`);
        const { error: removalError } = await removal;
        if (removalError) throw removalError;
        // Playlists cost one quota unit; community posts are not exposed by the YouTube Data API.
        let playlists: unknown[] = [];
        try {
          const data = await api('playlists', { part: 'snippet,contentDetails', channelId: source.id, maxResults: '12' });
          playlists = (data.items ?? []).map((p: { id: string; snippet: { title: string; thumbnails?: Record<string, { url: string }> }; contentDetails?: { itemCount?: number } }) => ({ id: p.id, title: p.snippet.title, thumbnail: p.snippet.thumbnails?.high?.url ?? p.snippet.thumbnails?.medium?.url ?? null, count: p.contentDetails?.itemCount ?? 0 }));
        } catch (error) { report.warnings.push(`${channel.name} playlists: ${String(error)}`); }
        let posts = channel.profile?.posts ?? [];
        try { posts = await fetchChannelPosts(source.id); } catch (error) { report.warnings.push(`${channel.name} posts: ${String(error)}`); }
        const profile = { ...(channel.profile ?? {}), posts, handle: source.snippet.customUrl ?? null, subscribers: source.statistics?.hiddenSubscriberCount ? null : Number(source.statistics?.subscriberCount ?? 0), videos: Number(source.statistics?.videoCount ?? 0), views: Number(source.statistics?.viewCount ?? 0), country: source.snippet.country ?? null, playlists };
        const { error: channelError } = await db.from('social_channels').update({ profile, name: source.snippet.title, description: source.snippet.description, avatar_url: source.snippet.thumbnails?.high?.url ?? source.snippet.thumbnails?.default?.url ?? null, banner_url: channel.profile?.custom_banner ?? (source.brandingSettings?.image?.bannerExternalUrl ? `${source.brandingSettings.image.bannerExternalUrl}=w2560-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj` : null), last_import_at: now }).eq('id', channel.id);
        if (channelError) throw channelError;
        if (channel.name !== source.snippet.title) report.renamed++;
        report.channels++; report.imported += retained.length;
      } catch (error) { report.warnings.push(`${channel.name}: ${String(error)}`); }
    }
  } finally {
    const { error: reportError } = await db.from('channel_import_runs').update({ completed_at: new Date().toISOString(), report }).eq('day', day);
    if (reportError) console.error('channel import report failed', reportError.message);
  }
  return report;
}