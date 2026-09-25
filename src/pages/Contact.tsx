import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { Textarea } from "@/components/ui/textarea";
import { Mail, MessageSquare, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import leftCharacter from "@/assets/contact-left-character.png";
import rightCharacter from "@/assets/contact-right-character.png";

const floatingPortraitBase =
  "pointer-events-none absolute top-0 hidden md:block w-[180px] lg:w-[210px] xl:w-[230px] rounded-[2rem] border border-white/15 bg-white/[0.05] p-2 backdrop-blur-xl shadow-[0_24px_80px_-28px_rgba(0,0,0,0.75),0_0_26px_rgba(232,121,249,0.18),0_0_26px_rgba(34,211,238,0.16)]";

const Contact = () => {
  const { toast } = useToast();
  return (
    <PageShell>
      <section className="container mx-auto px-4 lg:px-8 py-16">
        <div className="relative mx-auto mb-10 aspect-video max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-transparent shadow-[0_24px_80px_-28px_rgba(0,0,0,0.75)]" data-testid="contact-hero-image">
          <img
            src="/nous-ecrire-pixverse-transparent.png"
            alt="Illustration de la page Nous écrire"
            className="block h-full w-full object-contain"
          />
          <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_0_10px_rgba(255,255,255,0.14),inset_0_0_26px_rgba(34,211,238,0.22)]" />
        </div>
        <div className="relative mx-auto max-w-5xl pt-24 lg:pt-28" data-testid="contact-page-shell">
          <div className={`${floatingPortraitBase} left-0 -translate-x-[22%] -translate-y-[20%] animate-[float_7s_ease-in-out_infinite]`} data-testid="contact-left-character-overlay">
            <div className="relative overflow-hidden rounded-[1.5rem]">
              <img
                src={leftCharacter}
                alt="Portrait premium gauche"
                className="h-[220px] w-full object-cover scale-[1.08] contrast-[1.06] saturate-[1.12] brightness-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
              <div className="absolute inset-0 opacity-30 mix-blend-screen bg-[linear-gradient(115deg,transparent_12%,rgba(255,255,255,0.26)_24%,transparent_38%,transparent_60%,rgba(255,255,255,0.18)_72%,transparent_86%)] animate-[shimmer_9s_linear_infinite]" />
              <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_22%_22%,rgba(255,120,220,0.28),transparent_28%),radial-gradient(circle_at_80%_32%,rgba(34,211,238,0.22),transparent_26%)] animate-pulse-glow" />
            </div>
          </div>

          <div className={`${floatingPortraitBase} right-0 translate-x-[22%] -translate-y-[20%] animate-[float_8s_ease-in-out_infinite]`} data-testid="contact-right-character-overlay">
            <div className="relative overflow-hidden rounded-[1.5rem]">
              <img
                src={rightCharacter}
                alt="Portrait premium droite"
                className="h-[220px] w-full object-cover scale-[1.08] contrast-[1.06] saturate-[1.12] brightness-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
              <div className="absolute inset-0 opacity-30 mix-blend-screen bg-[linear-gradient(115deg,transparent_12%,rgba(255,255,255,0.26)_24%,transparent_38%,transparent_60%,rgba(255,255,255,0.18)_72%,transparent_86%)] animate-[shimmer_10s_linear_infinite]" />
              <div className="absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_78%_20%,rgba(255,120,220,0.28),transparent_28%),radial-gradient(circle_at_18%_34%,rgba(34,211,238,0.22),transparent_26%)] animate-pulse-glow" />
            </div>
          </div>

          <div className="mx-auto max-w-md">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast({ title: "Message transmis", description: "ree3franc te répond rapidement." });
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
