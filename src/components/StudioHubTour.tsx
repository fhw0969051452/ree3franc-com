import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Building2, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CentralWorldDistricts, getCentralWorldDistrictTarget } from "@/components/bots/CentralWorldDistricts";
import { readStudioPalette } from "@/components/bots/studioPalette";
import { siteModeCategories } from "@/data/siteModeCategories";
import { useLocale } from "@/contexts/LocaleContext";
import { useMobileOptimization } from "@/hooks/useMobileOptimization";
import { useInView } from "framer-motion";
import { SiteModeScene } from "@/components/bots/SiteModeScene";

const HUB_LABELS = {
  fr: ["Jeux vidéo", "Cinéma", "Musique", "Sport", "Animalerie", "Exploration", "Course", "Anime & manga", "Nature", "Création"],
  en: ["Gaming", "Cinema", "Music", "Sports", "Pets", "Exploration", "Racing", "Anime & manga", "Nature", "Creation"],
} as const;

const COPY = {
  fr: {
    title: "Hubs importants",
    intro: "Explorez les univers de Central 20158 directement depuis le Studio IA.",
    selection: "Choisir un hub",
    auto: "Défilement auto · 30 s",
    free: "Défilement libre",
    stop: "Arrêter le défilement automatique",
    resume: "Reprendre le défilement automatique",
  },
  en: {
    title: "Featured hubs",
    intro: "Explore the Central 20158 worlds directly from AI Studio.",
    selection: "Choose a hub",
    auto: "Auto-scroll · 30 s",
    free: "Free selection",
    stop: "Stop automatic scrolling",
    resume: "Resume automatic scrolling",
  },
} as const;

function FocusedHubCamera({ target }: { target: [number, number, number] }) {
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
      enableRotate
      enableZoom
      enableDamping
      dampingFactor={0.16}
      rotateSpeed={1.2}
      minDistance={36}
      maxDistance={220}
      minPolarAngle={Math.PI / 4}
      maxPolarAngle={Math.PI / 2.05}
      autoRotate
      autoRotateSpeed={0.2}
    />
  );
}

function HubPreview({ categoryId }: { categoryId: string }) {
  const category = siteModeCategories.find((item) => item.id === categoryId) ?? siteModeCategories[0];
  const Icon = category.icon;
  const [accent, secondary] = category.colors[0];

  return (
    <span
      className="studio-hub-preview"
      style={{ background: `linear-gradient(135deg, ${accent}, ${secondary})` }}
      aria-hidden="true"
    >
      <Icon className="studio-hub-preview-icon" />
      <span className="studio-hub-preview-scan" />
      <span className="studio-hub-preview-glint" />
    </span>
  );
}

