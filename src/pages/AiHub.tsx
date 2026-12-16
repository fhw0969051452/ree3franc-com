import "@fontsource/sora/600.css";
import "@fontsource/sora/700.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { AdaptiveDpr, Lightformer, Environment, OrbitControls } from "@react-three/drei";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { AudioLines, Boxes, CheckCircle2, Compass, LockKeyhole, PlayCircle, Shield, VolumeX, Building2, Waves, TreePine, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudioPersonaScene, type StudioPersona } from "@/components/bots/BotModels";
import { PageShell } from "@/components/PageShell";
import GlassMusicPlayer from "@/components/GlassMusicPlayer";
import { useMobileOptimization } from "@/hooks/useMobileOptimization";
import { readStudioPalette, type StudioPalette, type StudioWorld } from "@/components/bots/studioPalette";
import { useLocale } from "@/contexts/LocaleContext";
import { studioSceneText } from "@/lib/studioSceneI18n";
import { StudioHubTour } from "@/components/StudioHubTour";
import { installPreviewSourceMetadata } from "@/components/bots/previewSourceMetadata";

installPreviewSourceMetadata();

const PERSONAS: Array<{
  id: StudioPersona;
  name: string;
  role: string;
  summary: string;
  icon: typeof Compass;
}> = [
  { id: "scout", name: "Éclaireur", role: "Guide du quai", summary: "Explore les passages, repère les nouveautés et ouvre la meilleure trajectoire.", icon: Compass },
  { id: "architect", name: "Architecte", role: "Maître des flux", summary: "Compose des sélections et organise les signaux du terminal selon ton humeur.", icon: Boxes },
  { id: "sentinel", name: "Sentinelle", role: "Gardien du passage", summary: "Surveille les accès, les défis et les expériences réservées de Central 20158.", icon: Shield },
];

