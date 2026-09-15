import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";

const pageStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "ree3franc : anime, manga, cinéma et gaming",
  description: "Toute la culture anime et manga sur ree3franc : cinéma, prochaines sorties, sélections, prépare ta Game Station et explore les jeux et les avantages à venir.",
  url: "https://ree3franc.com/",
};

export default function RootLandingPage() {
  return (
    <PageShell>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(pageStructuredData)}</script>
      </Helmet>

    </PageShell>
  );
}
