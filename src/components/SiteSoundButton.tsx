import "./BorderBackground.css";
import { AudioLines, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/LocaleContext";
import { setSiteSoundEnabled, unlockSiteSound, useSiteSound } from "@/lib/siteSound";

/** Bouton volume du site (même bouton que les lecteurs) : coupe ou rétablit le son des vidéos de fond. */
export function SiteSoundButton() {
  const { locale } = useLocale();
  const { enabled, blocked, available } = useSiteSound();
  if (!available) return null;
  const fr = locale === "fr";
  const silent = !enabled || blocked;
  const label = blocked
    ? (fr ? "Activer le son" : "Turn sound on")
    : enabled
      ? (fr ? "Couper le son" : "Mute sound")
      : (fr ? "Activer le son" : "Turn sound on");
  return (
    <Button
      type="button"
      size="icon"
      variant="glass"
      className="site-sound-button sound-orb-btn rgb-color-exclusion h-11 w-11 rounded-full"
      data-site-sound-toggle
      data-testid="site-sound-toggle"
      aria-label={label}
      aria-pressed={!silent}
      title={label}
      onClick={() => {
        if (blocked) unlockSiteSound();
        else setSiteSoundEnabled(!enabled);
      }}
    >
      {silent ? <VolumeX className="h-5 w-5" /> : <AudioLines className="h-5 w-5" />}
    </Button>
  );
}

export default SiteSoundButton;
