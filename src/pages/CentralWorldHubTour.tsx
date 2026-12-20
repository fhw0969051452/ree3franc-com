import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ArrowLeft, Building2, Compass, Pause, Play, RotateCw } from "lucide-react";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { CentralWorldDistricts, getCentralWorldDistrictTarget } from "@/components/bots/CentralWorldDistricts";
import { siteModeCategories } from "@/data/siteModeCategories";
import { readStudioPalette } from "@/components/bots/studioPalette";
import { useLocale } from "@/contexts/LocaleContext";
import { useMobileOptimization } from "@/hooks/useMobileOptimization";

const categoryNames = {
  fr: ["Jeux vidéo", "Cinéma", "Musique", "Sport", "Animalerie", "Exploration", "Course", "Anime & manga", "Nature", "Création"],
  en: ["Gaming", "Cinema", "Music", "Sports", "Pets", "Exploration", "Racing", "Anime & manga", "Nature", "Creation"],
} as const;

const copy = {
  fr: {
    eyebrow: "Visite guidée · GTGWHTE",
    title: "Les hubs de chaque univers",
    intro: "Chaque quartier possède son hub principal et ses cinq pavillons intégrés. Choisissez un quartier ou laissez la visite passer au suivant toutes les 30 secondes.",
    return: "Retour au monde",
    automatic: "Rotation automatique",
    stop: "Arrêter la visite automatique",
    start: "Reprendre la visite automatique",
    camera: "Rotation de la caméra",
    hub: "Hub visité",
    interval: "Passage automatique toutes les 30 secondes",
    hint: "Glissez pour changer l’angle · molette ou pincement pour zoomer",
  },
  en: {
    eyebrow: "Guided tour · GTGWHTE",
    title: "Hubs for every world",
    intro: "Each district has one main hub with five integrated pavilions. Choose a district or let the tour move on every 30 seconds.",
    return: "Back to the world",
    automatic: "Automatic tour",
    stop: "Stop the automatic tour",
    start: "Resume the automatic tour",
    camera: "Camera rotation",
    hub: "Current hub",
    interval: "Automatic change every 30 seconds",
    hint: "Drag to rotate · scroll or pinch to zoom",
  },
} as const;

function FocusedCamera({ target, autoRotate }: { target: [number, number, number]; autoRotate: boolean }) {
  const { camera } = useThree();

  useEffect(() => {
    const direction = new THREE.Vector2(target[0], target[2]).normalize();
    camera.position.set(target[0] + direction.x * 72, target[1] + 74, target[2] + direction.y * 72);
    camera.lookAt(...target);
    if (camera instanceof THREE.PerspectiveCamera) camera.updateProjectionMatrix();
  }, [camera, target]);

  return (
    <OrbitControls
      target={target}
      enablePan={false}
      enableZoom
      enableDamping
      dampingFactor={0.08}
      minDistance={36}
      maxDistance={220}
      minPolarAngle={Math.PI / 4}
      maxPolarAngle={Math.PI / 2.05}
      autoRotate={autoRotate}
      autoRotateSpeed={0.2}
    />
  );
}

