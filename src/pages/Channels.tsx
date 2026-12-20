import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Radio, Youtube, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { useChannelData } from "@/lib/channelData";
import { useChannelScroll } from "@/hooks/useChannelScroll";
import "@/components/SettingsPearlPanels.css";
import { ChannelProfile } from "@/components/ChannelProfile";
import { ChannelIdentity, OfficialChannelPlayer, SourceActions, type PublicChannel as Channel, type PublicChannelItem as Item } from "@/components/ChannelWorkspace";
import { Helmet } from "react-helmet-async";
import { SITE_BRAND } from "@/lib/seoI18n";
import { getSiteOrigin } from "@/lib/siteOrigin";
export default function Channels() {
  const primaryScroll = useChannelScroll('horizontal');
  const discoveryScroll = useChannelScroll('horizontal');
  const { channels, items, loading, error: loadError, reload: load } = useChannelData();
  const [open, setOpen] = useState<Item | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(null); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);
  const primary = channels.filter(channel => channel.audience !== "discovery");
  const others = channels.filter(channel => channel.audience === "discovery");
  const selected = channels.find(channel => channel.id === current) ?? primary[0] ?? others[0];
  const chip = (channel: Channel) => <Button key={channel.id} data-no-glass variant="ghost" aria-pressed={selected?.id === channel.id} onClick={() => setCurrent(channel.id)} className="channel-chip glass3d-panel flex h-auto shrink-0 flex-col items-center gap-2 whitespace-normal rounded-xl p-3">
    {channel.avatar_url ? <img src={channel.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" /> : <Youtube className="h-12 w-12" />}
    <span className="block w-28 text-center text-xs font-semibold [overflow-wrap:anywhere]">{channel.name}</span>
  </Button>;

  const pageTitle = `Chaînes vidéo et musique | ${SITE_BRAND}`;
  const pageDescription = `Explorez les chaînes vidéo et musique présentées par ${SITE_BRAND}, avec leurs publications et liens vers les plateformes.`;
  const canonical = `${getSiteOrigin()}/chaines`;
  return <PageShell><Helmet>
    <title>{pageTitle}</title><meta name="description" content={pageDescription} />
    <link rel="canonical" href={canonical} /><meta property="og:title" content={pageTitle} />
    <meta property="og:description" content={pageDescription} /><meta property="og:url" content={canonical} />
  </Helmet><div className="site-mode-pearl-panel glass3d-panel mx-auto mb-8 mt-28 max-w-7xl space-y-8 border border-border px-4 py-8 md:px-8" id="channels-public-root" data-testid="channels-public-page">
    <header className="glass3d-panel rounded-2xl p-4"><h1 className="flex items-center gap-3 text-3xl font-black md:text-4xl"><Radio className="h-8 w-8" />Nos chaînes · {SITE_BRAND}</h1><p className="mt-2">GTGWHTE · Choisissez une chaîne pour voir sa page</p></header>
    <section id="nos-chaines" aria-label="Choisir une chaîne" className="glass3d-panel scroll-mt-32 space-y-3 rounded-2xl p-4">
      <h2 className="glass3d-panel inline-flex rounded-xl px-3 py-2 text-lg font-bold">Nos chaînes</h2>
      <div ref={primaryScroll} tabIndex={0} className="channel-free-scroll channel-horizontal-scroll">{primary.map(chip)}</div>
      {others.length > 0 && <><h2 id="decouvertes" className="glass3d-panel inline-flex scroll-mt-32 rounded-xl px-3 py-2 text-lg font-bold">Autres chaînes à découvrir</h2><div ref={discoveryScroll} tabIndex={0} className="channel-free-scroll channel-horizontal-scroll">{others.map(chip)}</div></>}
    </section>
    {loadError && <div role="alert" className="flex flex-wrap gap-3"><p>Les publications sont indisponibles pour le moment.</p><Button onClick={load} variant="outline">Réessayer</Button></div>}
    {loading && <p>Chargement…</p>}
    {selected && <ChannelProfile key={selected.id} channel={selected} items={items} onOpen={setOpen} />}
  </div>
  {open && createPortal(<div role="dialog" aria-modal="true" aria-label={open.title} className="fixed inset-0 z-[12000] overflow-y-auto bg-background/90 p-4 backdrop-blur" onClick={() => setOpen(null)}><div className="mx-auto my-6 max-w-5xl space-y-4 rounded-lg border border-border bg-card p-4 md:p-6" onClick={event => event.stopPropagation()}>
    <div className="flex items-start justify-between gap-4"><h2 className="min-w-0 break-words text-xl font-bold">{open.title}</h2><Button size="icon" variant="outline" aria-label="Fermer" className="shrink-0" onClick={() => setOpen(null)}><X /></Button></div>
    <OfficialChannelPlayer item={open} playing onPlay={() => {}} />
    {channels.find(channel => channel.id === open.channel_id) && <ChannelIdentity channel={channels.find(channel => channel.id === open.channel_id) as Channel} />}
    <SourceActions item={open} music={open.kind === "music"} />
    {open.description && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{open.description}</p>}
  </div></div>, document.body)}
  </PageShell>;
}
