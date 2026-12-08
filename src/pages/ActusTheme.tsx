import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { NewsThemePage } from "@/components/NewsThemes";

/** Page de thème masquée : accessible uniquement depuis la liste du bouton Thèmes, non indexée. */
export default function ActusTheme() {
  const { themeId = "" } = useParams();
  return (
    <PageShell>
      <Helmet><meta name="robots" content="noindex,nofollow" /></Helmet>
      <NewsThemePage themeId={themeId} />
    </PageShell>
  );
}
