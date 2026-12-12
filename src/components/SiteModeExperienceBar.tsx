import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { ErrorBoundary } from "react-error-boundary";
import { Link } from "react-router-dom";
import { Pause, Play, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { getSiteModeProfile } from "@/components/SiteModePicker";
import { type ActiveMode } from "@/components/SiteModeAtmosphere";
import { SiteModeScene } from "@/components/bots/SiteModeScene";
import GlassMusicPlayer from "@/components/GlassMusicPlayer";
import { MODE_LAYOUTS } from "@/lib/siteModeAmbience";
import { cn } from "@/lib/utils";

const readMode = (): ActiveMode | null => {
  const root = document.documentElement;
  const id = root.dataset.siteMode;
  if (!id) return null;
  const styles = getComputedStyle(root);
  return {
    id,
    accent: styles.getPropertyValue("--mode-accent").trim() || "#4fffd2",
    secondary: styles.getPropertyValue("--mode-secondary").trim() || "#4b7cff",
  };
};

export const SiteModeExperienceBar = () => {
  const [mode, setMode] = useState<ActiveMode | null>(readMode);
  const [isAnimating, setIsAnimating] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [intensity, setIntensity] = useState(62);
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    const sync = () => setMode(readMode());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-mode"] });
    return () => observer.disconnect();
  }, []);

  const profile = mode ? getSiteModeProfile(mode.id) : null;
  if (!mode || !profile) return null;

  const Icon = profile.category.icon;
  const toggleAnimation = () => setIsAnimating((current) => !current);
  const openModePicker = () => window.dispatchEvent(new Event("lovanet:site-mode-open"));

  return (
    <section className="site-mode-experience" aria-label={`${profile.title}, zone ${profile.category.label}, version ${profile.version}`} data-testid="site-mode-experience">
      <div className="site-mode-identity">
        <p className="site-mode-eyebrow"><Icon className="h-3.5 w-3.5" /> Pré-site actif</p>
        <h2>{profile.title}</h2>
        <p className="site-mode-summary"><span className="site-mode-preset-label">Zone {profile.category.label} · version {profile.version} :</span> {profile.summary}</p>
        {profile.category.id === "music" && (
          <div className={cn("site-mode-equalizer", !isAnimating && "is-paused")} aria-hidden="true">
            {Array.from({ length: 18 }, (_, index) => <span key={index} style={{ "--bar-index": index } as React.CSSProperties} />)}
          </div>
        )}
      </div>

      <nav className="site-mode-shortcuts" aria-label={`Navigation ${profile.category.label}`}>
        {profile.links.map((link) => (
          <Link key={link.to} to={link.to} className="site-mode-shortcut">
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="site-mode-controls">
        <button type="button" onClick={toggleAnimation} className="site-mode-control-button" aria-label={isAnimating ? "Mettre l’animation en pause" : "Reprendre l’animation"} aria-pressed={!isAnimating} title={isAnimating ? "Mettre en pause" : "Reprendre"}>
          {isAnimating ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button type="button" onClick={() => setResetKey((key) => key + 1)} className="site-mode-control-button" aria-label="Réinitialiser la vue 3D" title="Réinitialiser la vue 3D">
          <RotateCcw className="h-4 w-4" />
        </button>
        <button type="button" onClick={openModePicker} className="site-mode-change-button" title="Changer de pré-site">
          <Sparkles className="h-4 w-4" /> <span>Changer</span>
        </button>
        <label className="site-mode-intensity">
          <span><SlidersHorizontal className="h-3.5 w-3.5" /> Intensité <output>{intensity}%</output></span>
          <input type="range" min="15" max="100" value={intensity} onChange={(event) => setIntensity(Number(event.currentTarget.value))} aria-label="Intensité des effets et de la scène 3D" />
        </label>
      </div>
      <div className="site-mode-stage" data-testid="site-mode-3d-stage" data-category={profile.category.id} data-version={profile.version} data-layout={MODE_LAYOUTS[profile.category.id]?.[profile.index]}>
        <ErrorBoundary fallback={<div className="site-mode-object-fallback"><Icon className="h-8 w-8" /></div>}>
          <Canvas key={resetKey} camera={{ position: [0, 4.2, 15], fov: 48 }} dpr={[.7, 1.25]} frameloop={isAnimating ? "always" : "demand"} gl={{ antialias: true, powerPreference: "low-power" }}>
            <SiteModeScene category={profile.category.id} version={profile.version} accent={mode.accent} secondary={mode.secondary} animate={isAnimating} intensity={intensity} />
            <OrbitControls target={[0, 1.4, -1]} minDistance={6} maxDistance={25} maxPolarAngle={Math.PI / 2.05} enablePan />
          </Canvas>
        </ErrorBoundary>
      </div>
      <div className="site-mode-ambience" data-testid="site-mode-ambience"><GlassMusicPlayer key={profile.category.id} ambienceCategory={profile.category.id} /></div>
    </section>
  );
};

export default SiteModeExperienceBar;
