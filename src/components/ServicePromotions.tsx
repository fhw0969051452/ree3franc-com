import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/LocaleContext";
import { SERVICE_LINKS, PARTNER_LABELS } from "@/lib/serviceLinks";
import { DecorativeVideo } from "@/components/DecorativeVideo";
import { SERVICE_MEDIA } from "@/lib/serviceMedia";
import { ServiceBannerBackdrop } from "@/components/ServiceBannerBackdrop";
import { SERVICE_CARD_CLIPS } from "@/lib/selectionBannerMedia";

export function ServicePromotions({ partners = false, videoBackdrop = false }: { partners?: boolean; videoBackdrop?: boolean }) {
  const { locale, t } = useLocale();
  const prefix = locale === "fr" ? "" : `/${locale}`;
  return (
    <section className="pearl-edge-banner relative isolate overflow-hidden py-16" aria-label={PARTNER_LABELS[locale]}>
      <div className="container relative z-10 mx-auto px-4">
        {!partners && <h2 className="mb-8 text-2xl font-bold text-foreground">Central 20158 · {PARTNER_LABELS[locale]}</h2>}
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_LINKS.map((service, i) => <article key={service.path} className="flex flex-col items-start gap-5 border-b border-border pb-8">
            <DecorativeVideo src={SERVICE_MEDIA[service.key].video} fallbackSrc={SERVICE_MEDIA[service.key].fallback} poster={SERVICE_MEDIA[service.key].poster} label={t(service.key)} className="aspect-video w-full rounded-lg object-contain" testId={`service-video-${service.key}`} />
            {videoBackdrop && SERVICE_CARD_CLIPS[i] && <DecorativeVideo src={SERVICE_CARD_CLIPS[i].src} poster={SERVICE_CARD_CLIPS[i].poster} label={SERVICE_CARD_CLIPS[i].name} className="h-auto w-full max-w-60 self-center rounded-lg object-contain" testId={`service-clip-${service.key}`} />}
            <h3 className="text-xl font-semibold text-foreground">{t(service.key)}</h3>
            <Button asChild variant="outline" className="capture-pill max-w-full whitespace-normal text-start"><Link to={`${prefix}${service.path}`}><span className="capture-pill-text">{t(service.key)}</span><ArrowUpRight aria-hidden="true" /></Link></Button>
          </article>)}
        </div>
        {!partners && <div className="mt-6 flex flex-col items-center gap-4" data-testid="services-partners-centre">
          <Button asChild variant="outline" className="capture-pill"><Link to={`${prefix}/partenaires`}><span className="capture-pill-text">{PARTNER_LABELS[locale]}</span><ArrowUpRight aria-hidden="true" /></Link></Button>
          {videoBackdrop && <ServiceBannerBackdrop className="pointer-events-none relative w-full max-w-60 overflow-hidden rounded-xl" fit="object-contain" />}
        </div>}
      </div>
    </section>
  );
}