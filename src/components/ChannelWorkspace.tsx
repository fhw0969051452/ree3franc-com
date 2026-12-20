import { useMemo, useRef, useState } from 'react';
import { ExternalLink, ListMusic, MessageCircle, Music2, Play, Search, ThumbsUp, Youtube } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { mediaKind, posterFor, youtubeId, channelSourceUrl } from '@/lib/channelMedia';
import { useChannelScroll } from '@/hooks/useChannelScroll';
import './ChannelWorkspace.css';
import { isShort } from '@/lib/channelProfile';

export type PublicChannel = { id: string; name: string; platform: string; url: string; avatar_url: string | null; banner_url: string | null; description: string | null; audience: 'owned' | 'discovery'; content_kind: string; import_enabled: boolean; last_import_at: string | null; profile?: ChannelProfileData | null };
export type ChannelProfileData = { handle?: string | null; subscribers?: number | null; videos?: number | null; verified?: 'music' | 'standard' | null; posts?: { id: string; text: string; published: string | null; images: string[]; likes: string | null }[]; playlists?: { id: string; title: string; thumbnail: string | null; count: number }[] };
export type PublicChannelItem = { id: string; channel_id: string | null; kind: string; title: string; description: string | null; poster_url: string | null; media_url: string; published_at: string; duration_sec?: number | null; short?: boolean };

