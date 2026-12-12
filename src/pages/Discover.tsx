import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { AudioLines, Building2, Compass, MessageSquareText, Pause, Play, RotateCw, Sparkles, TreePine, VolumeX, Waves } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/PageShell";
import SiteModePicker from "@/components/SiteModePicker";
import { StudioPersonaScene } from "@/components/bots/BotModels";
import { readStudioPalette, type StudioWorld } from "@/components/bots/studioPalette";
import { getSiteModeProfile } from "@/components/SiteModePicker";
import { useLocale } from "@/contexts/LocaleContext";
import { useMobileOptimization } from "@/hooks/useMobileOptimization";
import { getCentralWorldAnnouncements } from "@/data/centralWorldAnnouncements";
import { getSiteOrigin } from "@/lib/siteOrigin";

const CATEGORY_WORLDS: Record<string, StudioWorld> = {
  gaming: "atrium",
  cinema: "atrium",
  music: "atrium",
  sport: "terrace",
  pets: "garden",
  exploration: "terrace",
  racing: "terrace",
  anime: "atrium",
  nature: "garden",
  creation: "atrium",
};

const ZONE_LABELS: Record<string, { fr: string; en: string }> = {
  gaming: { fr: "Gaming", en: "Gaming" },
  cinema: { fr: "Cinéma", en: "Cinema" },
  music: { fr: "Musique", en: "Music" },
  sport: { fr: "Sport", en: "Sports" },
  pets: { fr: "Animalerie", en: "Pets" },
  exploration: { fr: "Exploration", en: "Exploration" },
  racing: { fr: "Course", en: "Racing" },
  anime: { fr: "Anime & manga", en: "Anime & manga" },
  nature: { fr: "Nature", en: "Nature" },
  creation: { fr: "Création", en: "Creation" },
};

const VIEW_COPY = {
  fr: {
    eyebrow: "Monde ouvert · Central 20158",
    title: "Un monde, dix quartiers",
    intro: "Parcours la ville, la gare, les jardins et les terrasses. Fais glisser pour changer l’angle, zoome pour observer les détails.",
    district: "Quartier",
    settings: "Décors du monde",
    atrium: "Gare centrale",
    terrace: "Quai littoral",
    garden: "Jardins suspendus",
    automatic: "Rotation caméra automatique",
    play: "Reprendre l’animation",
    pause: "Mettre l’animation en pause",
    audioOn: "Lier au lecteur audio",
    audioOff: "Délier du lecteur audio",
    mode: "Explorer les modes du monde",
    autoZone: "Suivre la zone active",
    station: "Hub gare",
    waterfront: "Hub quai littoral",
    announcement: "Annonce de l’éclaireur",
    next: "Annonce suivante",
    hint: "Glisse pour tourner · molette ou pincement pour zoomer",
    description: "Explore Central 20158 : gare, ville, jardins, terrasses et quartiers inspirés des univers du site.",
  },
  en: {
    eyebrow: "Open world · Central 20158",
    title: "One world, ten districts",
    intro: "Explore the city, station, gardens and terraces. Drag to change the view, zoom in to see the details.",
    district: "District",
    settings: "World scenery",
    atrium: "Central station",
    terrace: "Coastal quay",
    garden: "Sky gardens",
    automatic: "Automatic camera rotation",
    play: "Resume animation",
    pause: "Pause animation",
    audioOn: "Link to audio player",
    audioOff: "Unlink from audio player",
    mode: "Explore world modes",
    autoZone: "Follow the active district",
    station: "Station hub",
    waterfront: "Coastal hub",
    announcement: "Scout announcement",
    next: "Next announcement",
    hint: "Drag to rotate · scroll or pinch to zoom",
    description: "Explore Central 20158: station, city, gardens, terraces and districts inspired by the site.",
  },
} as const;

const WORLD_OPTIONS: Array<{ id: StudioWorld; icon: typeof Building2; label: "atrium" | "terrace" | "garden" }> = [
  { id: "atrium", icon: Building2, label: "atrium" },
  { id: "terrace", icon: Waves, label: "terrace" },
  { id: "garden", icon: TreePine, label: "garden" },
];

