import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Film, ImageIcon, Moon, Pause, Play, Plus, RotateCcw, Sun, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BANNER_MEDIA_EVENT,
  DEFAULT_BANNER_MEDIA,
  addBannerFile,
  getBannerMediaState,
  loadBannerMedia,
  removeBannerMedia,
  resolveBannerMediaUrl,
  setBannerPlaying,
  setBannerMediaIndex,
  setBannerMediaShared,
  stepBannerMedia,
  type SaveResult,
} from "@/lib/footerBannerMedia";
import { SITE_THEME_EVENT, getSiteTheme, saveSiteTheme } from "@/lib/siteAppearance";

import { MediaPreferenceControls } from '@/components/MediaPreferenceControls';
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import BackgroundMediaPreview from "./BackgroundMediaPreview";

const chip = "nav-theme-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.65rem] uppercase tracking-[0.12em]";

function SiteThemeOptions({ onNote }: { onNote: (m: string | null) => void }) {
  const [theme, setTheme] = useState(getSiteTheme);
  useEffect(() => {
    const sync = () => setTheme(getSiteTheme());
    window.addEventListener(SITE_THEME_EVENT, sync);
    return () => window.removeEventListener(SITE_THEME_EVENT, sync);
  }, []);
  const save = async (p: Parameters<typeof saveSiteTheme>[0]) => onNote(await saveSiteTheme(p));
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 p-3" data-testid="site-theme-options">
      <p className="mr-auto text-xs uppercase tracking-[0.16em]">Apparence du site</p>
      <button type="button" className={cn(chip, theme.mode === "night" && "ring-1 ring-emerald-400")} onClick={() => save({ mode: "night" })}><Moon className="h-3.5 w-3.5" /> Nuit</button>
      <button type="button" className={cn(chip, theme.mode === "day" && "ring-1 ring-emerald-400")} onClick={() => save({ mode: "day" })}><Sun className="h-3.5 w-3.5" /> Jour</button>
      <label className={chip}>Fond
        <input type="color" value={theme.background ?? (theme.mode === "day" ? "#eef2f0" : "#08110d")} onChange={(e) => save({ background: e.target.value })} className="h-5 w-7 cursor-pointer bg-transparent" />
      </label>
      <label className={chip}>Textes
        <input type="color" value={theme.text ?? (theme.mode === "day" ? "#0f1a14" : "#f0f8f4")} onChange={(e) => save({ text: e.target.value })} className="h-5 w-7 cursor-pointer bg-transparent" />
      </label>
      <button type="button" className={chip} onClick={() => save({ background: null, text: null })}><RotateCcw className="h-3.5 w-3.5" /> Par défaut</button>
    </div>
  );
}

