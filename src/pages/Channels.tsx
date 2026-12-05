import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ImagePlus, LogIn, Pause, Play, Search, Smile, ThumbsDown, ThumbsUp, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/use-is-admin";
import { supabase } from "@/integrations/supabase/client";
import { isAllowedGifUrl, mediaKind, posterFor, reactionTotals, youtubeId } from "@/lib/channelMedia";
import { toast } from "sonner";

type Channel = { id: string; name: string; platform: string; url: string; avatar_url: string | null; description: string | null };
type Item = { id: string; channel_id: string | null; kind: string; title: string; description: string | null; poster_url: string | null; media_url: string; published_at: string };
type Comment = { id: string; user_id: string; author_name: string | null; body: string; attachment_url: string | null; attachment_kind: string | null; created_at: string };

const KINDS = [
  { id: "video", label: "Vidéos" },
  { id: "film", label: "Films" },
  { id: "music", label: "Musiques" },
];
const EMOJIS = "😀😂🤣😍🥰😎🤩😮😢😡👍👎👏🙌🔥💯✨🎬🎵🎶🎧🍿❤️💜💙💚🧡🖤⭐🚀🎉😱🤯🥶😈👀💥🌊🌸".match(/\p{Extended_Pictographic}\uFE0F?/gu) ?? [];
const STORAGE = "storage:";
const fmtDate = (d: string) => new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

async function signed(url: string | null) {
  if (!url?.startsWith(STORAGE)) return url;
  const { data } = await supabase.storage.from("comment-media").createSignedUrl(url.slice(STORAGE.length), 3600);
  return data?.signedUrl ?? null;
}