export default function CentralWorldHubTour() {
  const { locale } = useLocale();
  const language = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  const text = copy[language];
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoTour, setAutoTour] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [palette] = useState(() => readStudioPalette());
  const { threeDSettings, shouldDisableHeavyEffects } = useMobileOptimization();
  const category = siteModeCategories[activeIndex];
  const categoryId = category.id;
  const target = useMemo(() => getCentralWorldDistrictTarget(categoryId), [categoryId]);

  useEffect(() => {
    if (!autoTour) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveIndex((index) => (index + 1) % siteModeCategories.length);
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [autoTour]);

  useEffect(() => {
    document.body.setAttribute("data-hide-decors", "1");
    return () => document.body.removeAttribute("data-hide-decors");
  }, []);

  return (
    <PageShell className="monde-world-page ai-hub-page" hideSiteModeExperienceBar>
      <main className="mx-auto w-full max-w-[1680px] px-3 py-4 text-white sm:px-5 sm:py-6" data-testid="monde-hub-tour">
        <section className="relative isolate min-h-[76svh] overflow-hidden rounded-3xl border border-white/15 bg-slate-950 shadow-2xl sm:min-h-[80svh]">
          <div className="absolute inset-0" data-testid="monde-hub-tour-canvas">
            <Canvas
              shadows={Boolean(threeDSettings.shadows)}
              dpr={threeDSettings.dpr}
              frameloop="always"
              gl={{ antialias: Boolean(threeDSettings.antialias), powerPreference: "low-power" }}
              camera={{ position: [0, 250, 340], fov: 50, near: 0.1, far: 900 }}
            >
              <color attach="background" args={[palette.white]} />
              <fog attach="fog" args={[palette.white, 360, 800]} />
              <hemisphereLight args={[palette.white, palette.stone, 1.6]} />
              <directionalLight
                position={[5, 12, 8]}
                intensity={2.2}
                castShadow={!shouldDisableHeavyEffects}
                shadow-mapSize-width={shouldDisableHeavyEffects ? 512 : 2048}
                shadow-mapSize-height={shouldDisableHeavyEffects ? 512 : 2048}
              />
              <pointLight position={[-8, 4, 6]} color={palette.cyan} intensity={2.4} distance={26} />
              <pointLight position={[10, 5, -12]} color={palette.rose} intensity={2.1} distance={32} />
              <Suspense fallback={null}>
                <CentralWorldDistricts
                  activeCategory={categoryId}
                  version={1}
                  palette={palette}
                  animate
                  detailScale={shouldDisableHeavyEffects ? 0.65 : 1}
                  onSelectCategory={(selectedCategoryId) => {
                    const selectedIndex = siteModeCategories.findIndex((item) => item.id === selectedCategoryId);
                    if (selectedIndex < 0) return;
                    setActiveIndex(selectedIndex);
                    setAutoTour(false);
                  }}
                />
              </Suspense>
              <FocusedCamera target={target} autoRotate={autoRotate} />
            </Canvas>
          </div>

          <div className="pointer-events-none relative z-10 flex min-h-[76svh] flex-col justify-between bg-gradient-to-b from-black/70 via-transparent to-black/75 p-4 sm:min-h-[80svh] sm:p-7 lg:p-10">
            <header className="pointer-events-auto max-w-3xl">
              <Link to="/monde" className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-full border border-white/25 bg-black/35 px-4 text-sm font-medium backdrop-blur-md hover:bg-black/50">
                <ArrowLeft className="h-4 w-4" /> {text.return}
              </Link>
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
                <Compass className="h-4 w-4" /> {text.eyebrow}
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{text.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85 sm:text-base">{text.intro}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="glass"
                  aria-label={autoTour ? text.stop : text.start}
                  aria-pressed={autoTour}
                  onClick={() => setAutoTour((current) => !current)}
                  data-testid="monde-hub-tour-toggle"
                >
                  {autoTour ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {text.automatic}
                </Button>
                <Button
                  type="button"
                  variant="glass"
                  aria-label={text.camera}
                  aria-pressed={autoRotate}
                  onClick={() => setAutoRotate((current) => !current)}
                  data-testid="monde-hub-camera-toggle"
                >
                  <RotateCw className="h-4 w-4" /> {text.camera}
                </Button>
              </div>
            </header>

            <div className="pointer-events-auto space-y-3">
              <div className="rounded-2xl border border-white/15 bg-black/45 p-3 backdrop-blur-xl sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold"><Building2 className="h-4 w-4 text-emerald-100" /> {text.hub}: {categoryNames[language][activeIndex]}</p>
                  <p className="text-xs text-white/70">{text.interval}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10" role="group" aria-label={text.hub}>
                  {siteModeCategories.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <Button
                        key={item.id}
                        type="button"
                        size="sm"
                        variant={index === activeIndex ? "glass" : "ghost"}
                        aria-pressed={index === activeIndex}
                        onClick={() => {
                          setActiveIndex(index);
                          setAutoTour(false);
                        }}
                        data-testid={`monde-hub-tour-${item.id}`}
                      >
                        <Icon className="h-4 w-4" /> {categoryNames[language][index]}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <p className="text-center text-[11px] text-white/75">{text.hint}</p>
              <span className="sr-only" aria-live="polite">
                {categoryNames[language][activeIndex]}
              </span>
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
}
