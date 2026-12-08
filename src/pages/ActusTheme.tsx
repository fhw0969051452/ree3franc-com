import { useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { PageShell } from "@/components/PageShell";
import { NewsThemePage } from "@/components/NewsThemes";
import { NewsTranslationProvider, NewsLanguageBar } from "@/components/news/NewsTranslation";

/** Page de thème masquée : accessible uniquement depuis la liste du bouton Thèmes, non indexée. */
export default function ActusTheme() {
  const { themeId = "" } = useParams();
  return (
    <NewsTranslationProvider><PageShell>
      <Helmet><meta name="robots" content="noindex,nofollow" /></Helmet>
      <div className="px-4 pt-28"><NewsLanguageBar /></div>
      <NewsThemePage themeId={themeId} />
    </PageShell></NewsTranslationProvider>
  );
}