export function ChannelIdentity({ channel }: { channel: PublicChannel }) {
  return <div className="flex min-w-0 items-center gap-3">
    {channel.avatar_url ? <img src={channel.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" /> : <Youtube className="h-10 w-10 shrink-0" />}
    <div className="min-w-0"><h3 className="break-words font-bold [overflow-wrap:anywhere]">{channel.name}</h3><p className="break-all text-xs text-muted-foreground">{decodeURIComponent(new URL(channel.url).pathname).replace(/^\//, '')}</p></div>
  </div>;
}

export function OfficialChannelPlayer({ item, playing, onPlay }: { item: PublicChannelItem; playing: boolean; onPlay: () => void }) {
  const poster = posterFor(item.media_url, item.poster_url);
  const kind = mediaKind(item.media_url);
  const video = useRef<HTMLVideoElement>(null);
  if (!playing) return <Button variant="ghost" data-no-glass aria-label={`Lire ${item.title}`} onClick={onPlay} className="relative block aspect-video min-h-[200px] h-auto w-full overflow-hidden rounded-lg bg-background p-0">
    {poster && <img src={poster} alt="" className={`absolute inset-0 h-full ${isShort(item) ? 'left-1/2 aspect-[9/16] w-auto -translate-x-1/2 object-cover' : 'w-full object-contain'}`} />}
    <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-background/85 text-foreground"><Play className="h-7 w-7" /></span>
  </Button>;
  if (kind === 'youtube') return <iframe key={item.id} title={item.title} className={`${isShort(item) ? 'mx-auto block aspect-[9/16] max-h-[80dvh] w-auto max-w-full' : 'aspect-video min-h-[200px] w-full'} rounded-lg`} src={`https://www.youtube-nocookie.com/embed/${youtubeId(item.media_url)}?playsinline=1&controls=1`} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  if (kind === 'audio') return <div className="space-y-4">{poster && <img src={poster} alt="" className="aspect-video w-full object-contain" />}<audio key={item.id} src={item.media_url} controls className="w-full" /></div>;
  if (kind === 'video') return <video ref={video} key={item.id} src={item.media_url} poster={poster ?? undefined} playsInline controls className="aspect-video w-full rounded-lg" />;
  return <Button asChild variant="outline"><a href={item.media_url} target="_blank" rel="noopener noreferrer">Ouvrir la publication<ExternalLink className="ml-2 h-4 w-4" /></a></Button>;
}

export function SourceActions({ item, music = false }: { item: PublicChannelItem; music?: boolean }) {
  const href = channelSourceUrl(item.media_url, music);
  return <div className="flex flex-wrap gap-2">
    <Button asChild className="nav-theme-chip" variant="outline"><a href={href} target="_blank" rel="noopener noreferrer"><ThumbsUp className="mr-2 h-4 w-4" />J’aime</a></Button>
    <Button asChild className="nav-theme-chip" variant="outline"><a href={href} target="_blank" rel="noopener noreferrer"><MessageCircle className="mr-2 h-4 w-4" />Commenter</a></Button>
    <Button asChild className="nav-theme-chip" variant="ghost"><a href={href} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />{music ? 'Ouvrir dans YouTube Music' : 'Voir la source'}</a></Button>
  </div>;
}

/** Official visible player, independent local search and scrollable suggestions. */
export function ChannelWorkspace({ id, title, music = false, items, channels, selectedId, activeId, onSelect }: { id: string; title: string; music?: boolean; items: PublicChannelItem[]; channels: PublicChannel[]; selectedId: string | null; activeId: string | null; onSelect: (item: PublicChannelItem) => void }) {
  const [query, setQuery] = useState('');
  const suggestionsRef = useChannelScroll('vertical');
  const list = useMemo(() => items.filter(item => `${item.title} ${channels.find(channel => channel.id === item.channel_id)?.name ?? ''}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())), [items, channels, query]);
  const selected = items.find(item => item.id === selectedId) ?? list[0];
  const channel = channels.find(value => value.id === selected?.channel_id);
  return <section id={id} className="glass3d-panel scroll-mt-32 space-y-5 rounded-2xl border-t border-border p-4 pt-6" aria-label={title}>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 className="glass3d-panel flex items-center gap-3 rounded-xl px-3 py-2 text-2xl font-bold">{music ? <Music2 /> : <Youtube />}{title}</h2>
      <div className="relative w-full sm:w-80"><Search className="absolute left-3 top-3 h-4 w-4" /><Input aria-label={`Rechercher dans ${title}`} placeholder={music ? 'Rechercher une musique…' : 'Rechercher une vidéo…'} value={query} onChange={event => setQuery(event.target.value)} className="pl-9" /></div>
    </div>
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        {selected ? <>
          <OfficialChannelPlayer item={selected} playing={activeId === selected.id} onPlay={() => onSelect(selected)} />
          <h3 className="break-words text-xl font-bold [overflow-wrap:anywhere]">{selected.title}</h3>
          {channel && <ChannelIdentity channel={channel} />}
          <SourceActions item={selected} music={music} />
          {selected.description && <details><summary className="cursor-pointer text-sm font-semibold">Description</summary><p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{selected.description}</p></details>}
        </> : <div className="flex min-h-52 flex-col items-center justify-center gap-4 bg-muted/25 p-6"><ListMusic className="h-10 w-10" /><p>Aucune publication {music ? 'musicale ' : ''}pour cette sélection.</p><Button asChild variant="outline"><a href={music ? 'https://music.youtube.com/' : 'https://www.youtube.com/'} target="_blank" rel="noopener noreferrer">{music ? 'YouTube Music' : 'YouTube'}<ExternalLink className="ml-2 h-4 w-4" /></a></Button></div>}
      </div>
      <aside aria-label={`Liste ${title}`} className="min-w-0 space-y-3">
        <h3 className="glass3d-panel inline-flex items-center gap-2 rounded-xl px-3 py-2 font-bold"><ListMusic className="h-4 w-4" />À découvrir · {list.length}</h3>
        <div ref={suggestionsRef} tabIndex={0} aria-label={`Suggestions ${title}`} className="channel-free-scroll channel-vertical-scroll space-y-3">
          {list.map(item => <Button key={item.id} data-no-glass variant="ghost" aria-pressed={selected?.id === item.id} aria-label={`Choisir ${item.title}`} onClick={() => onSelect(item)} className="channel-suggestion glass3d-panel flex h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-lg p-2 text-left">
            <img src={posterFor(item.media_url, item.poster_url) ?? undefined} alt="" loading="lazy" className={`${isShort(item) ? "aspect-[9/16] w-16" : "aspect-video w-28"} shrink-0 rounded object-cover`} />
            <span className="min-w-0 space-y-1"><span className="block break-words text-sm font-semibold [overflow-wrap:anywhere]">{item.title}</span><span className="block break-words text-xs text-muted-foreground">{channels.find(channel => channel.id === item.channel_id)?.name}</span></span>
          </Button>)}
          {!list.length && <p className="text-sm text-muted-foreground">Aucun résultat.</p>}
        </div>
      </aside>
    </div>
  </section>;
}