export const AiHub = () => {
  const { locale } = useLocale();
  const sceneText = (key: Parameters<typeof studioSceneText>[1]) => studioSceneText(locale, key);
  const [activeTab, setActiveTab] = useState<StudioPersona>("scout");
  const [audioLinked, setAudioLinked] = useState(true);
  const [world, setWorld] = useState<StudioWorld>("atrium");
  const [autoWorld, setAutoWorld] = useState(true);
  const [palette] = useState<StudioPalette>(() => readStudioPalette());
  const [sceneReady, setSceneReady] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const stageVisible = useInView(stageRef);
  const compactScreen = window.matchMedia("(max-width: 1179px)").matches;
  useEffect(() => {
    if (!autoWorld || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => setWorld(current => current === "atrium" ? "terrace" : current === "terrace" ? "garden" : "atrium"), 35000);
    return () => window.clearInterval(interval);
  }, [autoWorld]);
  const { threeDSettings, shouldDisableHeavyEffects } = useMobileOptimization();
  const active = PERSONAS.find((persona) => persona.id === activeTab) ?? PERSONAS[0];

  return (
    <PageShell className="ai-hub-page page-nav-glass">
      <section className="ai-studio-shell" data-testid="studio-ia-gallery">
        <StudioHubTour />

        <div className="ai-studio-portals" role="tablist" aria-label="Personnages de Centralc20158">
          {PERSONAS.map((persona) => {
            const Icon = persona.icon;
            const selected = activeTab === persona.id;
            return (
              <Button
                key={persona.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={persona.name}
                title={persona.name}
                variant="ghost"
                size="icon"
                onClick={() => setActiveTab(persona.id)}
                className={`ai-studio-portal ${selected ? "is-active" : ""}`}
                data-testid={`studio-persona-${persona.id}`}
              >
                <span className="ai-studio-portal-icon"><Icon /></span>
              </Button>
            );
          })}
        </div>

        <div className="ai-studio-stage">
          <div ref={stageRef} className="ai-studio-canvas" data-testid="studio-3d-canvas" data-scene-ready={sceneReady}>
            <div className="ai-studio-world-controls" role="group" aria-label={sceneText("decors")}>
              {([{ id: "atrium", icon: Building2 }, { id: "terrace", icon: Waves }, { id: "garden", icon: TreePine }] as const).map(place => <Button key={place.id} variant="ghost" size="icon" className={`ai-studio-portal ${world === place.id ? "is-active" : ""}`} title={sceneText(place.id)} aria-label={sceneText(place.id)} aria-pressed={world === place.id} data-testid={`studio-world-${place.id}`} onClick={() => { setWorld(place.id); setAutoWorld(false); }}><place.icon className="h-5 w-5" /></Button>)}
              <Button variant="ghost" size="icon" className={`ai-studio-portal ${autoWorld ? "is-active" : ""}`} title={sceneText("rotate")} aria-label={sceneText("rotate")} aria-pressed={autoWorld} onClick={() => setAutoWorld(value => !value)} data-testid="studio-world-auto"><RotateCw className="h-5 w-5" /></Button>
            </div>
            <Button type="button" variant="ghost" size="icon" className="ai-studio-audio-link" aria-label={sceneText(audioLinked ? "unlink" : "link")} title={sceneText(audioLinked ? "unlink" : "link")} aria-pressed={audioLinked} onClick={() => setAudioLinked((value) => !value)} data-testid="studio-audio-link">
              {audioLinked ? <AudioLines className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </Button>
            <Canvas
              shadows={Boolean(threeDSettings.shadows)}
              dpr={Math.min(threeDSettings.dpr, compactScreen ? 1 : 1.15)}
              performance={{ min: 0.75 }}
              frameloop={stageVisible ? "always" : "demand"}
              gl={{ alpha: true, antialias: !compactScreen && !shouldDisableHeavyEffects, powerPreference: "high-performance" }}
              camera={{ position: [0, 7.5, 23], fov: 52 }}
            >
              <color attach="background" args={[palette.white]} />
              <fog attach="fog" args={[palette.white, 45, 150]} />
              <hemisphereLight args={[palette.white, palette.stone, 1.6]} />
              <directionalLight position={[5, 10, 6]} intensity={2.4} castShadow={Boolean(threeDSettings.shadows)} shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-.0003} />
              <pointLight position={[-4, 2, 4]} color={palette.mint} intensity={3} distance={12} />
              <pointLight position={[4, 3, 3]} color={palette.rose} intensity={3} distance={12} />
              <StudioPersonaScene persona={activeTab} audioLinked={audioLinked} palette={palette} world={world} crowdCount={compactScreen || shouldDisableHeavyEffects ? 16 : 28} />
              <StudioFirstFrame onReady={() => setSceneReady(true)} />
              <Suspense fallback={null}>
                {!compactScreen && !shouldDisableHeavyEffects && (
                  <Environment resolution={64}>
                    <Lightformer intensity={2.2} position={[0, 5, 2]} scale={[8, 2, 1]} />
                    <Lightformer intensity={1.5} color={palette.white} position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[12, 1, 1]} />
                    <Lightformer intensity={1.2} color={palette.rose} position={[5, 2, -1]} rotation-y={-Math.PI / 2} scale={[12, 1, 1]} />
                  </Environment>
                )}
              </Suspense>
              <OrbitControls makeDefault enablePan={false} enableZoom enableDamping dampingFactor={0.18} rotateSpeed={1.35} regress minDistance={7} maxDistance={36} minPolarAngle={Math.PI / 4} maxPolarAngle={Math.PI / 2.05} minAzimuthAngle={-1.3} maxAzimuthAngle={1.3} target={[0, 1.1, -2.5]} />
              <AdaptiveDpr />
            </Canvas>
          </div>

          {active.id !== "scout" && <AnimatePresence mode="wait">
            <motion.aside key={active.id} className="ai-studio-console" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.24 }}>
              {active.id === "architect" && <PlaylistFeature />}
              {active.id === "sentinel" && <SentinelPanel />}
            </motion.aside>
          </AnimatePresence>}
        </div>

        <div className="ai-studio-player-banner mx-auto" data-testid="centralc20158-player">
          <GlassMusicPlayer className="w-full" defaultLayout="horizontal" emptyCatalogue />
        </div>
      </section>
    </PageShell>
  );
};

function StudioFirstFrame({ onReady }: { onReady: () => void }) {
  const ready = useRef(false);
  useFrame(() => {
    if (!ready.current) { ready.current = true; onReady(); }
  });
  return null;
}

function PlaylistFeature() {
  const [playlist, setPlaylist] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const generate = (mood: string) => {
    setLoading(true);
    window.setTimeout(() => {
      setPlaylist(mood === "epic" ? ["Attack on Titan", "Jujutsu Kaisen", "Demon Slayer"] : mood === "chill" ? ["Yuru Camp", "Frieren", "Spy x Family"] : ["Violet Evergarden", "Clannad", "Your Lie in April"]);
      setLoading(false);
    }, 600);
  };
  return (
    <div className="ai-studio-feature">
      <div className="ai-studio-actions">
        <Button onClick={() => generate("epic")} variant="glass">Épique</Button>
        <Button onClick={() => generate("chill")} variant="glass">Détente</Button>
        <Button onClick={() => generate("sad")} variant="glass">Émotion</Button>
      </div>
      <div className="ai-studio-results">
        {!loading && playlist.length === 0 && <span>Choisis une ambiance pour composer le passage.</span>}
        {playlist.map((title) => <div key={title}><span>{title}</span><PlayCircle /></div>)}
      </div>
    </div>
  );
}

function SentinelPanel() {
  return (
    <div className="ai-studio-feature">
      <div className="ai-studio-status"><LockKeyhole /><span>Passage protégé</span><strong>ACTIF</strong></div>
      <div className="ai-studio-checks">
        <p><CheckCircle2 /> Accès membre vérifié</p>
        <p><CheckCircle2 /> Quai privé disponible</p>
        <p><CheckCircle2 /> Signal de suivi opérationnel</p>
      </div>
    </div>
  );
}
