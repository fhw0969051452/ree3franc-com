import "@fontsource/sora/600.css";
import "@fontsource/sora/700.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/600.css";
import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Lightformer, Environment, OrbitControls } from "@react-three/drei";
import { AnimatePresence, motion } from "framer-motion";
import { Boxes, CheckCircle2, Compass, LockKeyhole, PlayCircle, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StudioPersonaScene, type StudioPersona } from "@/components/bots/BotModels";
import { PageShell } from "@/components/PageShell";
import GlassMusicPlayer from "@/components/GlassMusicPlayer";
import { useMobileOptimization } from "@/hooks/useMobileOptimization";
import studioTopVideo from "@/assets/studio-ia-top-video.mp4.asset.json";
import studioBottomLeftVideo from "@/assets/studio-ia-bottom-left-video.mp4.asset.json";
import studioBottomRightVideo from "@/assets/studio-ia-bottom-right-video.mp4.asset.json";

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
  const [activeTab, setActiveTab] = useState<StudioPersona>("scout");
  const { threeDSettings, shouldDisableHeavyEffects } = useMobileOptimization();
  const active = PERSONAS.find((persona) => persona.id === activeTab) ?? PERSONAS[0];

  return (
    <PageShell className="ai-hub-page page-nav-glass">
      <section className="ai-studio-shell" data-testid="studio-ia-gallery">
        <div className="ai-studio-portals" role="tablist" aria-label="Personnages du Studio IA">
          {PERSONAS.map((persona) => {
            const Icon = persona.icon;
            const selected = activeTab === persona.id;
            return (
              <button
                key={persona.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(persona.id)}
                className={`ai-studio-portal ${selected ? "is-active" : ""}`}
                data-testid={`studio-persona-${persona.id}`}
              >
                <span className="ai-studio-portal-icon"><Icon /></span>
              </button>
            );
          })}
        </div>

        <div className="mx-auto w-full max-w-sm px-4 pt-6 sm:pt-8" data-testid="studio-top-video">
          <video
            src={studioTopVideo.url}
            autoPlay
            muted
            loop
            playsInline
            className="block h-auto max-h-[52vh] w-full rounded-2xl border border-white/10 bg-black/40 object-contain shadow-2xl"
            aria-label="Vidéo supérieure du Studio IA"
          />
        </div>

        <div className="ai-studio-stage">
          <div className="ai-studio-canvas" data-testid="studio-3d-canvas">
            <Canvas
              shadows={Boolean(threeDSettings.shadows)}
              dpr={threeDSettings.dpr}
              frameloop={threeDSettings.frameloop as "always" | "demand" | "never"}
              gl={{ antialias: Boolean(threeDSettings.antialias), powerPreference: "high-performance" }}
              camera={{ position: [0, 1.1, 9.2], fov: 43 }}
            >
              <color attach="background" args={["#05110d"]} />
              <fog attach="fog" args={["#05110d", 10, 24]} />
              <hemisphereLight args={["#e8fff6", "#05110d", 1.05]} />
              <directionalLight position={[5, 8, 6]} intensity={1.75} castShadow={!shouldDisableHeavyEffects} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
              <pointLight position={[-4, 2, 4]} color="#00ff9d" intensity={1.6} distance={12} />
              <pointLight position={[4, 1, 3]} color="#22d3ee" intensity={1.4} distance={12} />
              <Suspense fallback={null}>
                <StudioPersonaScene key={activeTab} persona={activeTab} />
                {!shouldDisableHeavyEffects && (
                  <Environment resolution={64}>
                    <Lightformer intensity={2.2} position={[0, 5, 2]} scale={[8, 2, 1]} />
                    <Lightformer intensity={1.5} color="#00ff9d" position={[-5, 1, -1]} rotation-y={Math.PI / 2} scale={[12, 1, 1]} />
                    <Lightformer intensity={1.2} color="#22d3ee" position={[5, 2, -1]} rotation-y={-Math.PI / 2} scale={[12, 1, 1]} />
                  </Environment>
                )}
              </Suspense>
              <OrbitControls enablePan={false} enableZoom minDistance={7.5} maxDistance={11} minPolarAngle={Math.PI / 2.8} maxPolarAngle={Math.PI / 1.75} minAzimuthAngle={-0.62} maxAzimuthAngle={0.62} />
            </Canvas>
          </div>

          {active.id !== "scout" && <AnimatePresence mode="wait">
            <motion.aside key={active.id} className="ai-studio-console" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.24 }}>
              {active.id === "architect" && <PlaylistFeature />}
              {active.id === "sentinel" && <SentinelPanel />}
            </motion.aside>
          </AnimatePresence>}
        </div>

        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-6 px-4 pb-8 pt-6 sm:grid-cols-2 sm:gap-10 sm:pt-8" data-testid="studio-bottom-videos">
          <video
            src={studioBottomLeftVideo.url}
            autoPlay
            muted
            loop
            playsInline
            className="block h-auto max-h-[60vh] w-full rounded-2xl border border-white/10 bg-black/40 object-contain shadow-2xl"
            aria-label="Vidéo inférieure gauche du Studio IA"
          />
          <video
            src={studioBottomRightVideo.url}
            autoPlay
            muted
            loop
            playsInline
            className="block h-auto max-h-[60vh] w-full rounded-2xl border border-white/10 bg-black/40 object-contain shadow-2xl"
            aria-label="Vidéo inférieure droite du Studio IA"
          />
        </div>

        <div className="ai-studio-audio"><GlassMusicPlayer className="w-full" /></div>
      </section>
    </PageShell>
  );
};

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
        {loading && <span className="ai-studio-scanning">Analyse des flux…</span>}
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
