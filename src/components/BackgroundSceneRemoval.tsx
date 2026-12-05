import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import MediaThumbnail from "./MediaThumbnail";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { BACKGROUND_SLIDESHOW_EVENT, getBackgroundSlideshowConfig, getBackgroundMediaUrls, listBackgroundEntries, loadBackgroundSlideshowConfig, permanentlyDeleteBackgroundScene, permanentlyDeleteBackgroundMedia, themeLabel, type BackgroundSlideshowEntry } from "@/lib/backgroundSlideshowConfig";
import { BANNER_MEDIA_EVENT, getBannerMediaState, loadBannerMedia, removeBannerMedia, resolveBannerMediaUrl } from "@/lib/footerBannerMedia";
import type { BackgroundVideoOption } from "@/lib/backgroundVideos";

type MediaRow = { key: string; id: string; name: string; kind: "video" | "image"; group: "scene" | "background" | "banner"; url?: string; poster?: string };
const PAGE_SIZE = 12;

export default function BackgroundSceneRemoval({ backgrounds = [] }: { backgrounds?: BackgroundVideoOption[] }) {
  const { user } = useAuth();
  const authorized = user?.role === "admin";
  const [entries, setEntries] = useState<BackgroundSlideshowEntry[]>([]);
  const [banner, setBanner] = useState(getBannerMediaState);
  const [bannerUrls, setBannerUrls] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  useEffect(() => {
    const sync = () => setEntries(listBackgroundEntries(getBackgroundSlideshowConfig(), getBackgroundMediaUrls()));
    const syncBanner = () => setBanner(getBannerMediaState());
    sync();
    void loadBackgroundSlideshowConfig(true).then(sync);
    void loadBannerMedia().then(syncBanner);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
    window.addEventListener(BANNER_MEDIA_EVENT, syncBanner);
    return () => { window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, sync); window.removeEventListener(BANNER_MEDIA_EVENT, syncBanner); };
  }, []);
  const rows = useMemo(() => {
    const scenes: MediaRow[] = [...entries].sort((a, b) => (b.added ?? 0) - (a.added ?? 0)).map((entry, index) => ({ key: `scene:${entry.id}`, id: entry.id, name: `Vidéo ${index + 1} · ${themeLabel(entry.theme)}`, kind: "video", group: "scene", url: entry.url, poster: entry.poster }));
    const seen = new Set(scenes.map(row => row.url).filter(Boolean));
    const others: MediaRow[] = backgrounds.filter(item => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    }).map(item => ({ key: `background:${item.id}`, id: item.id, name: item.label, kind: item.mediaType === "image" ? "image" : "video", group: "background", url: item.url }));
    const banners: MediaRow[] = banner.items.map(item => ({ key: `banner:${item.id}`, id: item.id, name: item.name, kind: item.kind, group: "banner", url: item.url || bannerUrls[item.id] }));
    return [...scenes, ...others, ...banners];
  }, [entries, backgrounds, banner.items, bannerUrls]);
  const filtered = rows.filter(row => `${row.name} ${row.id} ${row.kind === "image" ? "image" : "vidéo"} ${row.group === "banner" ? "bannière" : "fond"}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const visibleBannerIds = visible.filter(row => row.group === "banner" && !row.url).map(row => row.id).join(",");
  useEffect(() => {
    let alive = true;
    const ids = visibleBannerIds.split(",");
    void Promise.all(banner.items.filter(item => ids.includes(item.id)).map(async item => ({ id: item.id, url: await resolveBannerMediaUrl(item) }))).then(results => {
      if (!alive) return;
      setBannerUrls(previous => ({ ...previous, ...Object.fromEntries(results.filter(item => item.url).map(item => [item.id, item.url])) }));
    });
    return () => { alive = false; };
  }, [visibleBannerIds, banner.items]);
  const chosen = rows.filter(row => selected.has(row.key));
  const toggle = (key: string, checked: boolean) => setSelected(previous => { const next = new Set(previous); if (checked) next.add(key); else next.delete(key); return next; });
  const remove = async () => {
    if (!authorized || !chosen.length || busy) return;
    if (!window.confirm(`Retirer définitivement les ${chosen.length} médias sélectionnés pour tous les visiteurs ? Cette action est irréversible depuis les panneaux.`)) return;
    setBusy(true);
    const removed = new Set<string>();
    try {
      for (const row of chosen) {
        const error = row.group === "scene" ? await permanentlyDeleteBackgroundScene(row.id)
          : row.group === "banner" ? (await removeBannerMedia(row.id)).message
          : row.url ? await permanentlyDeleteBackgroundMedia(row.url) : "Adresse du média indisponible.";
        if (error) { toast.error(error); break; }
        removed.add(row.key);
      }
      setSelected(previous => new Set([...previous].filter(key => !removed.has(key))));
      if (removed.size) toast.success(`${removed.size} média(s) retiré(s).`);
    } catch { toast.error("Retrait non enregistré. Réessayez."); }
    finally { setBusy(false); }
  };
  return <section className="mb-4 space-y-3 border-b border-border pb-4" data-testid={authorized ? "private-background-removal" : "background-scenes-gallery"}>
    <h3 className="text-sm font-bold text-foreground">Vidéos et images · fonds et bannière ({rows.length})</h3>
    <Input value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} placeholder="Rechercher un média" aria-label="Rechercher un média" />
    {authorized ? <div className="flex flex-wrap items-center gap-2">
      <Button variant="ghost" size="sm" disabled={busy || !visible.length} onClick={() => setSelected(previous => new Set([...previous, ...visible.map(row => row.key)]))}>Cocher cette page</Button>
      <Button variant="ghost" size="sm" disabled={busy || !selected.size} onClick={() => setSelected(new Set())}>Décocher</Button>
      <Button variant="destructive" size="sm" disabled={busy || !chosen.length} onClick={() => void remove()} data-testid="remove-selected-media"><Trash2 className="h-4 w-4" />{busy ? "Retrait…" : `Retirer la sélection (${chosen.length})`}</Button>
    </div> : <p className="text-xs text-muted-foreground" data-testid="admin-removal-hint">
      Retirer définitivement une vidéo ou une image est réservé aux administrateurs. <Link className="font-semibold underline" to="/connexion" data-testid="admin-removal-signin">Se connecter en administrateur</Link>
    </p>}
    <ul className="media-removal-list max-h-80 overflow-y-auto overscroll-contain" data-testid="media-removal-list">
      {visible.map(row => <li key={row.key} data-scene={row.id} className="flex min-h-16 items-center gap-3 border-b border-border py-2">
        {authorized && <Checkbox data-no-glass aria-label={`Sélectionner ${row.name}`} checked={selected.has(row.key)} disabled={busy} onCheckedChange={checked => toggle(row.key, checked === true)} />}
        <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
          <MediaThumbnail url={row.url} poster={row.poster} image={row.kind === "image"} />
        </div>
        <div className="min-w-0 flex-1"><p className="break-words text-xs font-semibold">{row.name}</p><p className="text-xs text-muted-foreground">{row.group === "banner" ? "Bannière flottante" : row.group === "scene" ? "Diaporama vidéo" : "Fond du site"} · {row.kind === "image" ? "Image" : "Vidéo"}</p></div>
      </li>)}
    </ul>
    {!filtered.length && <p className="text-xs text-muted-foreground">Aucun média.</p>}
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon" aria-label="Page précédente des médias" disabled={currentPage === 0 || busy} onClick={() => setPage(currentPage - 1)}><ChevronLeft className="h-4 w-4" /></Button>
      <span className="text-xs tabular-nums">{currentPage + 1} / {pages} · {filtered.length} médias</span>
      <Button variant="ghost" size="icon" aria-label="Page suivante des médias" disabled={currentPage + 1 >= pages || busy} onClick={() => setPage(currentPage + 1)}><ChevronRight className="h-4 w-4" /></Button>
    </div>
  </section>;
}
