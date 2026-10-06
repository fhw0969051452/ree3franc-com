import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";

const pageStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Central 20158 : anime, manga, cinéma et gaming",
  description: "Central 20158",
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
