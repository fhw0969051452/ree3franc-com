import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";
import { Navbar } from "./Navbar";
import { PremiumBorders } from "./PremiumBorders";
import { BorderBackground } from "./BorderBackground";
import { SiteModeAtmosphere } from "./SiteModeAtmosphere";
import { SiteSoundButton } from "./SiteSoundButton";

const SiteModeExperienceBar = lazy(() => import("./SiteModeExperienceBar"));

export const PageShell = ({ children, className = "", hideSoundButton = false, hideSiteModeExperienceBar = false }: { children: ReactNode; className?: string; hideSoundButton?: boolean; hideSiteModeExperienceBar?: boolean }) => {
  const [hasSiteMode, setHasSiteMode] = useState(() => typeof document !== "undefined" && Boolean(document.documentElement.dataset.siteMode));

  useEffect(() => {
    const sync = () => setHasSiteMode(Boolean(document.documentElement.dataset.siteMode));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-site-mode"] });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <BorderBackground />
      <PremiumBorders />
      {!hideSoundButton && <SiteSoundButton />}
      <Navbar />
      {!hideSiteModeExperienceBar && hasSiteMode && (
        <Suspense fallback={null}><SiteModeExperienceBar /></Suspense>
      )}
      <div className="theme-shell min-h-screen flex flex-col relative z-0" style={{ background: "transparent" }} data-testid="page-shell">
        <SiteModeAtmosphere />
        <main className={`theme-main-content site-rgb-controls flex-1 ${className}`}>{children}</main>
      </div>
    </>
  );
};
