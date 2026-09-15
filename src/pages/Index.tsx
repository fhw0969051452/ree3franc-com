import { PageShell } from "@/components/PageShell";
import HomeTrailerShowcase from "@/components/HomeTrailerShowcase";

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

      <HomeTrailerShowcase />

    </PageShell>
  );
};

export default Index;
