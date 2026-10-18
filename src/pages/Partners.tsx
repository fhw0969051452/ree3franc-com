import { PageShell } from "@/components/PageShell";
import { ServicePromotions } from "@/components/ServicePromotions";
import { useLocale } from "@/contexts/LocaleContext";
import { PARTNER_LABELS } from "@/lib/serviceLinks";

export default function Partners() {
  const { locale } = useLocale();
  return <PageShell><header className="container mx-auto px-4 pt-32 pb-8"><h1 className="text-3xl font-bold text-foreground">{PARTNER_LABELS[locale]}</h1><p className="mt-4 text-primary">Central 20158</p></header><ServicePromotions partners /></PageShell>;
}