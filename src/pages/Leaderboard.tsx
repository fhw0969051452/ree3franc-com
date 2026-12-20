import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { SITE_BRAND } from "@/lib/seoI18n";

export default function Podium() {
  return (
    <PageShell className="actualites-monochrome">
      <Helmet>
        <title>Classement de la communauté | {SITE_BRAND}</title>
        <meta name="description" content={`Consultez le classement de la communauté ${SITE_BRAND}.`} />
      </Helmet>
    </PageShell>
  );
}

// podium cleanup
