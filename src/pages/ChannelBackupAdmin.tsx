import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { channelBackupAdmin } from "@/lib/channelBackupAdmin";
import { useChannelData } from "@/lib/channelData";

const client = channelBackupAdmin;
const selectClass = "h-10 rounded-md border border-input bg-background px-2 text-sm";

export default function ChannelBackupAdmin() {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [channel, setChannel] = useState({ name: "", url: "", avatar_url: "", platform: "youtube", audience: "owned", content_kind: "video", import_enabled: true });
  const [item, setItem] = useState({ title: "", media_url: "", poster_url: "", channel_id: "", kind: "video", short: false, published_at: "" });
  const { channels, items, error, reload } = useChannelData();

  useEffect(() => {
    if (!client) { setChecking(false); return; }
    let active = true;
    const check = async () => {
      const { data: session, error: sessionError } = await client.auth.getSession();
      if (!active) return;
      if (sessionError) { setMessage(sessionError.message); setChecking(false); return; }
      if (!session.session) { setAuthorized(false); setChecking(false); return; }
      const { data, error: adminError } = await client.rpc("backup_is_channel_admin");
      if (!active) return;
      setAuthorized(data === true && !adminError);
      setMessage(adminError ? adminError.message : data === true ? "" : "Ce compte ne possède pas les droits d'administration des chaînes.");
      setChecking(false);
    };
    void check();
    const { data: listener } = client.auth.onAuthStateChange(() => { setTimeout(() => { void check(); }, 0); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    const { error: authError } = await client.auth.signInWithPassword({ email, password });
    setPassword("");
    if (authError) setMessage(authError.message);
    setBusy(false);
  };
  const mutate = async (action: string, data: object, success: string) => {
    if (!client) return false;
    setBusy(true);
    const { error: writeError } = await client.rpc("backup_manage_channels", { action, data });
    if (writeError) setMessage(`Modification impossible : ${writeError.message}`);
    else { setMessage(success); await reload(); }
    setBusy(false);
    return !writeError;
  };

  return <PageShell><Helmet><title>Administration des chaînes</title><meta name="robots" content="noindex,nofollow" /></Helmet>
    <main className="site-mode-pearl-panel glass3d-panel mx-auto mb-8 mt-28 max-w-5xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Administration des chaînes · Supabase de secours</h1>
      {!client && <p role="alert">La clé publique du projet de secours n'est pas configurée.</p>}
      {checking ? <p>Vérification des droits…</p> : client && !authorized && <form className="max-w-md space-y-3" onSubmit={signIn}>
        <p>Connexion avec un compte administrateur du projet Supabase de secours.</p>
        <Input type="email" autoComplete="username" aria-label="Adresse e-mail" required value={email} onChange={event => setEmail(event.target.value)} />
        <Input type="password" autoComplete="current-password" aria-label="Mot de passe" required value={password} onChange={event => setPassword(event.target.value)} />
        <Button type="submit" disabled={busy}>Se connecter</Button>
        <Button type="button" variant="outline" onClick={() => { void client.auth.signOut(); }}>Changer de compte</Button>
      </form>}
      {message && <p role="status">{message}</p>}
      {authorized && <>
        <Button variant="outline" onClick={() => { void client?.auth.signOut(); }}>Se déconnecter</Button>
        <Button disabled={busy} onClick={() => void mutate("queue_refresh", {}, "Synchronisation demandée : elle sera lancée lors du prochain passage automatique.")}>Demander une synchronisation</Button>
        {error && <p role="alert">Lecture des chaînes impossible ; réessayez avant de modifier les contenus.</p>}
        <div className="grid gap-6 md:grid-cols-2">
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); void mutate("add_channel", channel, "Chaîne ajoutée.").then(ok => { if (ok) setChannel({ name: "", url: "", avatar_url: "", platform: "youtube", audience: "owned", content_kind: "video", import_enabled: true }); }); }}>
            <h2 className="font-bold">Ajouter une chaîne</h2>
            <Input required aria-label="Nom de la chaîne" placeholder="Nom" value={channel.name} onChange={event => setChannel({ ...channel, name: event.target.value })} />
            <Input required type="url" aria-label="Lien de la chaîne" placeholder="Lien de la chaîne" value={channel.url} onChange={event => setChannel({ ...channel, url: event.target.value })} />
            <Input type="url" aria-label="Lien de l'avatar" placeholder="Lien de l'avatar (facultatif)" value={channel.avatar_url} onChange={event => setChannel({ ...channel, avatar_url: event.target.value })} />
            <select className={selectClass} aria-label="Plateforme" value={channel.platform} onChange={event => setChannel({ ...channel, platform: event.target.value })}>{["youtube", "tiktok", "instagram", "twitch", "spotify", "soundcloud", "autre"].map(value => <option key={value}>{value}</option>)}</select>
            <select className={selectClass} aria-label="Destination" value={channel.audience} onChange={event => setChannel({ ...channel, audience: event.target.value })}><option value="owned">Nos chaînes</option><option value="discovery">Découvertes</option></select>
            <select className={selectClass} aria-label="Type de chaîne" value={channel.content_kind} onChange={event => setChannel({ ...channel, content_kind: event.target.value })}><option value="video">Vidéos</option><option value="film">Films</option><option value="music">Musiques</option></select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={channel.import_enabled} onChange={event => setChannel({ ...channel, import_enabled: event.target.checked })} />Importer automatiquement depuis YouTube</label>
            <Button disabled={busy}>Ajouter</Button>
          </form>
          <form className="space-y-3" onSubmit={event => { event.preventDefault(); void mutate("add_item", item, "Publication ajoutée.").then(ok => { if (ok) setItem({ title: "", media_url: "", poster_url: "", channel_id: "", kind: "video", short: false, published_at: "" }); }); }}>
            <h2 className="font-bold">Ajouter une publication</h2>
            <Input required aria-label="Titre" placeholder="Titre" value={item.title} onChange={event => setItem({ ...item, title: event.target.value })} />
            <Input required type="url" aria-label="Lien du contenu" placeholder="Lien du contenu" value={item.media_url} onChange={event => setItem({ ...item, media_url: event.target.value })} />
            <Input type="url" aria-label="Lien de l'affiche" placeholder="Lien de l'affiche (facultatif)" value={item.poster_url} onChange={event => setItem({ ...item, poster_url: event.target.value })} />
            <select className={selectClass} aria-label="Chaîne" value={item.channel_id} onChange={event => setItem({ ...item, channel_id: event.target.value })}><option value="">Sans chaîne</option>{channels.map(value => <option key={value.id} value={value.id}>{value.name}</option>)}</select>
            <select className={selectClass} aria-label="Type de publication" value={item.kind} onChange={event => setItem({ ...item, kind: event.target.value })}><option value="video">Vidéo</option><option value="film">Film</option><option value="music">Musique</option></select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={item.short} onChange={event => setItem({ ...item, short: event.target.checked })} />Short</label>
            <Input type="date" aria-label="Date de publication" value={item.published_at} onChange={event => setItem({ ...item, published_at: event.target.value })} />
            <Button disabled={busy}>Ajouter</Button>
          </form>
        </div>
        <section className="space-y-2"><h2 className="font-bold">Publications</h2>
          {items.map(value => <div key={value.id} className="flex flex-wrap items-center justify-between gap-2">
            <span>{value.title}</span><Button variant="outline" disabled={busy} onClick={() => {
              if (window.confirm(`Supprimer « ${value.title} » ?`)) void mutate("delete_item", { id: value.id }, "Publication supprimée.");
            }}>Supprimer</Button>
          </div>)}
        </section>
      </>}
    </main></PageShell>;
}
