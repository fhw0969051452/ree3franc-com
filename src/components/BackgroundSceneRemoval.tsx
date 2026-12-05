import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import BackgroundMediaPreview from "./BackgroundMediaPreview";
import { BACKGROUND_SLIDESHOW_EVENT, getBackgroundSlideshowConfig, getBackgroundMediaUrls, listBackgroundEntries, loadBackgroundSlideshowConfig, permanentlyDeleteBackgroundScene, themeLabel, type BackgroundSlideshowEntry } from "@/lib/backgroundSlideshowConfig";

export default function BackgroundSceneRemoval() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<BackgroundSlideshowEntry[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const authorized = user?.role === "admin";
  useEffect(() => {
    const sync = () => setEntries(listBackgroundEntries(getBackgroundSlideshowConfig(), getBackgroundMediaUrls()));
    sync();
    void loadBackgroundSlideshowConfig(true).then(sync);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
    return () => window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
  }, [authorized]);
  const remove = async (entry: BackgroundSlideshowEntry) => {
    if (!window.confirm(`Retirer définitivement cette vidéo du diaporama pour tous les visiteurs ? Elle ne sera plus proposée dans la liste. Cette action est irréversible depuis les panneaux.`)) return;
    setBusy(entry.id);
    try {
      const error = await permanentlyDeleteBackgroundScene(entry.id);
      if (error) toast.error(error); else toast.success("Vidéo retirée définitivement du diaporama.");
    } catch { toast.error("Retrait non enregistré. Réessayez."); }
    finally { setBusy(null); }
  };
  return <section className="mt-6 space-y-3 border-t border-border pt-4" data-testid={authorized ? "private-background-removal" : "background-scenes-gallery"}>
    <h3 className="text-sm font-bold text-foreground">Vidéos du diaporama ({entries.length})</h3>
    <div className="flex gap-3 overflow-x-auto pb-3">
      {entries.map((entry, index) => <article key={entry.id} className="w-40 shrink-0 overflow-hidden rounded-lg border border-border bg-card text-card-foreground" data-scene={entry.id}>
        <BackgroundMediaPreview url={entry.url} poster={entry.poster} />
        <div className="flex items-center gap-2 p-2">
          <span className="min-w-0 flex-1 text-xs">Vidéo {index + 1}<br />{themeLabel(entry.theme)}</span>
          {authorized && <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Retirer définitivement la vidéo ${index + 1}`} title="Retirer définitivement" disabled={busy !== null} onClick={() => void remove(entry)}><Trash2 className="h-4 w-4" /></Button>}
        </div>
      </article>)}
    </div>
  </section>;
}