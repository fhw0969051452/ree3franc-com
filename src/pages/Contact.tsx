import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Textarea } from "@/components/ui/textarea";
import { ExternalLink, Mail, MessageSquare, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import contactHero from "@/assets/contact-hero.webp.asset.json";
import contactVideo from "@/assets/videos/contact-effects-v2.webm.asset.json";
import { DecorativeVideo } from "@/components/DecorativeVideo";

const ENGINES = [
  { id: "unity", name: "Unity", url: "https://unity.com/fr", domain: "unity.com", color: "#222c37", text: "Un moteur polyvalent pour créer des jeux 2D, 3D, mobiles et immersifs, avec une grande communauté et de nombreuses ressources pour apprendre." },
  { id: "unreal", name: "Unreal Engine", url: "https://www.unrealengine.com/", domain: "unrealengine.com", color: "#0e1128", text: "Un moteur de référence pour le rendu temps réel, les jeux ambitieux, le cinéma et les visualisations, accessible gratuitement au public." },
] as const;

const Contact = () => {
  const { toast } = useToast();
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
        <div className="relative mx-auto max-w-5xl pt-8" data-testid="contact-page-shell">


          <div className="mx-auto max-w-md">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast({ title: "Message transmis", description: "Central 20158 te répond rapidement." });
                (e.target as HTMLFormElement).reset();
              }}
              className="contact-form-exclude trailer-no-theme tilt-card space-y-5 p-6 rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/15 shadow-[0_24px_80px_-28px_rgba(0,0,0,0.75)]"
              data-testid="contact-form"
            >
              <div className="relative space-y-2">
                <Input id="email" type="email" required className="bg-white/[0.05] border-white/15 backdrop-blur-md pl-10" data-testid="contact-email-input" />
                <Mail className="field-icon pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" aria-hidden="true" data-testid="contact-email-icon" />
              </div>
              <div className="space-y-2 relative">
                <Textarea id="message" required rows={9} placeholder="Ton message, ta question ou ta demande..." className="min-h-[220px] bg-white/[0.05] border-white/15 backdrop-blur-md" data-testid="contact-message-input" />
                <MessageSquare className="field-icon pointer-events-none absolute right-3 bottom-7 h-4 w-4" aria-hidden="true" data-testid="contact-message-icon" />
              </div>
              <div className="pt-1">
                <Button type="submit" size="icon" aria-label="Envoyer" className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 backdrop-blur-md text-white [&_svg]:m-0" data-testid="contact-submit-button">
                  <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Button>
              </div>
            </form>
          </div>

          <aside className="shop-pearl mx-auto mt-10 max-w-3xl space-y-4 rounded-2xl p-6 text-neutral-900" data-testid="contact-welcome">
            <h2 className="shop-pearl-text text-2xl">Central 20158 édite prochainement des jeux et des films</h2>
            <p className="text-sm leading-relaxed">
              Central 20158 prépare ses prochaines créations : des jeux vidéo et des films. Pour suivre l'aventure,
              vous pouvez nous rejoindre dès maintenant et choisir la place qui vous convient.
            </p>
            <ul className="grid gap-2 text-sm sm:grid-cols-3">
              <li className="rounded-xl border border-black/10 bg-white/60 p-3"><strong>Simple visiteur</strong><br />Découvrez nos univers, nos vidéos et nos actualités librement.</li>
              <li className="rounded-xl border border-black/10 bg-white/60 p-3"><strong>Membre</strong><br />Rejoignez la communauté, participez et soutenez nos projets.</li>
              <li className="rounded-xl border border-black/10 bg-white/60 p-3"><strong>Partenaire</strong><br />Collaborez avec nous sur la création, la diffusion et la promotion.</li>
            </ul>
            <p className="text-sm leading-relaxed">
              Les marques commerciales qui ont une demande de prospection ou de mise en avant réservée peuvent se
              proposer en nous écrivant avec le formulaire ci-dessus. Elles sont les bienvenues et peuvent participer
              si elles le souhaitent. Chaque demande est étudiée avec soin.
            </p>
          </aside>

          <section className="mx-auto mt-10 max-w-5xl space-y-4" data-testid="contact-engines">
            <h2 className="shop-pearl-text text-center text-xl">Les outils pour créer et développer</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {ENGINES.map((e) => (
                <article key={e.id} className="shop-pearl flex flex-col gap-3 rounded-2xl p-5 text-neutral-900" data-testid={`contact-engine-${e.id}`}>
                  <div className="flex items-center gap-3">
                    <img src={`https://www.google.com/s2/favicons?domain=${e.domain}&sz=128`} alt={`Logo ${e.name}`} width={48} height={48} loading="lazy" referrerPolicy="no-referrer" className="h-12 w-12 rounded-xl bg-white object-contain p-1 shadow" />
                    <div><h3 className="shop-pearl-text text-lg">{e.name}</h3><p className="text-xs text-neutral-600">{e.domain}</p></div>
                  </div>
                  <div className="rounded-xl p-4 text-sm leading-relaxed text-white" style={{ background: e.color }}>{e.text}</div>
                  <a href={e.url} target="_blank" rel="noopener noreferrer" className="shop-rgb-button mt-auto inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold"><span>Visiter {e.domain}</span><ExternalLink className="h-4 w-4" /></a>
                </article>
              ))}
            </div>
            <p className="shop-pearl rounded-2xl p-4 text-center text-sm leading-relaxed text-neutral-900">
              Merci à Unity et à Unreal Engine de proposer au public des outils pour créer et développer. Grâce à eux,
              chacun peut imaginer, apprendre et donner vie à ses jeux et à ses films.
            </p>
          </section>
        </div>
      </section>
    </PageShell>
  );
};

export default Contact;
