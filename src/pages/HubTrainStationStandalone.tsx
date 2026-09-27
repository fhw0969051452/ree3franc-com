import { useEffect, useRef, useState } from "react";
import FerryBackground from "@/components/FerryBackground";
import { HubExperienceOverlay } from "@/components/HubExperienceOverlay";
import FlashStyleHub from "@/components/FlashStyleHub";

type HubMode = "free" | "ferry";

const HubModeSwitch = ({ mode, onChange }: { mode: HubMode; onChange: (m: HubMode) => void }) => (
  <div
    className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[60] flex gap-1.5 px-1.5 py-1.5 rounded-xl"
    style={{ background: "rgba(10,16,24,0.82)", border: "1px solid rgba(96,165,250,0.45)", backdropFilter: "blur(10px)" }}
    data-testid="hub-mode-switch"
  >
    {([
      { id: "free" as HubMode, label: "Navigation libre" },
      { id: "ferry" as HubMode, label: "Quai Littoral" },
    ]).map((option) => (
      <button
        key={option.id}
        type="button"
        onClick={() => onChange(option.id)}
        data-testid={`hub-mode-${option.id}`}
        aria-pressed={mode === option.id}
        className="px-2.5 py-1 rounded-lg text-[9px] uppercase tracking-[0.12em] transition-colors"
        style={{
          fontFamily: "Orbitron, sans-serif",
          color: mode === option.id ? "#fbbf24" : "rgba(226,232,240,0.7)",
          border: `1px solid ${mode === option.id ? "rgba(251,191,36,0.75)" : "rgba(148,163,184,0.28)"}`,
          background: mode === option.id ? "rgba(251,191,36,0.12)" : "transparent",
        }}
      >
        {option.label}
      </button>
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
      className="min-h-screen relative overflow-hidden"
      style={{ background: "linear-gradient(180deg, #87CEEB 0%, #4a7aae 100%)" }}
      data-testid="hub-train-station-standalone-page"
      data-hub-mode={mode}
      data-hub-unified="true"
    >
      <HubModeSwitch mode={mode} onChange={setMode} />
      <FerryBackground />
      <HubExperienceOverlay />
      <div className="relative z-0 min-h-screen" aria-hidden="true" />
      <FlashStyleHub />
    </main>
  );
}
