import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";

export default function Podium() {
  return (
    <PageShell className="actualites-monochrome">
      <Helmet>
        <title>Podium ree3franc</title>
      </Helmet>

      <section className="container mx-auto px-4 lg:px-8 py-12 md:py-20 max-w-5xl" />
    </PageShell>
  );
}
