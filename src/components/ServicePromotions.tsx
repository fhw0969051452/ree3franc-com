import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/LocaleContext";
import { SERVICE_LINKS, SERVICE_LOGO, PARTNER_LABELS } from "@/lib/serviceLinks";

export function ServicePromotions({ partners = false }: { partners?: boolean }) {
  const { locale, t } = useLocale();
  const prefix = locale === "fr" ? "" : `/${locale}`;
  return (
    <section className="border-y border-border bg-background/90 py-10" aria-label={PARTNER_LABELS[locale]}>
      <div className="container mx-auto px-4">
        {!partners && <h2 className="mb-6 text-xl font-bold text-foreground">Central 20158 · {PARTNER_LABELS[locale]}</h2>}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_LINKS.map(service => <article key={service.path} className="flex flex-col items-start gap-4 border-b border-border pb-6">
            <img src={SERVICE_LOGO} alt="Central 20158" className="h-20 w-20 rounded-lg object-contain" loading="lazy" width={80} height={80} onError={event => { const image = event.currentTarget; if (!image.src.endsWith("/central-app-192-v26.png")) image.src = "/central-app-192-v26.png"; }} />
            <h3 className="text-lg font-semibold text-foreground">{t(service.key)}</h3>
            <Button asChild variant="outline" className="max-w-full whitespace-normal text-start"><Link to={`${prefix}${service.path}`}>{t(service.key)}<ArrowUpRight aria-hidden="true" /></Link></Button>
          </article>)}
        </div>
        {!partners && <Button asChild variant="link" className="mt-4"><Link to={`${prefix}/partenaires`}>{PARTNER_LABELS[locale]}<ArrowUpRight aria-hidden="true" /></Link></Button>}
      </div>
    </section>
  );
}