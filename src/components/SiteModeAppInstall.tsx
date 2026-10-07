import { useState } from "react";
import { Download, ExternalLink, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function SiteModeAppInstall() {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const install = async () => {
    const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    if (installed) { setNotice("L’application est déjà ouverte en mode installé."); return; }
    const event = (window as Window & { __lovanetInstallEvent?: InstallEvent | null }).__lovanetInstallEvent;
    if (event && window.self === window.top) {
      setBusy(true);
      try {
        await event.prompt();
        const choice = await event.userChoice;
        (window as Window & { __lovanetInstallEvent?: InstallEvent | null }).__lovanetInstallEvent = null;
        setNotice(choice.outcome === "accepted" ? "Installation acceptée." : "Installation annulée.");
      } catch { setNotice("Ouvrez le menu du navigateur puis choisissez Installer l’application."); }
      finally { setBusy(false); }
      return;
    }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    setNotice(window.self !== window.top
      ? "Ouvrez le site publié avec le bouton ci-dessous, puis installez-le depuis votre navigateur."
      : ios ? "Dans Safari : Partager → Sur l’écran d’accueil → Ajouter."
      : "Dans Chrome ou Edge : menu ⋮ → Installer l’application ou Ajouter à l’écran d’accueil.");
  };
  return <div className="site-mode-app flex flex-wrap items-center gap-4 px-4 py-3 sm:px-6" data-testid="site-mode-app">
    <img src="/central-app-192-v26.png" width={56} height={56} alt="" className="h-14 w-14 shrink-0 rounded-lg" />
    <div className="min-w-0 flex-1"><h3 className="flex items-center gap-2 text-base font-bold"><Smartphone className="h-4 w-4" />Application Central 20158</h3><p className="mt-1 text-sm">Android · iPhone · iPad</p></div>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" className="gap-2" onClick={install} disabled={busy} data-testid="site-mode-install"><Download className="h-4 w-4" />Installer l’application</Button>
      <Button asChild variant="outline" className="gap-2"><a href="https://ree-3.com" target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Ouvrir le site publié</a></Button>
    </div>
    {notice && <p role="status" className="w-full text-sm font-semibold">{notice}</p>}
  </div>;
}