function Card({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const kind = mediaKind(item.media_url);
  const poster = posterFor(item.media_url, item.poster_url);
  return (
    <button type="button" onClick={onOpen} className="group relative w-56 shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card/60 text-left"
      onMouseEnter={() => ref.current?.play().catch(() => {})} onMouseLeave={() => { if (ref.current) { ref.current.pause(); ref.current.currentTime = 0; } }}>
      <div className="relative aspect-video bg-muted">
        {poster && <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />}
        {kind === "video" && <video ref={ref} src={item.media_url} muted playsInline preload="none" className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity group-hover:opacity-100" />}
        <span className="absolute bottom-2 right-2 rounded-full bg-background/70 p-2"><Play className="h-4 w-4" /></span>
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-sm font-semibold">{item.title}</p>
        <p className="mt-1 text-xs text-muted-foreground">{fmtDate(item.published_at)}</p>
      </div>
    </button>
  );
}

function Row({ title, items, onOpen }: { title: string; items: Item[]; onOpen: (i: Item) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  if (!items.length) return null;
  const scroll = (d: number) => ref.current?.scrollBy({ left: d * 480, behavior: "smooth" });
  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        <div className="flex gap-2">
          <Button size="icon" variant="outline" aria-label="Précédent" onClick={() => scroll(-1)}><ChevronLeft /></Button>
          <Button size="icon" variant="outline" aria-label="Suivant" onClick={() => scroll(1)}><ChevronRight /></Button>
        </div>
      </div>
      <div ref={ref} className="flex snap-x gap-4 overflow-x-auto pb-2" tabIndex={0}
        onKeyDown={(e) => { if (e.key === "ArrowRight") scroll(1); if (e.key === "ArrowLeft") scroll(-1); }}>
        {items.map((i) => <Card key={i.id} item={i} onOpen={() => onOpen(i)} />)}
      </div>
    </section>
  );
}

function CustomPlayer({ item }: { item: Item }) {
  const kind = mediaKind(item.media_url);
  const ref = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  if (kind === "youtube") return <iframe title={item.title} className="aspect-video w-full rounded-xl" src={`https://www.youtube-nocookie.com/embed/${youtubeId(item.media_url)}?autoplay=1&mute=1`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  if (kind === "link") return <a href={item.media_url} target="_blank" rel="noopener noreferrer" className="block rounded-xl border border-border p-6 text-center underline">Ouvrir sur la chaîne</a>;
  const Tag = (kind === "audio" ? "audio" : "video") as "video";
  const toggle = () => { const el = ref.current; if (!el) return; el.paused ? el.play().catch(() => {}) : el.pause(); };
  return (
    <div className="overflow-hidden rounded-xl bg-background">
      {kind === "audio" && posterFor(item.media_url, item.poster_url) && <img src={posterFor(item.media_url, item.poster_url)!} alt="" className="aspect-video w-full object-cover" />}
      <Tag ref={ref} src={item.media_url} poster={item.poster_url ?? undefined} muted={muted} autoPlay playsInline onClick={toggle}
        className={kind === "audio" ? "hidden" : "aspect-video w-full bg-background"}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <div className="flex items-center gap-3 p-3">
        <Button size="icon" variant="ghost" aria-label={playing ? "Pause" : "Lecture"} onClick={toggle}>{playing ? <Pause /> : <Play />}</Button>
        <input type="range" aria-label="Position" min={0} max={dur || 0} step={0.1} value={t} className="flex-1 accent-primary" onChange={(e) => { if (ref.current) ref.current.currentTime = +e.target.value; }} />
        <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">{Math.floor(t / 60)}:{String(Math.floor(t % 60)).padStart(2, "0")} / {Math.floor(dur / 60)}:{String(Math.floor(dur % 60)).padStart(2, "0")}</span>
        <Button size="icon" variant="ghost" aria-label={muted ? "Activer le son" : "Couper le son"} onClick={() => setMuted((m) => !m)}>{muted ? <VolumeX /> : <Volume2 />}</Button>
      </div>
    </div>
  );
}

function Comments({ item }: { item: Item }) {
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const [list, setList] = useState<(Comment & { src?: string | null })[]>([]);
  const [body, setBody] = useState("");
  const [gif, setGif] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data } = await supabase.from("channel_comments").select("*").eq("item_id", item.id).order("created_at", { ascending: false }).limit(100);
    const rows = await Promise.all((data ?? []).map(async (c) => ({ ...c, src: await signed(c.attachment_url) })));
    setList(rows);
  }, [item.id]);
  useEffect(() => { load(); }, [load]);

  const send = async () => {
    if (!user) return;
    if (gif && !isAllowedGifUrl(gif)) { toast.error("Collez un lien GIF venant de GIPHY ou Tenor."); return; }
    if (!body.trim() && !gif && !file) return;
    setBusy(true);
    try {
      let attachment_url: string | null = null, attachment_kind: string | null = null;
      if (file) {
        const path = `${user.user_id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
        const { error } = await supabase.storage.from("comment-media").upload(path, file);
        if (error) throw error;
        attachment_url = STORAGE + path; attachment_kind = "image";
      } else if (gif) { attachment_url = gif; attachment_kind = "gif"; }
      const { error } = await supabase.from("channel_comments").insert({ item_id: item.id, user_id: user.user_id, author_name: user.name, body: body.trim().slice(0, 2000), attachment_url, attachment_kind });
      if (error) throw error;
      setBody(""); setGif(""); setFile(null); load();
    } catch { toast.error("Le commentaire n'a pas pu être envoyé."); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => { await supabase.from("channel_comments").delete().eq("id", id); load(); };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Commentaires ({list.length})</h3>
      {user ? (
        <div className="space-y-2 rounded-xl border border-border p-3">
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={2} placeholder="Votre commentaire…" aria-label="Votre commentaire" className="w-full resize-none rounded-lg border border-input bg-background/60 p-2 text-sm" />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setEmojiOpen((o) => !o)}><Smile className="mr-1 h-4 w-4" />Emoji</Button>
            <label className="inline-flex cursor-pointer items-center rounded-md border border-input px-3 py-1.5 text-sm"><ImagePlus className="mr-1 h-4 w-4" />{file ? file.name.slice(0, 18) : "Image"}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setGif(""); }} /></label>
            <Input value={gif} onChange={(e) => { setGif(e.target.value); setFile(null); }} placeholder="Lien GIF (GIPHY / Tenor)" aria-label="Lien GIF" className="h-8 min-w-48 flex-1" />
            <a className="text-xs underline" href="https://giphy.com" target="_blank" rel="noopener noreferrer">GIPHY</a>
            <a className="text-xs underline" href="https://tenor.com" target="_blank" rel="noopener noreferrer">Tenor</a>
            <Button size="sm" disabled={busy} onClick={send}>Publier</Button>
          </div>
          {emojiOpen && <div className="flex flex-wrap gap-1">{EMOJIS.map((e) => <button key={e} type="button" className="rounded p-1 text-xl hover:bg-muted" onClick={() => setBody((b) => b + e)}>{e}</button>)}</div>}
          {gif && isAllowedGifUrl(gif) && <img src={gif} alt="Aperçu du GIF" className="max-h-32 rounded-lg" />}
        </div>
      ) : (
        <Link to="/connexion" className="inline-flex items-center gap-2 text-sm underline"><LogIn className="h-4 w-4" />Connectez-vous pour commenter</Link>
      )}
      <ul className="space-y-3">
        {list.map((c) => (
          <li key={c.id} className="rounded-xl border border-border bg-card/40 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{c.author_name ?? "Membre"}</span>
              <span className="flex items-center gap-2">{fmtDate(c.created_at)}
                {(user?.user_id === c.user_id || isAdmin) && <button type="button" aria-label="Supprimer" onClick={() => remove(c.id)}><Trash2 className="h-3.5 w-3.5" /></button>}</span>
            </div>
            {c.body && <p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.body}</p>}
            {c.src && <img src={c.src} alt="" loading="lazy" className="mt-2 max-h-48 rounded-lg" />}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Reactions({ item }: { item: Item }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<{ user_id: string; value: number }[]>([]);
  const load = useCallback(async () => {
    const { data } = await supabase.from("channel_reactions").select("user_id,value").eq("item_id", item.id);
    setRows(data ?? []);
  }, [item.id]);
  useEffect(() => { load(); }, [load]);
  const mine = rows.find((r) => r.user_id === user?.user_id)?.value ?? 0;
  const { likes, dislikes } = reactionTotals(rows);
  const vote = async (v: 1 | -1) => {
    if (!user) { toast("Connectez-vous pour réagir."); return; }
    if (mine === v) await supabase.from("channel_reactions").delete().eq("item_id", item.id).eq("user_id", user.user_id);
    else await supabase.from("channel_reactions").upsert({ item_id: item.id, user_id: user.user_id, value: v });
    load();
  };
  return (
    <div className="flex gap-2">
      <Button variant={mine === 1 ? "default" : "outline"} size="sm" onClick={() => vote(1)} aria-label="J'aime"><ThumbsUp className="mr-1 h-4 w-4" />{likes}</Button>
      <Button variant={mine === -1 ? "default" : "outline"} size="sm" onClick={() => vote(-1)} aria-label="Je n'aime pas"><ThumbsDown className="mr-1 h-4 w-4" />{dislikes}</Button>
    </div>
  );
}

function AdminForms({ channels, onDone }: { channels: Channel[]; onDone: () => void }) {
  const [ch, setCh] = useState({ name: "", platform: "youtube", url: "", avatar_url: "" });
  const [it, setIt] = useState({ title: "", kind: "video", media_url: "", poster_url: "", channel_id: "", published_at: "" });
  const addCh = async () => { if (!ch.name || !/^https?:\/\//.test(ch.url)) return; const { error } = await supabase.from("social_channels").insert({ ...ch, avatar_url: ch.avatar_url || null }); error ? toast.error("Échec") : (setCh({ name: "", platform: "youtube", url: "", avatar_url: "" }), onDone()); };
  const addIt = async () => { if (!it.title || !/^https?:\/\//.test(it.media_url)) return; const { error } = await supabase.from("channel_items").insert({ ...it, poster_url: it.poster_url || null, channel_id: it.channel_id || null, published_at: it.published_at || new Date().toISOString() }); error ? toast.error("Échec") : (setIt({ title: "", kind: "video", media_url: "", poster_url: "", channel_id: "", published_at: "" }), onDone()); };
  const sel = "h-10 rounded-md border border-input bg-background px-2 text-sm";
  return (
    <details className="rounded-2xl border border-border bg-card/40 p-4">
      <summary className="cursor-pointer font-semibold">Gérer les chaînes et contenus (admin)</summary>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        <div className="space-y-2"><h3 className="font-semibold">Nouvelle chaîne</h3>
          <Input placeholder="Nom" value={ch.name} onChange={(e) => setCh({ ...ch, name: e.target.value })} />
          <select className={sel} value={ch.platform} onChange={(e) => setCh({ ...ch, platform: e.target.value })}>{["youtube", "tiktok", "instagram", "twitch", "spotify", "soundcloud", "autre"].map((p) => <option key={p}>{p}</option>)}</select>
          <Input placeholder="Lien de la chaîne" value={ch.url} onChange={(e) => setCh({ ...ch, url: e.target.value })} />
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
  const { user } = useAuth();
  const isAdmin = useIsAdmin();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [channelFilter, setChannelFilter] = useState<string | null>(null);
  const [open, setOpen] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [c, i] = await Promise.all([
      supabase.from("social_channels").select("*").order("position").order("created_at"),
      supabase.from("channel_items").select("*").order("published_at", { ascending: false }).limit(500),
    ]);
    setChannels(c.data ?? []); setItems(i.data ?? []); setLoading(false);
  }, []);
  useEffect(() => { document.title = "Nos chaînes — vidéos, films et musiques | Central 20158"; load(); }, [load]);
  const delItem = async (id: string) => { await supabase.from("channel_items").delete().eq("id", id); setOpen(null); load(); };

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((i) => (!channelFilter || i.channel_id === channelFilter) && (!s || `${i.title} ${i.description ?? ""}`.toLowerCase().includes(s)));
  }, [items, q, channelFilter]);
  const channelName = (id: string | null) => channels.find((c) => c.id === id)?.name;

  return (
    <PageShell>
      <div className="mx-auto mt-28 mb-8 max-w-7xl space-y-8 rounded-3xl border border-border bg-[var(--theme-overlay-strong)] px-4 py-8 text-[var(--theme-fg-on-overlay)] shadow-2xl backdrop-blur-xl md:px-8">
        <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div><h1 className="text-3xl font-black md:text-4xl">Nos chaînes</h1>
            <p className="text-muted-foreground">Vidéos, films et musiques de toutes nos chaînes, au même endroit.</p></div>
          <div className="flex items-center gap-2">
            <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher une vidéo, une musique…" aria-label="Rechercher" className="w-72 pl-9" /></div>
            {!user && <Button asChild variant="outline"><Link to="/connexion"><LogIn className="mr-1 h-4 w-4" />Connexion</Link></Button>}
          </div>
        </header>

        <nav aria-label="Chaînes" className="flex gap-3 overflow-x-auto pb-1">
          <Button variant={channelFilter ? "outline" : "default"} onClick={() => setChannelFilter(null)}>Toutes</Button>
          {channels.map((c) => (
            <Button key={c.id} variant={channelFilter === c.id ? "default" : "outline"} onClick={() => setChannelFilter(c.id)} className="gap-2">
              {c.avatar_url && <img src={c.avatar_url} alt="" className="h-5 w-5 rounded-full object-cover" />}{c.name}<span className="text-xs opacity-70">{c.platform}</span>
            </Button>
          ))}
        </nav>

        {isAdmin && <AdminForms channels={channels} onDone={load} />}

        {loading ? <p className="text-muted-foreground">Chargement…</p> : !filtered.length ? (
          <p className="rounded-2xl border border-border p-8 text-center text-muted-foreground">{items.length ? "Aucun résultat pour cette recherche." : "Les premières vidéos et musiques de nos chaînes arrivent bientôt."}</p>
        ) : (
          <>
            <Row title="Nouveautés" items={filtered.slice(0, 20)} onOpen={setOpen} />
            {KINDS.map((k) => <Row key={k.id} title={k.label} items={filtered.filter((i) => i.kind === k.id)} onOpen={setOpen} />)}
            {!channelFilter && channels.map((c) => <Row key={c.id} title={c.name} items={filtered.filter((i) => i.channel_id === c.id)} onOpen={setOpen} />)}
            <section aria-label="Flux suivi" className="space-y-3">
              <h2 className="text-xl font-bold">Flux suivi</h2>
              <ol className="space-y-2 border-l border-border pl-4">
                {filtered.slice(0, 40).map((i) => (
                  <li key={i.id}><button type="button" onClick={() => setOpen(i)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-muted/40">
                    <time className="w-28 shrink-0 text-xs text-muted-foreground">{fmtDate(i.published_at)}</time>
                    <span className="flex-1 truncate font-medium">{i.title}</span>
                    <span className="text-xs text-muted-foreground">{channelName(i.channel_id) ?? KINDS.find((k) => k.id === i.kind)?.label}</span>
                  </button></li>
                ))}
              </ol>
            </section>
          </>
        )}
      </div>

      {open && (
        <div role="dialog" aria-modal="true" aria-label={open.title} className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto bg-background/85 p-4 backdrop-blur" onClick={() => setOpen(null)}>
          <div className="my-8 w-full max-w-4xl space-y-4 rounded-2xl border border-border bg-card p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold">{open.title}</h2>
                <p className="text-xs text-muted-foreground">{channelName(open.channel_id) ? `${channelName(open.channel_id)} · ` : ""}{fmtDate(open.published_at)}</p></div>
              <div className="flex gap-2">
                {isAdmin && <Button size="icon" variant="outline" aria-label="Supprimer le contenu" onClick={() => delItem(open.id)}><Trash2 /></Button>}
                <Button size="icon" variant="outline" aria-label="Fermer" onClick={() => setOpen(null)}><X /></Button>
              </div>
            </div>
            <CustomPlayer item={open} />
            {open.description && <p className="text-sm text-muted-foreground">{open.description}</p>}
            <Reactions item={open} />
            <Comments item={open} />
          </div>
        </div>
      )}
    </PageShell>
  );
}
