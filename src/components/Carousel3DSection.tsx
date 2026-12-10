import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Carousel3D } from "@/components/Carousel3D";
import { ErrorBoundary } from "react-error-boundary";

const cardImage = (m: any) => m?.coverImage?.extraLarge || m?.coverImage?.large || m?.cover || m?.image || m?.thumbnail || m?.bannerImage || "";
const cardTitle = (m: any) => (typeof m?.title === "string" ? m.title : m?.title?.userPreferred || m?.title?.english || m?.title?.romaji) || m?.name || "";

/** Carrousel à plat utilisé quand la 3D ne peut pas s'afficher : les affiches restent visibles et cliquables. */
const FlatCarousel = ({ items, onSelect }: { items: any[]; onSelect?: (item: any) => void }) => (
  <div className="flex h-full items-center gap-4 overflow-x-auto px-6 py-10 snap-x" data-testid="carousel-flat-fallback">
    {items.map((m, i) => (
      <button key={m?.id ?? i} type="button" onClick={() => onSelect?.(m)} className="carousel-3d-card relative h-[338px] w-[225px] shrink-0 snap-center overflow-hidden rounded-2xl border border-white/20 shadow-2xl transition-transform hover:scale-[1.03]">
        {cardImage(m) && <img src={cardImage(m)} alt={cardTitle(m)} loading="lazy" className="h-full w-full object-cover" />}
        <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/90 to-transparent p-3 text-left text-[13px] font-bold text-white">{cardTitle(m)}</span>
      </button>
    ))}
  </div>
);

type Props = {
  items: any[];
  onSelect?: (item: any) => void;
  activeId?: any;
  className?: string;
  hint?: string;
  spacing?: number;
  paused?: boolean;
  showLabels?: boolean;
};

/** Reusable 3D carousel block (canvas + controls + frame). */
export const Carousel3DSection = ({ items, onSelect, activeId, className = "", hint = "Faites glisser pour tourner", spacing, paused, showLabels = true }: Props) => {
  if (!items?.length) return null;
  return (
    <div className={`relative w-full h-[640px] sm:h-[740px] rounded-[2rem] overflow-hidden pearl-edge-banner ${className}`} data-testid="carousel-3d-section">
            <ErrorBoundary fallback={<FlatCarousel items={items} onSelect={onSelect} />}>
        <Canvas camera={{ position: [0, 2.4, 10.5], fov: 45 }}>
          <ambientLight intensity={0.6} />
          <pointLight position={[10, 10, 10]} intensity={1} />
          <Suspense fallback={null}>
            <Carousel3D items={items} onSelect={onSelect} activeId={activeId} spacing={spacing} paused={paused} showLabels={showLabels} />
          </Suspense>
          <OrbitControls enableZoom={false} maxPolarAngle={Math.PI / 2} minPolarAngle={Math.PI / 2.5} />
        </Canvas>
      </ErrorBoundary>
      <div className="absolute top-4 left-4 text-xs text-white/60 bg-black/50 px-3 py-1 rounded-full backdrop-blur-sm border border-white/10 pointer-events-none">{hint}</div>
    </div>
  );
};

export default Carousel3DSection;
