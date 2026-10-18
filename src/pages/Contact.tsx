import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Textarea } from "@/components/ui/textarea";
import { Mail, MessageSquare, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import contactHero from "@/assets/contact-hero.webp.asset.json";
import contactVideo from "@/assets/videos/contact-street-loop.webm.asset.json";
import { DecorativeVideo } from "@/components/DecorativeVideo";


const Contact = () => {
  const { toast } = useToast();
  return (
    <PageShell>
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <div data-banner-depth className="relative mx-auto mb-10 aspect-video max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-transparent shadow-[0_24px_80px_-28px_rgba(0,0,0,0.75)]" data-testid="contact-hero-image">
          <DecorativeVideo
            src={contactVideo.url}
            poster={contactHero.url}
            label="Illustration de la page Nous écrire"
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
        </div>
      </section>
    </PageShell>
  );
};

export default Contact;