export function StudioHubTour() {
  const { locale } = useLocale();
  const language = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  const text = COPY[language];
  const [activeIndex, setActiveIndex] = useState(() => Math.floor(Math.random() * siteModeCategories.length));
  const [autoScroll, setAutoScroll] = useState(true);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const stageRef = useRef<HTMLDivElement>(null);
  const stageVisible = useInView(stageRef);
  const [palette, setPalette] = useState(readStudioPalette);
  const { threeDSettings, shouldDisableHeavyEffects, isLowEndDevice, isLowPower, isMobile, isTablet, pixelRatio } = useMobileOptimization();
  const category = siteModeCategories[activeIndex];
  const [roomVersion, setRoomVersion] = useState(1);
  useEffect(() => { setRoomVersion(1); }, [category.id]);
  const [roomAccent, roomSecondary] = category.colors[roomVersion - 1] ?? category.colors[0];
  const target = useMemo(() => getCentralWorldDistrictTarget(category.id), [category.id]);
  const detailScale = isLowEndDevice || isLowPower ? 0.5 : isMobile ? 0.65 : shouldDisableHeavyEffects ? 0.68 : 0.85;
  const hubDpr = isLowEndDevice ? Math.min(pixelRatio, 0.85) : isLowPower ? Math.min(pixelRatio, 1) : Math.min(pixelRatio, isMobile ? 1.35 : isTablet ? 1.4 : 1.5);

  useEffect(() => {
    setPalette(readStudioPalette());
  }, []);

  useEffect(() => {
    if (!autoScroll) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      setActiveIndex((current) => {
        const available = siteModeCategories.map((_, index) => index).filter((index) => index !== current);
        return available[Math.floor(Math.random() * available.length)] ?? current;
      });
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [autoScroll]);

  useEffect(() => {
    if (autoScroll) {
      buttonRefs.current.get(category.id)?.scrollIntoView?.({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [autoScroll, category.id]);

  return (
    <section className="studio-hub-tour" aria-labelledby="studio-hub-tour-title" data-testid="studio-hub-tour">
      <header className="studio-hub-tour-heading">
        <div>
          <p className="studio-hub-tour-eyebrow"><Building2 className="h-4 w-4" /> {text.title}</p>
          <h1 id="studio-hub-tour-title">{text.title}</h1>
          <p>{text.intro}</p>
        </div>
        <Button
          type="button"
          variant="glass"
          aria-label={autoScroll ? text.stop : text.resume}
          aria-pressed={autoScroll}
          onClick={() => setAutoScroll((current) => !current)}
          data-testid="studio-hub-rotation-toggle"
        >
          {autoScroll ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {autoScroll ? text.auto : text.free}
        </Button>
      </header>

      <div ref={stageRef} className="studio-hub-tour-stage" data-testid="studio-hub-tour-canvas">
        <Canvas
          shadows={Boolean(threeDSettings.shadows)}
          dpr={hubDpr}
          frameloop={stageVisible ? "always" : "demand"}
          gl={{ antialias: !isLowEndDevice && !isLowPower, alpha: false, powerPreference: "high-performance" }}
          camera={{ position: [0, 250, 340], fov: 50, near: 0.1, far: 900 }}
          onCreated={({ gl, scene }) => {
            gl.setClearColor(palette.white, 1);
            scene.background = new THREE.Color(palette.white);
          }}
        >
          <color attach="background" args={[palette.white]} />
          <fog attach="fog" args={[palette.white, 360, 800]} />
          <hemisphereLight args={[palette.white, palette.stone, 1.2]} />
          <directionalLight
            position={[5, 12, 8]}
            intensity={1.6}
            castShadow={!shouldDisableHeavyEffects}
            shadow-mapSize-width={shouldDisableHeavyEffects ? 512 : 1024}
            shadow-mapSize-height={shouldDisableHeavyEffects ? 512 : 1024}
          />
          <pointLight position={[-8, 4, 6]} color={palette.cyan} intensity={1.7} distance={26} />
          <pointLight position={[10, 5, -12]} color={palette.rose} intensity={1.6} distance={32} />
          <Suspense fallback={null}>
            <CentralWorldDistricts
              activeCategory={category.id}
              version={1}
              palette={palette}
              animate
              detailScale={detailScale}
              onSelectCategory={(categoryId) => {
                const selectedIndex = siteModeCategories.findIndex((item) => item.id === categoryId);
                if (selectedIndex < 0) return;
                setActiveIndex(selectedIndex);
                setAutoScroll(false);
              }}
            />
            <group position={[target[0], target[1] + 6, target[2]]} scale={2.4}>
              <SiteModeScene category={category.id} version={roomVersion} accent={roomAccent} secondary={roomSecondary} animate={stageVisible} intensity={62} />
            </group>
          </Suspense>
          <FocusedHubCamera target={target} />
        </Canvas>
      </div>

      <div className="studio-hub-tour-list-wrap">
        <div className="studio-hub-tour-list" role="group" aria-label={language === "fr" ? "Salles du hub" : "Hub rooms"}>
          {category.presets.map((_, index) => (
            <button
              key={index}
              type="button"
              className={`studio-hub-tour-option${roomVersion === index + 1 ? " is-active" : ""}`}
              aria-pressed={roomVersion === index + 1}
              onClick={() => { setRoomVersion(index + 1); setAutoScroll(false); }}
              data-testid={`studio-hub-room-${index + 1}`}
            >
              <span className="studio-hub-tour-option-name">{language === "fr" ? "Salle" : "Room"} {index + 1}</span>
            </button>
          ))}
        </div>
        <p className="studio-hub-tour-list-label">{text.selection}</p>
        <div className="studio-hub-tour-list" role="group" aria-label={text.selection}>
          {siteModeCategories.map((item, index) => {
            const Icon = item.icon;
            const selected = index === activeIndex;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  if (node) buttonRefs.current.set(item.id, node);
                  else buttonRefs.current.delete(item.id);
                }}
                type="button"
                className={`studio-hub-tour-option${selected ? " is-active" : ""}`}
                aria-pressed={selected}
                aria-label={HUB_LABELS[language][index]}
                onClick={() => {
                  setActiveIndex(index);
                  setAutoScroll(false);
                }}
                data-testid={`studio-hub-tour-${item.id}`}
              >
                <Icon className="studio-hub-tour-option-icon" />
                <span className="studio-hub-tour-option-name">{HUB_LABELS[language][index]}</span>
                <HubPreview categoryId={item.id} />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
