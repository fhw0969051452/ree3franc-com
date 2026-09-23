import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { VolumeX, AudioLines } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import podiumVideo from "@/assets/podium-video.mp4.asset.json";
import podiumLogo from "@/assets/podium-logo-transparent.png.asset.json";
import podiumLeftVideo from "@/assets/podium-left-video.mp4.asset.json";
import podiumRightVideo from "@/assets/podium-right-video.mp4.asset.json";
import podiumBottomVideo from "@/assets/podium-bottom-video.mp4.asset.json";

export default function Podium() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);

  const toggleSound = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
    if (!el.muted) el.play().catch(() => {});
  };

  // Lecture automatique avec le son. Si le navigateur bloque le son au
  // démarrage (politique autoplay), la vidéo démarre en muet puis le son
  // s'active dès la première interaction du visiteur (clic, touche, molette).
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    el.play().catch(() => {
      el.muted = true;
      setMuted(true);
      el.play().catch(() => {});
    });

    const enableSound = () => {
      if (!el.muted) return;
      el.muted = false;
      setMuted(false);
      el.play().catch(() => {});
    };
    const opts = { passive: true } as AddEventListenerOptions;
    window.addEventListener("pointerdown", enableSound);
    window.addEventListener("keydown", enableSound);
    window.addEventListener("wheel", enableSound, opts);
    window.addEventListener("touchstart", enableSound, opts);
    return () => {
      window.removeEventListener("pointerdown", enableSound);
      window.removeEventListener("keydown", enableSound);
      window.removeEventListener("wheel", enableSound);
      window.removeEventListener("touchstart", enableSound);
    };
  }, []);

  return (
    <PageShell className="actualites-monochrome">
      <Helmet>
        <title>Podium ree3franc</title>
      </Helmet>

      <section className="container mx-auto px-4 lg:px-8 py-8 md:py-12 max-w-6xl">
        <div className="mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-2xl sm:max-w-3xl">
          <video
            ref={videoRef}
            src={podiumVideo.url}
            className="block w-full object-contain"
            style={{ aspectRatio: "1014 / 908" }}
            autoPlay
            loop
            playsInline
          />
        </div>

        {/* Contrôle manuel du son, bien espacé sous la vidéo (les navigateurs
            bloquent souvent le son automatique : ce bouton force la lecture sonore). */}
        <div className="mt-24 mb-16 flex justify-center sm:mt-32 sm:mb-24">
          <button
            type="button"
            data-testid="podium-sound-toggle"
            onClick={toggleSound}
            aria-label={muted ? "Activer le son" : "Couper le son"}
            className="sound-orb-btn flex h-14 w-14 items-center justify-center rounded-full shadow-lg"
          >
            {muted ? <VolumeX className="h-6 w-6" /> : <AudioLines className="h-6 w-6" />}
          </button>
        </div>

        <div className="mx-auto flex max-w-4xl justify-center py-8 sm:py-12" data-testid="podium-transparent-logo">
          <img
            src={podiumLogo.url}
            alt="Emblème ree3franc argenté"
            className="h-auto w-full max-w-xl object-contain drop-shadow-2xl"
          />
        </div>

        <div className="grid gap-12 py-8 sm:gap-20 md:grid-cols-2 lg:gap-32" data-testid="podium-video-pair">
          {[podiumLeftVideo.url, podiumRightVideo.url].map((src, index) => (
            <video
              key={src}
              src={src}
              autoPlay
              muted
              loop
              playsInline
              className="mx-auto aspect-square w-full max-w-sm rounded-2xl border border-border bg-transparent object-cover shadow-2xl"
              aria-label={`Vidéo Podium ${index + 3}`}
            />
          ))}
        </div>

        <div className="mx-auto max-w-2xl py-8 sm:py-12" data-testid="podium-bottom-video">
          <video
            src={podiumBottomVideo.url}
            autoPlay
            muted
            loop
            playsInline
            className="mx-auto h-auto max-h-[70vh] w-full rounded-2xl border border-border bg-transparent object-contain shadow-2xl"
            aria-label="Vidéo de fin du Podium"
          />
        </div>
      </section>
    </PageShell>
  );
}
