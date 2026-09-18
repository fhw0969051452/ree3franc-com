import { useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Volume2, VolumeX } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import podiumVideo from "@/assets/podium-video.mp4.asset.json";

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
      </section>
    </PageShell>
  );
}
