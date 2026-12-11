import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Radio, RefreshCw, Youtube, Trash2, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { supabase } from "@/integrations/supabase/client";
import { isVisibleChannelPublication } from "@/lib/channelVisibility";
import { channelDisplayName } from "@/lib/channelDisplayName";
import { useChannelScroll } from "@/hooks/useChannelScroll";
import "@/components/SettingsPearlPanels.css";
import { ChannelProfile } from "@/components/ChannelProfile";
import { CHANNEL_GALLERY, ChannelGallery } from "@/components/ChannelShowcase";
import { ChannelIdentity, OfficialChannelPlayer, SourceActions, type PublicChannel as Channel, type PublicChannelItem as Item } from "@/components/ChannelWorkspace";
import { toast } from "sonner";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { cleanSearchMetadata } from "@/lib/seoI18n";
const KINDS = [{ id: "video", label: "Vidéos" }, { id: "film", label: "Films" }, { id: "music", label: "Musiques" }];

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
  const primaryScroll = useChannelScroll('horizontal');
  const discoveryScroll = useChannelScroll('horizontal');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [importing, setImporting] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const load = useCallback(async () => {
    const [c, i] = await Promise.all([
      supabase.from("social_channels").select("*").order("position").order("created_at"),
      supabase.from("channel_items").select("*").order("published_at", { ascending: false }).limit(600),
    ]);
    setLoadError(Boolean(c.error || i.error));
    setChannels((c.data ?? []).map(channel => ({
      ...channel,
      name: channel.platform === "youtube" ? channelDisplayName(channel.name, channel.url) : channel.name,
    })) as unknown as Channel[]); setItems((i.data ?? []).filter(isVisibleChannelPublication)); setLoading(false);
  }, []);
  useEffect(() => { document.title = cleanSearchMetadata("Nos chaînes — vidéos et musiques | Central 20158"); load(); }, [load]);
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
      else toast.success(data?.skipped === "already-attempted-today" ? "La collecte du jour a déjà été effectuée." : `${data?.renamed ?? 0} noms YouTube actualisés · ${data?.imported ?? 0} contenus synchronisés.`);
      await load();
    } catch (error) { toast.error(String(error)); }
    finally { setImporting(false); }
  };
  const primary = channels.filter(channel => channel.audience !== "discovery");
  const others = channels.filter(channel => channel.audience === "discovery");
  const selected = channels.find(channel => channel.id === current) ?? primary[0] ?? others[0];
  const chip = (channel: Channel) => <Button key={channel.id} data-no-glass variant="ghost" aria-pressed={selected?.id === channel.id} onClick={() => setCurrent(channel.id)} className="channel-chip glass3d-panel flex h-auto shrink-0 flex-col items-center gap-2 whitespace-normal rounded-xl p-3">
    {channel.avatar_url ? <img src={channel.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" /> : <Youtube className="h-12 w-12" />}
    <span className="block w-28 text-center text-xs font-semibold [overflow-wrap:anywhere]">{channel.name}</span>
  </Button>;

  return <PageShell><div className="site-mode-pearl-panel glass3d-panel mx-auto mb-8 mt-28 max-w-7xl space-y-8 border border-border px-4 py-8 md:px-8" id="channels-public-root" data-testid="channels-public-page">
    <header className="glass3d-panel rounded-2xl p-4"><h1 className="flex items-center gap-3 text-3xl font-black md:text-4xl"><Radio className="h-8 w-8" />Nos chaînes</h1><p className="mt-2">Central 20158 · Choisissez une chaîne pour voir sa page</p></header>
    <section id="nos-chaines" aria-label="Choisir une chaîne" className="glass3d-panel scroll-mt-32 space-y-3 rounded-2xl p-4">
      <h2 className="glass3d-panel inline-flex rounded-xl px-3 py-2 text-lg font-bold">Nos chaînes</h2>
      <div ref={primaryScroll} tabIndex={0} className="channel-free-scroll channel-horizontal-scroll">{primary.map(chip)}</div>
      {others.length > 0 && <><h2 id="decouvertes" className="glass3d-panel inline-flex scroll-mt-32 rounded-xl px-3 py-2 text-lg font-bold">Autres chaînes à découvrir</h2><div ref={discoveryScroll} tabIndex={0} className="channel-free-scroll channel-horizontal-scroll">{others.map(chip)}</div></>}
    </section>
    {loadError && <div role="alert" className="flex flex-wrap gap-3"><p>Les publications sont indisponibles pour le moment.</p><Button onClick={load} variant="outline">Réessayer</Button></div>}
    {loading && <p>Chargement…</p>}
    {items.length > 0 && <section aria-label="Galerie" className="glass3d-panel space-y-3 rounded-2xl p-4"><h2 className="glass3d-panel inline-flex rounded-xl px-3 py-2 text-lg font-bold">Galerie</h2><ChannelGallery images={CHANNEL_GALLERY.slice(0, 3)} items={items} onOpen={setOpen} /></section>}
    {selected && <ChannelProfile key={selected.id} channel={selected} items={items} onOpen={setOpen} />}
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
