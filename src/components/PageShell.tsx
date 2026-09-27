import { ReactNode } from "react";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { PremiumBorders } from "./PremiumBorders";
import { SiteModeAtmosphere } from "./SiteModeAtmosphere";
import { SiteModeExperienceBar } from "./SiteModeExperienceBar";

export const PageShell = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <>
    <PremiumBorders />
    <Navbar />
    <SiteModeExperienceBar />
    <div className="theme-shell min-h-screen flex flex-col relative z-0" style={{ background: "transparent" }} data-testid="page-shell">
      <SiteModeAtmosphere />
      <main className={`theme-main-content site-rgb-controls flex-1 ${className}`}>{children}</main>
      <Footer />
    </div>
  </>
);