const Discover = () => {
  const { locale } = useLocale();
  const language = locale.toLowerCase().startsWith("fr") ? "fr" : "en";
  const copy = language === "fr" ? VIEW_COPY.fr : VIEW_COPY.en;
  const [palette, setPalette] = useState(() => readStudioPalette());
  const [modeId, setModeId] = useState(() => document.documentElement.dataset.siteMode ?? "");
  const [world, setWorld] = useState<StudioWorld>("terrace");
  const [autoWorld, setAutoWorld] = useState(true);
  const [autoRotate, setAutoRotate] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [isAnimating, setIsAnimating] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [audioLinked, setAudioLinked] = useState(true);
  const [announcementIndex, setAnnouncementIndex] = useState(0);
  const { threeDSettings, shouldDisableHeavyEffects } = useMobileOptimization();

  const profile = modeId ? getSiteModeProfile(modeId) : null;
  const zone = profile?.category.id ?? "exploration";
  const zoneLabel = ZONE_LABELS[zone]?.[language] ?? ZONE_LABELS.exploration[language];
  const announcements = useMemo(() => getCentralWorldAnnouncements(zone, locale), [zone, locale]);
  const scenePalette = useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    return {
      ...palette,
      cyan: styles.getPropertyValue("--mode-accent").trim() || palette.cyan,
      rose: styles.getPropertyValue("--mode-secondary").trim() || palette.rose,
    };
  }, [palette, modeId]);

  useEffect(() => {
    const syncMode = () => {
      const nextMode = document.documentElement.dataset.siteMode ?? "";
      setModeId(nextMode);
      setPalette(readStudioPalette());
    };
    syncMode();
    const observer = new MutationObserver(syncMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-mode"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (autoWorld) setWorld(CATEGORY_WORLDS[zone] ?? "terrace");
    setAnnouncementIndex(0);
  }, [zone, autoWorld]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setAnnouncementIndex((current) => (current + 1) % announcements.length);
      }
    }, 14000);
    return () => window.clearInterval(timer);
  }, [announcements.length, zone]);

  useEffect(() => {
    document.body.setAttribute("data-hide-decors", "1");
    return () => document.body.removeAttribute("data-hide-decors");
  }, []);

  useEffect(() => {
    document.title = "Monde Central 20158";
    const primarySite = getSiteOrigin();
    const meta = (name: string, value: string, prop = false) => {
      const selector = prop ? `meta[property="${name}"]` : `meta[name="${name}"]`;
      let element = document.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(prop ? "property" : "name", name);
        document.head.appendChild(element);
      }
      element.content = value;
    };
    meta("description", copy.description);
    meta("og:title", "Monde Central 20158", true);
    meta("og:description", copy.description, true);
    meta("og:url", `${primarySite}/monde`, true);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `${primarySite}/monde`;
  }, [copy]);

  const openModePicker = () => window.dispatchEvent(new CustomEvent("lovanet:site-mode-open", { detail: { scope: "monde" } }));
  const nextAnnouncement = () => setAnnouncementIndex((current) => (current + 1) % announcements.length);

  return (
    <PageShell className="monde-world-page" hideSiteModeExperienceBar>
      <SiteModePicker hideTrigger eventScope="monde" />
      <main className="mx-auto w-full max-w-[1680px] px-3 py-4 sm:px-5 sm:py-6" data-testid="monde-page">
        <section className="relative isolate min-h-[78svh] overflow-hidden rounded-3xl border border-white/15 bg-slate-950 text-white shadow-2xl sm:min-h-[82svh]" aria-label={copy.title}>
          <div className="absolute inset-0" data-testid="monde-world-canvas">
            <Canvas
              shadows={Boolean(threeDSettings.shadows)}
              dpr={threeDSettings.dpr}
              frameloop={isAnimating ? "always" : "demand"}
              gl={{ antialias: Boolean(threeDSettings.antialias), powerPreference: "low-power" }}
              camera={{ position: [0, 17, 47], fov: 50 }}
            >
              <color attach="background" args={[scenePalette.white]} />
              <fog attach="fog" args={[scenePalette.white, 52, 155]} />
              <hemisphereLight args={[scenePalette.white, scenePalette.stone, 1.6]} />
              <directionalLight position={[5, 12, 8]} intensity={2.2} castShadow={!shouldDisableHeavyEffects} shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
              <pointLight position={[-8, 4, 6]} color={scenePalette.cyan} intensity={2.4} distance={26} />
              <pointLight position={[10, 5, -12]} color={scenePalette.rose} intensity={2.1} distance={32} />
              <Suspense fallback={null}>
                <StudioPersonaScene
                  persona="scout"
                  audioLinked={audioLinked}
                  palette={scenePalette}
                  world={world}
                  crowdCount={shouldDisableHeavyEffects ? 12 : 24}
                />
              </Suspense>
              <OrbitControls
                enablePan={false}
                enableZoom
                enableDamping
                dampingFactor={0.08}
                minDistance={12}
                maxDistance={58}
                minPolarAngle={Math.PI / 3.5}
                maxPolarAngle={Math.PI / 2.05}
                target={[0, 1.2, -3]}
                autoRotate={autoRotate && isAnimating}
                autoRotateSpeed={0.24}
              />
            </Canvas>
          </div>

          <div className="pointer-events-none relative z-10 flex min-h-[78svh] flex-col justify-between bg-gradient-to-b from-black/60 via-transparent to-black/65 p-4 sm:min-h-[82svh] sm:p-7 lg:p-10">
            <header className="pointer-events-auto max-w-3xl">
              <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-100">
                <Compass className="h-4 w-4" /> {copy.eyebrow}
              </p>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{copy.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">{copy.intro}</p>
              <p className="mt-3 text-xs font-medium text-white/70">{copy.district}: {zoneLabel}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button type="button" variant="glass" onClick={openModePicker} data-testid="monde-open-modes">
                  <Sparkles className="h-4 w-4" /> {copy.mode}
                </Button>
                <Link to="/hub-gare" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20" data-testid="monde-hub-station">
                  <Building2 className="h-4 w-4" /> {copy.station}
                </Link>
                <Link to="/hub/ferry" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/35 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-white/20" data-testid="monde-hub-waterfront">
                  <Waves className="h-4 w-4" /> {copy.waterfront}
                </Link>
              </div>
            </header>

            <div className="pointer-events-auto space-y-3">
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-black/35 p-2.5 backdrop-blur-xl" role="group" aria-label={copy.settings}>
                {WORLD_OPTIONS.map(({ id, icon: Icon, label }) => (
                  <Button
                    key={id}
                    type="button"
                    size="sm"
                    variant={world === id ? "glass" : "ghost"}
                    aria-pressed={world === id}
                    onClick={() => { setWorld(id); setAutoWorld(false); }}
                    data-testid={`monde-world-${id}`}
                  >
                    <Icon className="h-4 w-4" /> {copy[label]}
                  </Button>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant={autoWorld ? "glass" : "ghost"}
                  aria-label={copy.autoZone}
                  title={copy.autoZone}
                  aria-pressed={autoWorld}
                  onClick={() => setAutoWorld((current) => !current)}
                  data-testid="monde-auto-zone"
                >
                  <Sparkles className="h-4 w-4" /> {copy.autoZone}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={copy.automatic}
                  title={copy.automatic}
                  aria-pressed={autoRotate}
                  onClick={() => setAutoRotate((current) => !current)}
                  data-testid="monde-camera-rotation"
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={isAnimating ? copy.pause : copy.play}
                  title={isAnimating ? copy.pause : copy.play}
                  aria-pressed={!isAnimating}
                  onClick={() => setIsAnimating((current) => !current)}
                  data-testid="monde-animation-toggle"
                >
                  {isAnimating ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={audioLinked ? copy.audioOff : copy.audioOn}
                  title={audioLinked ? copy.audioOff : copy.audioOn}
                  aria-pressed={audioLinked}
                  onClick={() => setAudioLinked((current) => !current)}
                  data-testid="monde-audio-link"
                >
                  {audioLinked ? <AudioLines className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </Button>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-black/45 p-3 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:px-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-100/85">
                    <MessageSquareText className="h-3.5 w-3.5" /> {copy.announcement}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-white/90" role="status" aria-live="polite">
                    {announcements[announcementIndex] ?? announcements[0]}
                  </p>
                </div>
                <Button type="button" variant="glass" size="sm" onClick={nextAnnouncement} className="shrink-0" data-testid="monde-next-announcement">
                  <MessageSquareText className="h-4 w-4" /> {copy.next}
                </Button>
              </div>
              <p className="text-center text-[11px] text-white/70">{copy.hint}</p>
            </div>
          </div>
        </section>
      </main>
    </PageShell>
  );
};

export default Discover;
