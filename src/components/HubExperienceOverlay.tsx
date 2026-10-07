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
    <div ref={canvasWrapRef} className="pointer-events-none fixed inset-x-0 bottom-1.5 z-40 flex flex-col items-center gap-2 px-4">
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-2.5 py-1.5 backdrop-blur-xl">
        <Button size="icon" variant="glass" className="h-9 w-9 rounded-full" onClick={takePhoto} aria-label="Photo" title="Photo" data-testid="hub-photo-mode-button">
          <Camera className="h-4 w-4" />
        </Button>
        {cinemaTrailerId && (
          <Button size="icon" variant="glass" className="h-9 w-9 rounded-full" onClick={() => setCinemaOpen(true)} aria-label="Cinéma" title="Cinéma" data-testid="hub-cinema-room-button">
            <Clapperboard className="h-4 w-4" />
          </Button>
        )}
        <div className="flex items-center gap-0.5 rounded-full bg-muted/40 px-1.5 py-0.5">
          {AMBIENT_ZONES.map((z) => (
            <Button
              key={z.id}
              type="button"
              onClick={() => setZone(z.id)}
              size="icon"
              variant="ghost"
              aria-label={z.label.replace(/^[^\w]+/, "")}
              title={z.label.replace(/^[^\w]+/, "")}
              className={`h-8 w-8 rounded-full text-base leading-none ${zone === z.id ? "bg-primary/20 text-primary" : "opacity-60"}`}
              data-testid={`hub-ambient-zone-${z.id}`}
            >
              {z.label.match(/^\S+/)?.[0] ?? z.label}
            </Button>
          ))}
        </div>
        <a
          href={`/magasin?product=${SHOWCASE_PRODUCT.id}`}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-muted/40 text-foreground hover:bg-muted/60"
          data-testid="hub-product-showcase-link"
          aria-label="Magasin"
          title="Magasin"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}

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
