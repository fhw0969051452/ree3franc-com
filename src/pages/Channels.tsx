import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BellPlus, Check, ExternalLink, Music2, Radio, RefreshCw, Youtube, Play, Search, Trash2, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { supabase } from "@/integrations/supabase/client";
import { posterFor } from "@/lib/channelMedia";
import { ChannelIdentity, ChannelWorkspace, OfficialChannelPlayer, SourceActions, type PublicChannel as Channel, type PublicChannelItem as Item } from "@/components/ChannelWorkspace";
import { toast } from "sonner";
import { FunctionsHttpError } from "@supabase/supabase-js";
const KINDS = [{ id: "video", label: "Vidéos" }, { id: "film", label: "Films" }, { id: "music", label: "Musiques" }];
const fmtDate = (date: string) => new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

function AdminForms({ channels, onDone }: { channels: Channel[]; onDone: () => void }) {
  const [ch, setCh] = useState({ name: "", platform: "youtube", url: "", avatar_url: "", audience: "owned", content_kind: "video", import_enabled: true });
  const [it, setIt] = useState({ title: "", kind: "video", media_url: "", poster_url: "", channel_id: "", published_at: "" });
  const addCh = async () => { if (!ch.name || !/^https?:\/\//.test(ch.url)) return; const { error } = await supabase.from("social_channels").insert({ ...ch, import_enabled: ch.platform === "youtube" && ch.import_enabled, avatar_url: ch.avatar_url || null }); error ? toast.error("Échec") : (setCh({ name: "", platform: "youtube", url: "", avatar_url: "", audience: "owned", content_kind: "video", import_enabled: true }), onDone()); };
  const addIt = async () => { if (!it.title || !/^https?:\/\//.test(it.media_url)) return; const { error } = await supabase.from("channel_items").insert({ ...it, poster_url: it.poster_url || null, channel_id: it.channel_id || null, published_at: it.published_at || new Date().toISOString() }); error ? toast.error("Échec") : (setIt({ title: "", kind: "video", media_url: "", poster_url: "", channel_id: "", published_at: "" }), onDone()); };
  const sel = "h-10 rounded-md border border-input bg-background px-2 text-sm";
  return (
    <details className="rounded-2xl border border-border bg-card/40 p-4">
      <summary className="cursor-pointer font-semibold">Gérer les chaînes et contenus (admin)</summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="space-y-2"><h3 className="font-semibold">Nouvelle chaîne</h3>
          <Input aria-label="Nom de la chaîne" placeholder="Nom" value={ch.name} onChange={(e) => setCh({ ...ch, name: e.target.value })} />
          <select className={sel} value={ch.platform} onChange={(e) => setCh({ ...ch, platform: e.target.value })}>{["youtube", "tiktok", "instagram", "twitch", "spotify", "soundcloud", "autre"].map((p) => <option key={p}>{p}</option>)}</select>
          <select aria-label="Destination de la chaîne" className={sel} value={ch.audience} onChange={e => setCh({ ...ch, audience: e.target.value })}><option value="owned">Nos chaînes</option><option value="discovery">Découvertes</option></select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ch.import_enabled} onChange={e => setCh({ ...ch, import_enabled: e.target.checked })} />Import quotidien YouTube</label>
          <Input aria-label="Lien de la chaîne" placeholder="Lien de la chaîne" value={ch.url} onChange={(e) => setCh({ ...ch, url: e.target.value })} />
          <Input placeholder="Lien de l'avatar (facultatif)" value={ch.avatar_url} onChange={(e) => setCh({ ...ch, avatar_url: e.target.value })} />
          <Button onClick={addCh}>Ajouter la chaîne</Button></div>
        <div className="space-y-2"><h3 className="font-semibold">Nouveau contenu</h3>
          <Input placeholder="Titre" value={it.title} onChange={(e) => setIt({ ...it, title: e.target.value })} />
          <div className="flex gap-2"><select className={sel} value={it.kind} onChange={(e) => setIt({ ...it, kind: e.target.value })}>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}</select>
            <select className={sel} value={it.channel_id} onChange={(e) => setIt({ ...it, channel_id: e.target.value })}><option value="">Sans chaîne</option>{channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <Input placeholder="Lien vidéo/musique (YouTube, .mp4, .mp3…)" value={it.media_url} onChange={(e) => setIt({ ...it, media_url: e.target.value })} />
          <Input placeholder="Lien de l'affiche (facultatif)" value={it.poster_url} onChange={(e) => setIt({ ...it, poster_url: e.target.value })} />
          <Input type="date" aria-label="Date de publication" value={it.published_at} onChange={(e) => setIt({ ...it, published_at: e.target.value })} />
          <Button onClick={addIt}>Ajouter le contenu</Button></div>
      </div>
    </details>
  );
}

export default function Channels() {
  const isAdmin = useIsAdmin();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [query, setQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<string | null>(null);
  const [open, setOpen] = useState<Item | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [musicSelection, setMusicSelection] = useState<string | null>(null);
  const [videoSelection, setVideoSelection] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [importing, setImporting] = useState(false);
  const [onlyFollowed, setOnlyFollowed] = useState(false);
  const [followed, setFollowed] = useState<string[]>(() => {
    try { const ids = JSON.parse(localStorage.getItem("central.channels.followed.v1") ?? "[]"); return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []; } catch { return []; }
  });
  const follow = (id: string) => setFollowed(previous => {
    const next = previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id];
    try { localStorage.setItem("central.channels.followed.v1", JSON.stringify(next)); } catch { /* Storage unavailable. */ }
    return next;
  });
  const load = useCallback(async () => {
    const [c, i] = await Promise.all([
      supabase.from("social_channels").select("*").order("position").order("created_at"),
      supabase.from("channel_items").select("*").order("published_at", { ascending: false }).limit(600),
    ]);
    setLoadError(Boolean(c.error || i.error));
    setChannels((c.data ?? []) as Channel[]); setItems(i.data ?? []); setLoading(false);
  }, []);
  useEffect(() => { document.title = "Nos chaînes — vidéos et musiques | Central 20158"; load(); }, [load]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  const importChannels = async () => {
    setImporting(true);
    try {
      const { data, error } = await supabase.functions.invoke("api/channels/import", { body: {} });
      if (error) throw new Error(error instanceof FunctionsHttpError ? await error.context.text() : error.message);
      if (data?.warnings?.length) toast.error(data.warnings[0]);
      else toast.success(data?.skipped === "already-attempted-today" ? "La collecte du jour a déjà été effectuée." : `${data?.imported ?? 0} contenus synchronisés.`);
      await load();
    } catch (error) { toast.error(String(error)); }
    finally { setImporting(false); }
  };
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return items.filter(item => (!channelFilter || item.channel_id === channelFilter) && (!onlyFollowed || (item.channel_id && followed.includes(item.channel_id))) && (!search || `${item.title} ${item.description ?? ""} ${channels.find(channel => channel.id === item.channel_id)?.name ?? ""}`.toLocaleLowerCase().includes(search)));
  }, [items, query, channelFilter, onlyFollowed, followed, channels]);
  const select = (item: Item, music: boolean) => {
    setOpen(null); setActiveId(item.id);
    if (music) setMusicSelection(item.id); else setVideoSelection(item.id);
  };
  const openItem = (item: Item) => { setActiveId(null); setOpen(item); };
  const renderChannel = (channel: Channel) => <article key={channel.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card/40">
    {channel.banner_url && <img src={channel.banner_url} alt={`Bannière de ${channel.name}`} loading="lazy" className="aspect-[4/1] w-full object-cover" />}
    <div className="space-y-4 p-4">
      <ChannelIdentity channel={channel} />
      {channel.description && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{channel.description}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant={channelFilter === channel.id ? "default" : "outline"} size="sm" onClick={() => setChannelFilter(channelFilter === channel.id ? null : channel.id)}><Play className="mr-1 h-4 w-4" />Publications</Button>
        <Button size="sm" variant="outline" aria-pressed={followed.includes(channel.id)} onClick={() => follow(channel.id)}>{followed.includes(channel.id) ? <Check className="mr-1 h-4 w-4" /> : <BellPlus className="mr-1 h-4 w-4" />}{followed.includes(channel.id) ? "Suivi ici" : "Suivre ici"}</Button>
        <Button asChild size="sm" variant="ghost"><a href={channel.url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Voir la chaîne</a></Button>
      </div>
      {channel.last_import_at && <p className="text-xs text-muted-foreground">Synchronisé le {fmtDate(channel.last_import_at)}</p>}
    </div>
  </article>;
  const primary = channels.filter(channel => channel.audience !== "discovery");
  const others = channels.filter(channel => channel.audience === "discovery");

  return <PageShell><div className="mx-auto mb-8 mt-28 max-w-7xl space-y-8 bg-[var(--theme-overlay-strong)] px-4 py-8 text-[var(--theme-fg-on-overlay)] backdrop-blur-xl md:px-8" data-testid="channels-public-page">
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div><h1 className="flex items-center gap-3 text-3xl font-black md:text-4xl"><Radio className="h-8 w-8" />Nos chaînes</h1><p className="mt-2 text-muted-foreground">Central 20158 · Musiques, vidéos et créateurs</p></div>
      <div className="relative w-full md:w-80"><Search className="absolute left-3 top-3 h-4 w-4" /><Input aria-label="Rechercher" placeholder="Rechercher une chaîne ou un titre…" value={query} onChange={event => setQuery(event.target.value)} className="pl-9" /></div>
    </header>
    <nav aria-label="Espaces Nos chaînes" className="flex flex-wrap gap-2 border-b border-border pb-4">
      <Button asChild variant="outline"><a href="#nos-chaines"><Radio className="mr-2 h-4 w-4" />Nos chaînes</a></Button>
      <Button asChild variant="outline"><a href="#musiques"><Music2 className="mr-2 h-4 w-4" />Musiques</a></Button>
      <Button asChild variant="outline"><a href="#videos"><Youtube className="mr-2 h-4 w-4" />Vidéos</a></Button>
      <Button asChild variant="outline"><a href="#decouvertes"><Search className="mr-2 h-4 w-4" />Autres chaînes</a></Button>
      <Button variant={onlyFollowed ? "default" : "outline"} aria-pressed={onlyFollowed} onClick={() => setOnlyFollowed(value => !value)}><BellPlus className="mr-2 h-4 w-4" />Mes suivis ({followed.length})</Button>
      {channelFilter && <Button variant="ghost" onClick={() => setChannelFilter(null)}>Toutes les chaînes<X className="ml-2 h-4 w-4" /></Button>}
    </nav>
    <section id="nos-chaines" className="scroll-mt-32 space-y-4" aria-label="Nos chaînes personnelles"><h2 className="text-2xl font-bold">Nos chaînes</h2><div className="grid items-start gap-4 md:grid-cols-3">{primary.map(renderChannel)}</div></section>
    <div className="flex flex-wrap gap-3"><Button asChild variant="outline"><a href="https://music.youtube.com/" target="_blank" rel="noopener noreferrer"><Music2 className="mr-2 h-4 w-4" />YouTube Music<ExternalLink className="ml-2 h-4 w-4" /></a></Button><Button asChild variant="outline"><a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer"><Youtube className="mr-2 h-4 w-4" />YouTube Vidéos<ExternalLink className="ml-2 h-4 w-4" /></a></Button></div>
    {loadError && <div role="alert" className="flex flex-wrap gap-3"><p>Les publications sont indisponibles pour le moment.</p><Button onClick={load} variant="outline">Réessayer</Button></div>}
    {loading && <p>Chargement…</p>}
    <ChannelWorkspace id="musiques" title="YouTube Music · Musiques" music items={filtered.filter(item => item.kind === "music")} channels={channels} selectedId={musicSelection} activeId={open ? null : activeId} onSelect={item => select(item, true)} />
    <ChannelWorkspace id="videos" title="YouTube · Vidéos" items={filtered.filter(item => item.kind !== "music")} channels={channels} selectedId={videoSelection} activeId={open ? null : activeId} onSelect={item => select(item, false)} />
    <section id="decouvertes" className="scroll-mt-32 space-y-5 border-t border-border pt-6" aria-label="Découvertes"><h2 className="flex items-center gap-3 text-2xl font-bold"><Youtube />Autres chaînes</h2><div className="grid items-start gap-4 md:grid-cols-3">{others.map(renderChannel)}</div>
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.filter(item => others.some(channel => channel.id === item.channel_id)).map(item => <Button key={item.id} data-no-glass variant="ghost" onClick={() => openItem(item)} className="block h-auto w-full overflow-hidden whitespace-normal rounded-lg border border-border bg-card/40 p-0 text-left">
        <img src={posterFor(item.media_url,item.poster_url) ?? undefined} alt="" loading="lazy" className="aspect-video w-full object-cover" />
        <span className="block space-y-2 p-3"><span className="block break-words font-semibold [overflow-wrap:anywhere]">{item.title}</span><span className="block break-words text-xs text-muted-foreground">{channels.find(channel => channel.id === item.channel_id)?.name} · {fmtDate(item.published_at)}</span></span>
      </Button>)}</div>
    </section>
    <section aria-label="Flux suivi" className="space-y-4 border-t border-border pt-6"><h2 className="text-2xl font-bold">Publications récentes</h2><ol className="divide-y divide-border">{filtered.map(item => <li key={item.id}><Button data-no-glass variant="ghost" onClick={() => openItem(item)} className="flex h-auto w-full flex-wrap justify-start gap-3 whitespace-normal py-3 text-left"><time className="text-xs text-muted-foreground">{fmtDate(item.published_at)}</time><span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere]">{item.title}</span><Play className="h-4 w-4 shrink-0" /></Button></li>)}</ol></section>
    {isAdmin && <><AdminForms channels={channels} onDone={load} /><Button disabled={importing} onClick={importChannels}><RefreshCw className={`mr-2 h-4 w-4 ${importing ? "animate-spin" : ""}`} />Synchroniser les chaînes</Button></>}
  </div>
  {open && createPortal(<div role="dialog" aria-modal="true" aria-label={open.title} className="fixed inset-0 z-[12000] overflow-y-auto bg-background/90 p-4 backdrop-blur" onClick={() => setOpen(null)}><div className="mx-auto my-6 max-w-5xl space-y-4 rounded-lg border border-border bg-card p-4 md:p-6" onClick={event => event.stopPropagation()}>
    <div className="flex items-start justify-between gap-4"><h2 className="min-w-0 break-words text-xl font-bold">{open.title}</h2><Button size="icon" variant="outline" aria-label="Fermer" className="shrink-0" onClick={() => setOpen(null)}><X /></Button></div>
    <OfficialChannelPlayer item={open} playing onPlay={() => {}} />
    {channels.find(channel => channel.id === open.channel_id) && <ChannelIdentity channel={channels.find(channel => channel.id === open.channel_id) as Channel} />}
    <SourceActions item={open} music={open.kind === "music"} />
    {open.description && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{open.description}</p>}
    {isAdmin && <Button variant="outline" onClick={async () => { const { error } = await supabase.from("channel_items").delete().eq("id",open.id); if (error) toast.error("Suppression impossible."); else { setOpen(null); load(); } }}><Trash2 className="mr-2 h-4 w-4" />Supprimer le contenu</Button>}
  </div></div>, document.body)}
  </PageShell>;
}
