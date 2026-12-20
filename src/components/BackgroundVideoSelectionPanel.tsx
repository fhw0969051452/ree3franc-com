import { useEffect, useState } from "react";
import BackgroundMediaPreview from "@/components/BackgroundMediaPreview";
import { BACKGROUND_SLIDESHOW_EVENT, getConfiguredBackgroundScenes, loadBackgroundSlideshowConfig } from "@/lib/backgroundSlideshowConfig";
import { getSelectedVideoIds, setSelectedVideoIds, VIDEO_SELECTION_EVENT } from "@/lib/backgroundVideoSelection";

const PAGE_SIZE = 8;

export function BackgroundVideoSelectionPanel({ locale, onPlay }: { locale: string; onPlay: () => void }) {
  const [scenes, setScenes] = useState(() => getConfiguredBackgroundScenes());
  const [, setRevision] = useState(0);
  const [page, setPage] = useState(0);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    const sync = () => setScenes(getConfiguredBackgroundScenes());
    const syncSelection = () => setRevision(value => value + 1);
    window.addEventListener(BACKGROUND_SLIDESHOW_EVENT, sync);
    window.addEventListener(VIDEO_SELECTION_EVENT, syncSelection);
    void loadBackgroundSlideshowConfig();
    return () => { window.removeEventListener(BACKGROUND_SLIDESHOW_EVENT, sync); window.removeEventListener(VIDEO_SELECTION_EVENT, syncSelection); };
  }, []);
  const selectedIds = getSelectedVideoIds(locale);
  const selected = scenes.filter(scene => selectedIds === null || selectedIds.includes(scene.id));
  const pages = Math.max(1, Math.ceil(scenes.length / PAGE_SIZE));
  const visiblePage = Math.min(page, pages - 1);
  const choose = (ids: string[]) => {
    if (!ids.length) { setNotice("Gardez au moins une vidéo ou mettez le diaporama vidéo en pause."); return; }
    try { setSelectedVideoIds(locale, ids); onPlay(); setNotice(""); }
    catch { setNotice("Impossible d'enregistrer ce réglage sur cet appareil."); }
  };
  return <section className="mb-4 rounded-2xl border border-white/15 p-3" data-testid="background-video-selection">
    <p className="mb-1 text-xs uppercase tracking-[0.16em]">Choisir les vidéos ({selected.length})</p>
    <p className="mb-3 text-xs opacity-75">La vidéo en cours se termine avant le changement.</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {scenes.slice(visiblePage * PAGE_SIZE, (visiblePage + 1) * PAGE_SIZE).map((scene, index) => {
        const active = selected.some(item => item.id === scene.id);
        return <div key={scene.id} className="nav-theme-chip overflow-hidden rounded-xl p-1 text-xs">
          <BackgroundMediaPreview url={scene.url} poster={scene.poster} />
          <p className="truncate py-1">{scene.label || `Vidéo ${visiblePage * PAGE_SIZE + index + 1}`}</p>
          <button type="button" className="w-full py-1" aria-pressed={active} onClick={() => choose(active ? selected.filter(item => item.id !== scene.id).map(item => item.id) : [...selected.map(item => item.id), scene.id])}>
            {active ? "Retirer" : "Ajouter"}
          </button>
          <button type="button" className="w-full py-1 underline" aria-label={`Afficher ${scene.label || `vidéo ${visiblePage * PAGE_SIZE + index + 1}`} seule`} onClick={() => choose([scene.id])}>Afficher seule</button>
        </div>;
      })}
    </div>
    {notice && <p role="status" className="mt-2 text-xs">{notice}</p>}
    <div className="mt-2 flex items-center justify-between text-xs">
      <button type="button" disabled={visiblePage === 0} onClick={() => setPage(value => value - 1)}>Précédent</button>
      <span>{visiblePage + 1} / {pages}</span>
      <button type="button" disabled={visiblePage >= pages - 1} onClick={() => setPage(value => value + 1)}>Suivant</button>
    </div>
  </section>;
}
