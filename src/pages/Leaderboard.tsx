import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";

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
      </section>
    </PageShell>
  );
}
