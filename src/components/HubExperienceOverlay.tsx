import { useRef, useState } from "react";
import { Camera, Clapperboard, Music3, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { toast } from "sonner";

const AMBIENT_ZONES = [
  { id: "plage", label: "🏖️ Plage" },
  { id: "pont", label: "🚢 Pont" },
  { id: "large", label: "🌊 Le large" },
] as const;

const SHOWCASE_PRODUCT = { id: "am-001", name: "Collection du moment" };

/**
 * Surcouche UI (hors scène 3D) ajoutant : mode photo, salle de cinéma
 * virtuelle, sélecteur d'ambiance sonore et vitrine boutique dans le Hub —
 * sans toucher au moteur Three.js existant.
 */
export function HubExperienceOverlay({ cinemaTrailerId }: { cinemaTrailerId?: string }) {
  const [cinemaOpen, setCinemaOpen] = useState(false);
  const [zone, setZone] = useState<(typeof AMBIENT_ZONES)[number]["id"]>("plage");
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const takePhoto = () => {
    const canvas = document.querySelector<HTMLCanvasElement>("canvas");
    if (!canvas) return toast.error("Capture indisponible", { description: "Scène 3D non prête." });
    try {
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = url;
      link.download = `Central 20158-hub-${Date.now()}.png`;
      link.click();
      toast.success("Photo enregistrée !");
    } catch {
      toast.error("Capture impossible sur cet appareil.");
    }
  };

  return (
    <div ref={canvasWrapRef} className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center gap-2 px-4">
      <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-2 backdrop-blur-xl">
        <Button size="sm" variant="glass" className="rounded-full" onClick={takePhoto} data-testid="hub-photo-mode-button">
          <Camera className="mr-1 h-4 w-4" /> Photo
        </Button>
        {cinemaTrailerId && (
          <Button size="sm" variant="glass" className="rounded-full" onClick={() => setCinemaOpen(true)} data-testid="hub-cinema-room-button">
            <Clapperboard className="mr-1 h-4 w-4" /> Cinéma
          </Button>
        )}
        <div className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-1">
          <Music3 className="h-4 w-4 opacity-70" />
          {AMBIENT_ZONES.map((z) => (
            <button
              key={z.id}
              type="button"
              onClick={() => setZone(z.id)}
              className={`rounded-full px-2 py-0.5 text-xs ${zone === z.id ? "bg-primary text-primary-foreground" : "opacity-60"}`}
              data-testid={`hub-ambient-zone-${z.id}`}
            >
              {z.label}
            </button>
          ))}
        </div>
        <a
          href={`/magasin?product=${SHOWCASE_PRODUCT.id}`}
          className="flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-xs hover:bg-white/10"
          data-testid="hub-product-showcase-link"
        >
          <ShoppingBag className="h-3.5 w-3.5" /> Vitrine
        </a>
      </div>

      {cinemaOpen && cinemaTrailerId && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-black">
            <button
              type="button"
              onClick={() => setCinemaOpen(false)}
              className="absolute right-2 top-2 z-10 rounded-full bg-black/60 p-2 text-white"
              aria-label="Fermer la salle de cinéma"
            >
              <X className="h-4 w-4" />
            </button>
            <YouTubeEmbed videoId={cinemaTrailerId} autoplay title="Salle de cinéma virtuelle" />
          </div>
        </div>
      )}
    </div>
  );
}
