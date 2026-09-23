import { useEffect, useState } from "react";
import FerryBackground from "@/components/FerryBackground";

type HubMode = "free" | "ferry";

const HubModeSwitch = ({ mode, onChange }: { mode: HubMode; onChange: (m: HubMode) => void }) => (
  <div
    className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] flex gap-2 px-2 py-2 rounded-full"
    style={{ background: "rgba(10,16,24,0.55)", border: "1px solid rgba(232,196,162,0.3)", backdropFilter: "blur(10px)" }}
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
        className="neon-rgb-text-mini px-4 py-1.5 rounded-full text-[11px] uppercase tracking-[0.18em] transition-all"
        style={{
          fontFamily: "Orbitron, sans-serif",
          border: `1px solid ${mode === option.id ? "var(--nav-theme-accent, #00ff9d)" : "rgba(232,196,162,0.25)"}`,
          background: "transparent",
          opacity: mode === option.id ? 1 : 0.7,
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

  useEffect(() => {
    let cancelled = false;
    const applyView = (attempt = 0) => {
      if (cancelled) return;
      const goCity = (window as unknown as Record<string, undefined | (() => void)>).setFerryTrainCityView;
      const goSea = (window as unknown as Record<string, undefined | (() => void)>).setFerrySeaView;
      const target = mode === "ferry" ? goSea : goCity;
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
    </main>
  );
}
