import { useEffect, useRef, useState } from "react";
import FerryBackground from "@/components/FerryBackground";
import { HubExperienceOverlay } from "@/components/HubExperienceOverlay";
import { Button } from "@/components/ui/button";
import { ErrorBoundary } from "react-error-boundary";

type HubMode = "free" | "ferry";

const HubModeSwitch = ({ mode, onChange }: { mode: HubMode; onChange: (m: HubMode) => void }) => (
  <div
    className="hub-theme-excluded fixed bottom-12 left-1/2 z-[60] flex -translate-x-1/2 gap-1.5 rounded-xl border border-primary/35 bg-background/80 px-1.5 py-1.5 backdrop-blur-md"
    data-theme-exclude="true"
    data-testid="hub-mode-switch"
  >
    {([
      { id: "free" as HubMode, label: "Navigation libre" },
      { id: "ferry" as HubMode, label: "Quai Littoral" },
    ]).map((option) => (
      <Button
        key={option.id}
        type="button"
        onClick={() => onChange(option.id)}
        data-testid={`hub-mode-${option.id}`}
        aria-pressed={mode === option.id}
        variant="ghost"
        size="sm"
        className={`h-7 rounded-lg border px-2.5 py-1 font-display text-[9px] uppercase tracking-[0.12em] transition-colors ${mode === option.id ? "border-primary/70 bg-primary/15 text-primary" : "border-border/50 bg-transparent text-muted-foreground"}`}
      >
        {option.label}
      </Button>
    ))}
  </div>
);

/**
 * Hub unifié : une seule scène 3D (monde maritime + ville/gare répliquée à l'intérieur).
 * Les deux anciens "hubs" ne sont plus deux mondes séparés : le sélecteur ne fait
 * que déplacer la caméra dans le même modèle 3D, sans démonter ni recharger la scène.
 */
export default function HubTrainStationStandalone() {
  const [mode, setMode] = useState<HubMode>("free");
  const initialViewApplied = useRef(false);

  useEffect(() => {
    if (!initialViewApplied.current) {
      initialViewApplied.current = true;
      return;
    }
    let cancelled = false;
    const applyView = (attempt = 0) => {
      if (cancelled) return;
      const goPark = (window as unknown as Record<string, undefined | (() => void)>).setFerryParkView;
      const goSea = (window as unknown as Record<string, undefined | (() => void)>).setFerrySeaView;
      const target = mode === "ferry" ? goSea : goPark;
      if (typeof target === "function") {
        target();
        return;
      }
      if (attempt < 40) window.setTimeout(() => applyView(attempt + 1), 250);
    };
    applyView();
    return () => {
      cancelled = true;
    };
  }, [mode]);

  return (
    <main
      className="hub-theme-excluded relative min-h-screen overflow-hidden bg-background"
      data-theme-exclude="true"
      data-testid="hub-train-station-standalone-page"
      data-hub-mode={mode}
      data-hub-unified="true"
    >
      <HubModeSwitch mode={mode} onChange={setMode} />
      <ErrorBoundary
        fallbackRender={() => (
          <div className="fixed inset-0 flex items-center justify-center bg-background text-foreground" role="alert">
            <Button onClick={() => window.location.reload()}>Relancer le Hub</Button>
          </div>
        )}
        onError={() => window.setTimeout(() => window.location.reload(), 1200)}
      >
        <FerryBackground />
      </ErrorBoundary>
      <HubExperienceOverlay />
    </main>
  );
}
