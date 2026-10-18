import { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { PremiumBorders } from "./PremiumBorders";
import { BorderBackground } from "./BorderBackground";
import { SiteModeAtmosphere } from "./SiteModeAtmosphere";
import { SiteModeExperienceBar } from "./SiteModeExperienceBar";
import { SiteSoundButton } from "./SiteSoundButton";

export const PageShell = ({ children, className = "", hideSoundButton = false }: { children: ReactNode; className?: string; hideSoundButton?: boolean }) => (
  <>
    <BorderBackground />
    <PremiumBorders />
    {!hideSoundButton && <SiteSoundButton />}
    <Navbar />
    <SiteModeExperienceBar />
    <div className="theme-shell min-h-screen flex flex-col relative z-0" style={{ background: "transparent" }} data-testid="page-shell">
      <SiteModeAtmosphere />
      <main className={`theme-main-content site-rgb-controls flex-1 ${className}`}>{children}</main>
    </div>
  </>
);
