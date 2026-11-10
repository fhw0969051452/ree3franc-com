import { PageShell } from "@/components/PageShell";
import HomeTrailerShowcase from "@/components/HomeTrailerShowcase";
import momentsTopVideo from "@/assets/moments-wolves-oasis.mp4.asset.json";
import momentsTopPoster from "@/assets/moments-wolves-oasis.jpg.asset.json";

const Index = () => {
  return (
    <PageShell>
      <section className="relative overflow-hidden">
        <h1 className="sr-only">
          Central 20158 — Central anime, manga et pop culture japonaise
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
        <div data-banner-depth className="overflow-hidden rounded-2xl border border-white/10 bg-black/40 shadow-2xl">
          <video
            src={momentsTopVideo.url}
            poster={momentsTopPoster.url}
            className="block w-full object-contain"
            style={{ aspectRatio: "1920 / 832" }}
            autoPlay
            loop
            muted
            playsInline
          />
        </div>
      </section>

      <HomeTrailerShowcase />
    </PageShell>
  );
};

export default Index;
