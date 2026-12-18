import { useMemo, useState } from 'react';
import { BadgeCheck, ExternalLink, ListVideo, Music2, Play, Search, Users, Youtube, Zap, MessagesSquare, Home } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { posterFor } from '@/lib/channelMedia';
import { ChannelWorkspace, type PublicChannel, type PublicChannelItem } from '@/components/ChannelWorkspace';
import { CHANNEL_GALLERY, ChannelGallery, ChannelShowcase } from '@/components/ChannelShowcase';
import { channelHandle, channelTabs, isShort, type ChannelTab } from '@/lib/channelProfile';

const ICONS: Record<ChannelTab, typeof Home> = { home: Home, videos: Youtube, shorts: Zap, music: Music2, playlists: ListVideo, community: MessagesSquare };
const LABELS: Record<ChannelTab, string> = { home: 'Accueil', videos: 'Vidéos', shorts: 'Shorts', music: 'Musiques', playlists: 'Playlists', community: 'Communauté' };
const compact = (n?: number | null) => n == null ? null : new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 2 }).format(n);

/** One channel at a time, laid out like its YouTube page; only this channel's publications are shown. */
export function ChannelProfile({ channel, items, onOpen }: { channel: PublicChannel; items: PublicChannelItem[]; onOpen: (item: PublicChannelItem) => void }) {
  const [tab, setTab] = useState<ChannelTab>('home');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const own = useMemo(() => items.filter(item => item.channel_id === channel.id && item.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())), [items, channel.id, query]);
  const profile = channel.profile ?? {};
  const playlists = profile.playlists ?? [];
  const tabs = channelTabs(own, playlists.length, profile.posts?.length ?? 0);
  const current = tabs.includes(tab) ? tab : 'home';
  const handle = channelHandle(channel);
  const pick = (item: PublicChannelItem) => { setSelected(item.id); setActive(item.id); };
  const videos = own.filter(item => item.kind !== 'music' && !isShort(item));
  const shorts = own.filter(isShort);
  const music = own.filter(item => item.kind === 'music');
  const grid = (list: PublicChannelItem[], vertical = false) => list.length ? <div className={vertical ? 'grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6' : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
    {list.map(item => <Button key={item.id} data-no-glass variant="ghost" onClick={() => onOpen(item)} className="channel-suggestion glass3d-panel block h-auto w-full overflow-hidden whitespace-normal rounded-lg p-0 text-left">
      <img src={posterFor(item.media_url, item.poster_url) ?? undefined} alt="" loading="lazy" className={`${vertical ? 'aspect-[9/16]' : 'aspect-video'} w-full object-cover`} />
      <span className="block p-2 text-sm font-semibold [overflow-wrap:anywhere]">{item.title}</span>
    </Button>)}
  </div> : <p className="text-sm">Aucune publication dans cet onglet pour le moment.</p>;

  return <article className="channel-profile glass3d-panel space-y-5 rounded-2xl p-4" aria-label={`Chaîne ${channel.name}`} data-testid="channel-profile">
    {channel.banner_url ? <ChannelShowcase image={{ src: channel.banner_url, alt: `Bannière de ${channel.name}`, size: 'large' }} items={own} onOpen={onOpen} /> : <div className="channel-banner-fallback aspect-[3/1] w-full rounded-xl" aria-hidden="true" />}
    <header className="glass3d-panel flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center">
      {channel.avatar_url ? <img src={channel.avatar_url} alt="" className="h-24 w-24 shrink-0 rounded-full object-cover sm:h-32 sm:w-32" /> : <Youtube className="h-20 w-20" />}
      <div className="min-w-0 space-y-2">
        <h2 className="glass3d-panel flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-2xl font-black [overflow-wrap:anywhere] md:text-3xl">{channel.name}
          {profile.verified && <span title={profile.verified === 'music' ? 'Chaîne d’artiste officielle' : 'Chaîne vérifiée'} className="inline-flex items-center gap-1 text-sm font-semibold">{profile.verified === 'music' ? <Music2 className="h-5 w-5" aria-label="Artiste officiel" /> : <BadgeCheck className="h-5 w-5" aria-label="Vérifiée" />}</span>}
        </h2>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"><span className="break-all">{handle}</span>
          {compact(profile.subscribers) && <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{compact(profile.subscribers)} abonnés</span>}
          {profile.videos != null && <span>{profile.videos} vidéos</span>}</p>
        {channel.description && <p className="line-clamp-2 max-w-3xl whitespace-pre-wrap text-sm">{channel.description}</p>}
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="capture-pill"><a href={`${channel.url}?sub_confirmation=1`} target="_blank" rel="noopener noreferrer">S’abonner sur YouTube<ExternalLink className="ml-2 h-4 w-4" /></a></Button>
          <Button asChild size="sm" variant="outline" className="capture-pill"><a href={channel.url} target="_blank" rel="noopener noreferrer">Ouvrir la chaîne<ExternalLink className="ml-2 h-4 w-4" /></a></Button>
        </div>
      </div>
    </header>
    <nav aria-label={`Onglets de ${channel.name}`} className="glass3d-panel flex flex-wrap items-center gap-1 rounded-2xl border-b border-border p-3">
      {tabs.map(id => { const Icon = ICONS[id]; return <Button key={id} variant="ghost" size="sm" aria-pressed={current === id} onClick={() => setTab(id)} className={`channel-tab rounded-none border-b-2 ${current === id ? 'border-current' : 'border-transparent'}`}><Icon className="mr-1 h-4 w-4" />{LABELS[id]}</Button>; })}
      <div className="relative ml-auto w-full py-2 sm:w-64"><Search className="absolute left-3 top-5 h-4 w-4" /><Input aria-label={`Rechercher dans ${channel.name}`} placeholder="Rechercher sur la chaîne…" value={query} onChange={e => setQuery(e.target.value)} className="pl-9" /></div>
    </nav>
    {current === 'home' && (own.length ? <ChannelWorkspace id={`chaine-${channel.id}`} title="À la une" items={own} channels={[channel]} selectedId={selected} activeId={active} onSelect={pick} /> : <p>Cette chaîne n’a pas encore de publication publique.</p>)}
    {current === 'home' && own.length > 0 && <ChannelGallery images={CHANNEL_GALLERY.slice(3)} items={own} onOpen={onOpen} />}
    {current === 'videos' && grid(videos)}
    {current === 'shorts' && grid(shorts, true)}
    {current === 'music' && <ChannelWorkspace id={`musique-${channel.id}`} title="Musiques" music items={music} channels={[channel]} selectedId={selected} activeId={active} onSelect={pick} />}
    {current === 'playlists' && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{playlists.map(p => <a key={p.id} href={`https://www.youtube.com/playlist?list=${p.id}`} target="_blank" rel="noopener noreferrer" className="channel-suggestion glass3d-panel block overflow-hidden rounded-lg">
      <span className="relative block">{p.thumbnail && <img src={p.thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover" />}<span className="absolute bottom-1 right-1 inline-flex items-center gap-1 rounded bg-background/85 px-2 text-xs"><Play className="h-3 w-3" />{p.count} vidéos</span></span>
      <span className="block p-2 text-sm font-semibold">{p.title}</span></a>)}</div>}
    {current === 'community' && <div className="mx-auto max-w-3xl space-y-4" data-testid="channel-posts">{(profile.posts ?? []).length ? (profile.posts ?? []).map(post => <article key={post.id} className="channel-suggestion space-y-3 rounded-xl p-4">
      <header className="flex items-center gap-3">{channel.avatar_url && <img src={channel.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />}<span className="font-semibold">{channel.name}</span>{post.published && <span className="text-xs">{post.published}</span>}</header>
      {post.text && <p className="whitespace-pre-wrap break-words text-sm">{post.text}</p>}
      {post.images.length > 0 && <div className={`grid gap-2 ${post.images.length > 1 ? 'grid-cols-2' : ''}`}>{post.images.map(src => <img key={src} src={src} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-full rounded-lg object-cover" />)}</div>}
      {post.likes && <p className="text-xs">{post.likes} j’aime</p>}
    </article>) : <p className="p-2 text-sm">Aucun post de communauté publié pour l’instant. Les nouveaux posts apparaîtront ici chaque jour.</p>}</div>}
  </article>;
}
