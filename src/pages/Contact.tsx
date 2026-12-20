import { PageShell } from "@/components/PageShell";
import contactHero from "@/assets/contact-hero.webp.asset.json";
import contactVideo from "@/assets/videos/contact-effects-v2.webm.asset.json";
import { DecorativeVideo } from "@/components/DecorativeVideo";

const Contact = () => {
  return (
    <PageShell>
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <div data-banner-depth className="relative mx-auto mb-10 aspect-video max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-transparent shadow-[0_24px_80px_-28px_rgba(0,0,0,0.75)]" data-testid="contact-hero-image">
          <DecorativeVideo
            src={contactVideo.url}
            poster={contactHero.url}
            label="Illustration de la page Contact"
            className="block h-full w-full object-contain"
            testId="contact-hero-video"
          />
          <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_10px_rgba(255,255,255,0.14),inset_0_0_26px_rgba(34,211,238,0.22)]" />
        </div>
        <div className="relative mx-auto max-w-3xl pt-8" data-testid="contact-page-shell">
          <header className="mb-8">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-3">Contact</p>
            <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tight">Nous écrire</h1>
          </header>
          <section className="shop-pearl space-y-4 rounded-2xl p-6 text-neutral-900" aria-labelledby="contact-status-title">
            <h2 id="contact-status-title" className="shop-pearl-text text-2xl">Le formulaire de contact n’est pas opérationnel</h2>
            <p className="text-sm leading-relaxed">
              Aucun service ne reçoit les messages envoyés depuis cette page. Pour éviter de vous faire croire qu’une
              demande a été transmise, le formulaire est désactivé. N’y saisissez pas d’informations personnelles.
            </p>
            <p className="text-sm leading-relaxed">
              Consultez la <a href="/a-propos.html" className="underline underline-offset-2">présentation du site</a> et
              les <a href="/legals" className="underline underline-offset-2">informations légales</a>.
            </p>
          </section>
        </div>
      </section>
    </PageShell>
  );
};

export default Contact;
