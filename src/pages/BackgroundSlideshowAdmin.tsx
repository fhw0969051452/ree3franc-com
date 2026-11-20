import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowDown, ArrowUp, ChevronsUp, Eye, Film, RotateCcw, Shuffle, ListOrdered, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import {
  BACKGROUND_SLIDESHOW_EVENT,
  HEAVY_VIDEO_BYTES,
  applyManualOrder,
  deleteBackgroundScene,
  getBackgroundMediaUrls,
  getBackgroundSlideshowConfig,
  getConfiguredBackgroundScenes,
  listBackgroundEntries,
  loadBackgroundSlideshowConfig,
  restoreBackgroundScene,
  saveBackgroundSlideshowConfig,
  setBackgroundSceneTheme,
  themeChoices,
  themeLabel,
  uploadBackgroundVideo,
  type BackgroundSlideshowEntry,
} from "@/lib/backgroundSlideshowConfig";

const NEW_THEME = "__new__";
const selectClass = "h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground";

export default function BackgroundSlideshowAdmin() {
  const { user, loading: authLoading } = useAuth();
  const [config, setConfig] = useState(getBackgroundSlideshowConfig);
  const [urls, setUrls] = useState(getBackgroundMediaUrls);
  const [uploadTheme, setUploadTheme] = useState("vaisseau");
  const [customTheme, setCustomTheme] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sync = () => { setConfig(getBackgroundSlideshowConfig()); setUrls(getBackgroundMediaUrls()); };
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
    void loadBackgroundSlideshowConfig(true).then(sync);
    return () => window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
  }, []);

  const entries = useMemo(() => listBackgroundEntries(config, urls), [config, urls]);
  const visible = useMemo(() => entries.filter(entry => !entry.hidden), [entries]);
  const hidden = useMemo(() => entries.filter(entry => entry.hidden), [entries]);
  const ordered = useMemo<BackgroundSlideshowEntry[]>(() => {
    if (config.mode === "manual") return applyManualOrder(visible, config.order);
    const playing = getConfiguredBackgroundScenes();
    const ids = new Set(playing.map(scene => scene.id));
    return [...playing, ...visible.filter(entry => !ids.has(entry.id))];
  }, [config, visible]);
  const themes = themeChoices(config);
  const preview = entries.find(entry => entry.id === previewId);

  if (authLoading) return <PageShell><div className="mx-auto max-w-5xl px-4 py-32 text-center text-muted-foreground">Chargement…</div></PageShell>;
  if (!user || user.role !== "admin") return <Navigate to="/login" replace />;

  const run = async (label: string, action: () => Promise<string | null>, success?: string) => {
    setBusy(label);
    const error = await action();
    setBusy(null);
    if (error) toast.error(error); else if (success) toast.success(success);
    return !error;
  };

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const theme = uploadTheme === NEW_THEME ? customTheme.trim().toLowerCase() : uploadTheme;
    if (!theme) return toast.error("Indiquez le nom du nouveau thème.");
    let added = 0;
    for (const [i, file] of files.entries()) {
      if (file.size > HEAVY_VIDEO_BYTES) toast.warning(`« ${file.name} » est lourde (${Math.round(file.size / 1048576)} Mo) : elle chargera lentement chez les visiteurs.`);
      setBusy(`Envoi ${i + 1}/${files.length} : ${file.name}`);
      const error = await uploadBackgroundVideo(file, theme);
      if (error) toast.error(error); else added += 1;
    }
    setBusy(null);
    if (added) toast.success(added > 1 ? `${added} vidéos ajoutées au diaporama.` : "Vidéo ajoutée au diaporama.");
  };

  const move = (index: number, target: number) => {
    if (target < 0 || target >= ordered.length || target === index) return;
    const ids = ordered.map(entry => entry.id);
    const [id] = ids.splice(index, 1);
    ids.splice(target, 0, id);
    void run("Tri…", () => saveBackgroundSlideshowConfig({ ...config, mode: "manual", order: ids }));
  };

  const setMode = (mode: "auto" | "manual") => run(
    "Mode…",
    () => saveBackgroundSlideshowConfig({ ...config, mode, order: mode === "manual" ? ordered.map(entry => entry.id) : config.order }),
    mode === "manual" ? "Ordre manuel activé." : "Mélange automatique par thème activé.",
  );

  const remove = (entry: BackgroundSlideshowEntry) => {
    const question = entry.source === "upload"
      ? `Supprimer définitivement « ${entry.name} » du diaporama ?`
      : `Retirer « ${entry.name} » du diaporama ? Vous pourrez la remettre plus bas.`;
    if (!window.confirm(question)) return;
    if (previewId === entry.id) setPreviewId(null);
    void run("Suppression…", () => deleteBackgroundScene(entry.id), "Vidéo retirée du diaporama.");
  };

  return (
    <PageShell>
      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-28 text-foreground" data-testid="background-slideshow-admin">
        <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Administration</p>
            <h1 className="text-3xl font-bold">Diaporama de fond</h1>
            <p className="text-sm text-muted-foreground">{visible.length} vidéos en lecture · les changements s’appliquent à tous les visiteurs.</p>
          </div>
          <Button asChild variant="outline" size="sm"><Link to="/admin/sync">Tableau de bord</Link></Button>
        </header>

        <section className="space-y-3 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur" aria-label="Ajouter des vidéos">
          <h2 className="font-semibold">Ajouter des vidéos</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-sm" htmlFor="upload-theme">Thème</label>
            <select id="upload-theme" className={selectClass} value={uploadTheme} onChange={e => setUploadTheme(e.target.value)}>
              {themes.map(theme => <option key={theme} value={theme}>{themeLabel(theme)}</option>)}
              <option value={NEW_THEME}>Nouveau thème…</option>
            </select>
            {uploadTheme === NEW_THEME && (
              <Input className="h-9 w-44" placeholder="Nom du thème" value={customTheme} onChange={e => setCustomTheme(e.target.value)} aria-label="Nom du nouveau thème" />
            )}
            <Button onClick={() => inputRef.current?.click()} disabled={!!busy} data-testid="background-upload">
              <Upload className="mr-2 h-4 w-4" /> Choisir des vidéos
            </Button>
            <input ref={inputRef} type="file" accept="video/mp4,video/webm,video/quicktime" multiple className="hidden" onChange={onFiles} data-testid="background-upload-input" />
          </div>
          <p className="text-xs text-muted-foreground">MP4 conseillé, 150 Mo maximum par vidéo. Au-delà de 40 Mo, compressez-la pour un chargement rapide. Un fichier déjà envoyé est refusé.</p>
          {busy && <p className="text-sm" role="status">{busy}</p>}
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur" aria-label="Ordre de lecture">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto font-semibold">Ordre de lecture</h2>
            <Button size="sm" variant={config.mode === "auto" ? "default" : "outline"} className={cn(config.mode === "auto" && "ring-2 ring-primary")} aria-pressed={config.mode === "auto"} onClick={() => config.mode !== "auto" && setMode("auto")} disabled={!!busy}>
              <Shuffle className="mr-2 h-4 w-4" /> Mélange par thème{config.mode === "auto" ? " ✓" : ""}
            </Button>
            <Button size="sm" variant={config.mode === "manual" ? "default" : "outline"} className={cn(config.mode === "manual" && "ring-2 ring-primary")} aria-pressed={config.mode === "manual"} onClick={() => config.mode !== "manual" && setMode("manual")} disabled={!!busy}>
              <ListOrdered className="mr-2 h-4 w-4" /> Ordre manuel{config.mode === "manual" ? " ✓" : ""}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {config.mode === "auto"
              ? "Mélange automatique : les plus récentes d’abord, thèmes alternés, loups en fin de cycle. L’ordre ci-dessous est celui de cet appareil ; déplacer une vidéo passe en ordre manuel."
              : "Ordre manuel : tous les visiteurs voient les vidéos dans cet ordre, puis le cycle recommence."}
          </p>

          {preview && (
            <div className="overflow-hidden rounded-xl border border-border">
              {preview.url
                ? <video key={preview.id} src={preview.url} poster={preview.poster || undefined} controls autoPlay muted playsInline className="aspect-video w-full bg-background object-contain" />
                : <p className="p-4 text-sm text-muted-foreground">Lien de lecture en préparation…</p>}
            </div>
          )}

          <ol className="space-y-2" data-testid="background-admin-list">
            {ordered.map((entry, index) => (
              <li key={entry.id} className={cn("flex flex-wrap items-center gap-2 rounded-xl border border-border bg-background/60 p-2", previewId === entry.id && "ring-2 ring-primary")} data-scene={entry.id}>
                <div className="flex min-w-0 w-full items-center gap-2 sm:w-auto sm:flex-1">
                  <span className="w-7 text-center text-sm tabular-nums text-muted-foreground">{index + 1}</span>
                  <button type="button" onClick={() => setPreviewId(previewId === entry.id ? null : entry.id)} className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md bg-muted" aria-label={`Aperçu de ${entry.name}`}>
                    {entry.poster ? <img src={entry.poster} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Film className="m-auto h-5 w-5 text-muted-foreground" />}
                    <Eye className="absolute bottom-1 right-1 h-3.5 w-3.5 text-foreground drop-shadow" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium" title={entry.name}>{entry.name}</p>
                    <p className="text-xs text-muted-foreground">{entry.source === "upload" ? "Envoyée depuis cette page" : "Vidéo d’origine"}{entry.added ? ` · ajoutée le ${String(entry.added).replace(/(\d{4})(\d{2})(\d{2})/, "$3/$2/$1")}` : ""}</p>
                  </div>
                </div>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <select className={cn(selectClass, "min-w-0 flex-1 sm:w-40 sm:flex-none")} value={entry.theme} aria-label={`Thème de ${entry.name}`} disabled={!!busy}
                    onChange={e => void run("Thème…", () => setBackgroundSceneTheme(entry.id, e.target.value))}>
                    {[...new Set([...themes, entry.theme])].map(theme => <option key={theme} value={theme}>{themeLabel(theme)}</option>)}
                  </select>
                  <Button size="icon" variant="outline" aria-label="Placer en premier" disabled={!!busy || index === 0} onClick={() => move(index, 0)}><ChevronsUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="outline" aria-label="Monter" disabled={!!busy || index === 0} onClick={() => move(index, index - 1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="outline" aria-label="Descendre" disabled={!!busy || index === ordered.length - 1} onClick={() => move(index, index + 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button size="icon" variant="destructive" aria-label={`Supprimer ${entry.name}`} disabled={!!busy} onClick={() => remove(entry)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {hidden.length > 0 && (
          <section className="space-y-2 rounded-2xl border border-border bg-card/70 p-4 backdrop-blur" aria-label="Vidéos retirées">
            <h2 className="font-semibold">Vidéos d’origine retirées ({hidden.length})</h2>
            <ul className="space-y-2">
              {hidden.map(entry => (
                <li key={entry.id} className="flex items-center gap-2 rounded-xl border border-border bg-background/60 p-2">
                  <img src={entry.poster} alt="" loading="lazy" className="h-10 w-16 rounded object-cover" />
                  <span className="min-w-0 flex-1 truncate text-sm">{entry.name} · {themeLabel(entry.theme)}</span>
                  <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void run("Remise…", () => restoreBackgroundScene(entry.id), "Vidéo remise dans le diaporama.")}>
                    <RotateCcw className="mr-2 h-4 w-4" /> Remettre
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageShell>
  );
}
