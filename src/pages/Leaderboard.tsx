import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import podiumLeftVideo from "@/assets/podium-left-video.mp4.asset.json";
import podiumRightVideo from "@/assets/podium-right-video.mp4.asset.json";

export default function Podium() {
  return (
    <PageShell className="actualites-monochrome">
      <Helmet>
        <title>Podium Central 20158</title>
      </Helmet>

      <section className="container mx-auto px-4 lg:px-8 py-8 md:py-12 max-w-6xl">
        <div className="mx-auto flex max-w-4xl justify-center py-8 sm:py-12" data-testid="podium-transparent-logo">
          <div className="relative w-full max-w-xl overflow-hidden rounded-2xl">
            <img
              src="/podium-drive-image-top.png"
              alt="Illustration du Podium Central 20158"
              className="h-auto w-full object-contain drop-shadow-2xl"
            />
            <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_10px_rgba(255,255,255,0.14),inset_0_0_26px_rgba(34,211,238,0.22)]" />
          </div>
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
            src="/podium-drive-video.mp4"
            autoPlay
            muted
            loop
            playsInline
            className="mx-auto h-auto max-h-[70vh] w-full rounded-2xl border border-border bg-transparent object-contain shadow-2xl"
            aria-label="Nouvelle vidéo du Podium"
          />
        </div>
      </section>
    </PageShell>
  );
}
