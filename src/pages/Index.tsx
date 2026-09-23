import { PageShell } from "@/components/PageShell";
import HomeTrailerShowcase from "@/components/HomeTrailerShowcase";
import momentsTopVideo from "@/assets/moments-top.mp4.asset.json";
import momentsMondeBottomVideo from "@/assets/moments-monde-bottom-video.mp4.asset.json";

const Index = () => {
  return (
    <PageShell>
      <section className="relative overflow-hidden">
        <h1 className="sr-only">
          ree3franc — Accueil anime, manga, gaming et pop culture japonaise
        </h1>
        <div
          className="absolute inset-0 -z-10"
          style={{
            background: "linear-gradient(135deg, hsl(220 30% 8% / 0.55) 0%, hsl(220 25% 12% / 0.65) 50%, hsl(220 30% 8% / 0.55) 100%)",
            backdropFilter: "blur(20px) saturate(1.1)",
            WebkitBackdropFilter: "blur(20px) saturate(1.1)",
          }}
        />
      </section>

      <section className="container mx-auto px-4 lg:px-8 pt-8 md:pt-12 max-w-6xl">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-2xl">
          <video
            src={momentsTopVideo.url}
            className="block w-full object-contain"
            style={{ aspectRatio: "1616 / 1280" }}
            autoPlay
            loop
            muted
            playsInline
          />
        </div>
      </section>

      <HomeTrailerShowcase />

      <section className="container mx-auto max-w-4xl px-4 pb-10 pt-8 lg:px-8" data-testid="moments-bottom-video">
        <video
          src={momentsMondeBottomVideo.url}
          className="block h-auto max-h-[70vh] w-full rounded-2xl border border-white/10 bg-black/40 object-contain shadow-2xl"
          autoPlay
          loop
          muted
          playsInline
          aria-label="Vidéo de fin de Moments Anime"
        />
      </section>

    </PageShell>
  );
};

export default Index;
