import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";

export default function Podium() {
  return (
    <PageShell className="actualites-monochrome">
      <Helmet>
        <title>Podium Central 20158</title>
      </Helmet>
    </PageShell>
  );
}

// podium cleanup
