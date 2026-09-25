import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import podiumLogo from "@/assets/podium-logo-transparent.png.asset.json";
import podiumLeftVideo from "@/assets/podium-left-video.mp4.asset.json";
import podiumRightVideo from "@/assets/podium-right-video.mp4.asset.json";

export default function Podium() {
  return (
    <PageShell className="actualites-monochrome">
      <Helmet>
        <title>Podium ree3franc</title>
      </Helmet>

      <section className="container mx-auto px-4 lg:px-8 py-8 md:py-12 max-w-6xl">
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
