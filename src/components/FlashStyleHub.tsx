import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Moon, Sun } from "lucide-react";
import "./FlashStyleHub.css";

/**
 * Prototype de hub 2D "façon Flash" (sprites + CSS, sans WebGL) pour comparer
 * le style et le poids avec le hub 3D existant. Purement en flux normal de la
 * page, affiché sous le hub 3D — aucune dépendance sur celui-ci.
 */

type VehicleId = "kart" | "boat" | "yacht";

const WALK_BOUNDS: [number, number] = [2, 62];
const SEA_BOUNDS: [number, number] = [28, 96];
const BOARD_RANGE = 5;
const STEP = 2.4;

const VEHICLES: Array<{ id: VehicleId; label: string; emoji: string; spawn: number; domain: "land" | "sea" }> = [
  { id: "kart", label: "Kart", emoji: "🏎️", spawn: 20, domain: "land" },
  { id: "boat", label: "Bateau", emoji: "🚤", spawn: 46, domain: "sea" },
  { id: "yacht", label: "Superyacht", emoji: "🛥️", spawn: 58, domain: "sea" },
];

export default function FlashStyleHub() {
  const [night, setNight] = useState(false);
  const [playerX, setPlayerX] = useState(10);
  const [walking, setWalking] = useState(false);
  const [boardedId, setBoardedId] = useState<VehicleId | null>(null);
  const [vehicleX, setVehicleX] = useState<Record<VehicleId, number>>(() =>
    Object.fromEntries(VEHICLES.map((v) => [v.id, v.spawn])) as Record<VehicleId, number>,
  );
  const walkTimeoutRef = useRef<number>();

  const activeX = boardedId ? vehicleX[boardedId] : playerX;

  const nearestVehicle = useMemo(() => {
    if (boardedId) return null;
    let nearest: { id: VehicleId; label: string; dist: number } | null = null;
    VEHICLES.forEach((vehicle) => {
      const dist = Math.abs(vehicleX[vehicle.id] - playerX);
      if (dist <= BOARD_RANGE && (!nearest || dist < nearest.dist)) {
        nearest = { id: vehicle.id, label: vehicle.label, dist };
      }
    });
    return nearest;
  }, [boardedId, playerX, vehicleX]);

  const bumpWalking = () => {
    setWalking(true);
    window.clearTimeout(walkTimeoutRef.current);
    walkTimeoutRef.current = window.setTimeout(() => setWalking(false), 220);
  };

  const move = (direction: -1 | 1) => {
    if (boardedId) {
      const domain = VEHICLES.find((v) => v.id === boardedId)!.domain;
      const bounds = domain === "sea" ? SEA_BOUNDS : WALK_BOUNDS;
      setVehicleX((current) => ({
        ...current,
        [boardedId]: Math.min(bounds[1], Math.max(bounds[0], current[boardedId] + direction * STEP)),
      }));
    } else {
      bumpWalking();
      setPlayerX((current) => Math.min(WALK_BOUNDS[1], Math.max(WALK_BOUNDS[0], current + direction * STEP)));
    }
  };

  const board = (id: VehicleId) => {
    setBoardedId(id);
  };

  const exitVehicle = () => {
    if (!boardedId) return;
    setPlayerX(vehicleX[boardedId]);
    setBoardedId(null);
  };

  const onStageKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
    else if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
    else if (event.key === "e" || event.key === "E") {
      if (boardedId) exitVehicle();
      else if (nearestVehicle) board(nearestVehicle.id);
    }
  };

  return (
    <section className="flash-hub-section" data-testid="flash-style-hub">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-white sm:text-lg">Version légère — Hub 2D façon Flash (comparaison)</h2>
          <p className="text-xs text-white/60">Prototype sprites + CSS, sans moteur 3D. Cliquez dans la scène puis utilisez ← → (E pour monter/descendre).</p>
        </div>
        <button
          type="button"
          onClick={() => setNight((v) => !v)}
          className="flex h-8 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-[11px] font-bold text-white"
          data-testid="flash-hub-day-night"
        >
          {night ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          {night ? "Jour" : "Nuit"}
        </button>
      </div>

      <div
        className="flash-hub-stage"
        data-night={night}
        tabIndex={0}
        role="application"
        aria-label="Scène de hub 2D façon Flash, flèches pour se déplacer"
        onKeyDown={onStageKeyDown}
        data-testid="flash-hub-stage"
      >
        <div className="flash-hub-sun" aria-hidden="true" />
        <div className="flash-hub-cloud" style={{ left: "12%" }} aria-hidden="true" />
        <div className="flash-hub-cloud" style={{ left: "48%", animationDelay: "-9s", top: 60 }} aria-hidden="true" />
        <div className="flash-hub-sea" aria-hidden="true" />
        <div className="flash-hub-ground" style={{ width: "64%" }} aria-hidden="true" />
        <div className="flash-hub-pier" style={{ left: "26%", width: "40%" }} aria-hidden="true" />

        <div className="flash-hub-building" style={{ left: "34%" }}>
          <span className="flash-hub-building-label">CAPITAINERIE</span>
        </div>

        {VEHICLES.map((vehicle) => (
          <button
            key={vehicle.id}
            type="button"
            className="flash-hub-vehicle"
            style={{ left: `${vehicleX[vehicle.id]}%` }}
            onClick={() => (boardedId === vehicle.id ? null : board(vehicle.id))}
            aria-label={`${vehicle.label}${boardedId === vehicle.id ? " (à bord)" : ""}`}
            data-testid={`flash-hub-vehicle-${vehicle.id}`}
          >
            {vehicle.emoji}
          </button>
        ))}

        {!boardedId && (
          <div className={`flash-hub-sprite flash-hub-player ${walking ? "is-walking" : ""}`} style={{ left: `${playerX}%` }} data-testid="flash-hub-player">
            <div className="flash-hub-player-head" />
            <div className="flash-hub-player-body" />
          </div>
        )}

        <div className="flash-hub-hud">
          {boardedId ? (
            <button type="button" onClick={exitVehicle} className="rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-white" data-testid="flash-hub-exit">
              Descendre (E)
            </button>
          ) : nearestVehicle ? (
            <button type="button" onClick={() => board(nearestVehicle.id)} className="rounded-full bg-black/60 px-3 py-1 text-[11px] font-bold text-white" data-testid="flash-hub-board">
              Monter à bord — {nearestVehicle.label} (E)
            </button>
          ) : null}
        </div>
      </div>

      <div className="flash-hub-controls">
        <div className="flex gap-2">
          <button type="button" onClick={() => move(-1)} className="h-9 w-9 rounded-full border border-white/25 bg-white/10 text-white" aria-label="Aller à gauche" data-testid="flash-hub-left">←</button>
          <button type="button" onClick={() => move(1)} className="h-9 w-9 rounded-full border border-white/25 bg-white/10 text-white" aria-label="Aller à droite" data-testid="flash-hub-right">→</button>
        </div>
        <span className="text-[11px] text-white/50">
          {boardedId ? `À bord : ${VEHICLES.find((v) => v.id === boardedId)?.label}` : "À pied"} · position {Math.round(activeX)}%
        </span>
      </div>
    </section>
  );
}