export default function BannerMediaManager() {
  const [state, setState] = useState(getBannerMediaState);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<SaveResult>({ message: null, localOnly: false });
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    void Promise.all(state.items.map(async item => [item.id, await resolveBannerMediaUrl(item)] as const)).then(values => {
      if (alive) setUrls(Object.fromEntries(values.filter((entry): entry is readonly [string, string] => typeof entry[1] === "string")));
    });
    return () => { alive = false; };
  }, [state.items]);

  useEffect(() => {
    const sync = () => setState(getBannerMediaState());
    window.addEventListener(BANNER_MEDIA_EVENT, sync);
    void loadBannerMedia();
    return () => window.removeEventListener(BANNER_MEDIA_EVENT, sync);
  }, []);

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => /^(image|video)\//.test(f.type));
    e.target.value = "";
    setBusy(true);
    for (const f of files) {
      const result = await addBannerFile(f);
      setNote(result);
      if (result.message && !result.localOnly) break;
    }
    setBusy(false);
  };

  const move = async (i: number, d: number) => {
    const items = [...state.items];
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    setNote(await setBannerMediaShared({ items }));
  };

  const hasDefault = state.items.some((m) => m.id === DEFAULT_BANNER_MEDIA.id);

  return (
    <>
      {isAdmin && (
        <Link to="/admin/diaporama" className={cn(chip, "mb-3")} data-testid="background-admin-link">
          <Film className="h-3.5 w-3.5" /> Gérer le diaporama de fond
        </Link>
      )}
      <SiteThemeOptions onNote={(m) => setNote({ message: m, localOnly: false })} />
      <MediaPreferenceControls mediaId={state.items[state.index]?.id} image={state.items[state.index]?.kind === "image" && Boolean(state.items[state.index]?.url || state.items[state.index]?.path)} />
      <div className="mb-4 rounded-2xl border border-white/15 p-3" data-testid="banner-media-manager">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <p className="mr-auto text-xs uppercase tracking-[0.16em]">Vidéos et images de la bannière ({state.items.length})</p>
          <Button variant="ghost" size="icon" onClick={() => setBannerPlaying(!state.playing)} aria-label={state.playing ? "Mettre la bannière en pause" : "Reprendre la bannière"} title={state.playing ? "Pause" : "Reprendre"}>{state.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
          <button type="button" className={chip} onClick={() => stepBannerMedia(-1)} aria-label="Précédent"><ChevronLeft className="h-3.5 w-3.5" /></button>
          <button type="button" className={chip} onClick={() => stepBannerMedia(1)} aria-label="Suivant"><ChevronRight className="h-3.5 w-3.5" /></button>
          <button type="button" className={cn(chip, state.auto && "ring-1 ring-emerald-400")} onClick={async () => setNote(await setBannerMediaShared({ auto: !state.auto }))} aria-pressed={state.auto}>
            {state.auto ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {state.auto ? "Défilement auto" : "Manuel"}
          </button>
          <button type="button" className={chip} onClick={() => inputRef.current?.click()} disabled={busy} data-testid="banner-media-add">
            <Plus className="h-3.5 w-3.5" /> {busy ? "Envoi…" : "Ajouter"}
          </button>
          {!hasDefault && (
            <button type="button" className={chip} onClick={async () => setNote(await setBannerMediaShared({ items: [DEFAULT_BANNER_MEDIA, ...state.items] }))}>
              <RotateCcw className="h-3.5 w-3.5" /> Fond neutre
            </button>
          )}
          <input ref={inputRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={onFiles} data-testid="banner-media-input" />
        </div>
        <p className="mb-2 text-[0.65rem] opacity-80">Les médias publiés sont les mêmes pour tous les visiteurs. Sans droit administrateur, vos changements restent sur votre appareil.</p>
        {note.message && (
          <p className={cn("mb-2 text-xs", note.localOnly ? "opacity-90" : "text-red-300")} role={note.localOnly ? "status" : "alert"}>
            {note.message}
          </p>
        )}
        {state.items.length === 0 && <p className="text-xs opacity-80">Aucun média : la bannière affiche un fond neutre.</p>}
        <ul className="flex gap-3 overflow-x-auto pb-3">
          {state.items.map((m, i) => (
            <li key={m.id} className={cn("flex w-44 shrink-0 flex-wrap items-center gap-2 rounded-lg border border-border p-2", i === state.index && "ring-1 ring-primary")}>
              <div className="w-full"><BackgroundMediaPreview url={urls[m.id] ?? m.url ?? ""} image={m.kind === "image"} /></div>
              <span className="w-5 text-center text-[0.65rem] tabular-nums">{i + 1}</span>
              {m.kind === "video" ? <Film className="h-4 w-4 shrink-0" /> : <ImageIcon className="h-4 w-4 shrink-0" />}
              <button type="button" className="min-w-0 flex-1 truncate text-left text-xs" onClick={() => setBannerMediaIndex(i)} title="Afficher maintenant">{m.name}</button>
              <button type="button" className={chip} onClick={() => move(i, -1)} aria-label="Monter"><ArrowUp className="h-3 w-3" /></button>
              <button type="button" className={chip} onClick={() => move(i, 1)} aria-label="Descendre"><ArrowDown className="h-3 w-3" /></button>
              {isAdmin && <Button variant="ghost" size="icon" title="Retirer définitivement" aria-label="Retirer définitivement de la bannière" onClick={async () => { if (window.confirm("Retirer définitivement ce média de la bannière pour tous les visiteurs ?")) setNote(await removeBannerMedia(m.id)); }}><Trash2 className="h-3 w-3" /></Button>}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
