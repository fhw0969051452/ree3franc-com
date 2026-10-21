import { AudioLines, Pause, Play, VolumeX } from "lucide-react";

/** Boutons pause et son toujours visibles sur le lecteur de bande-annonce. */
export function PlayerOverlayControls({ isPlaying, isMuted, onTogglePlay, onToggleMute }: {
  isPlaying: boolean; isMuted: boolean; onTogglePlay: () => void; onToggleMute: () => void;
}) {
  const base = "flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-black/60 text-white backdrop-blur transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white";
  return (
    <div className="absolute bottom-3 left-3 z-30 flex gap-2" data-testid="player-overlay-controls" data-no-glass>
      <button type="button" className={base} onClick={onTogglePlay} aria-label={isPlaying ? "Mettre en pause" : "Lire"} aria-pressed={!isPlaying} title={isPlaying ? "Pause" : "Lecture"} data-testid="player-overlay-pause">
        {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
      </button>
      <button type="button" className={base} onClick={onToggleMute} aria-label={isMuted ? "Activer le son" : "Couper le son"} aria-pressed={isMuted} title={isMuted ? "Activer le son" : "Couper le son"} data-testid="player-overlay-sound">
        {isMuted ? <VolumeX className="h-5 w-5" /> : <AudioLines className="h-5 w-5" />}
      </button>
    </div>
  );
}
