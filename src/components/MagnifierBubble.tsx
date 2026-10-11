import { useEffect, useState } from "react";
import { ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isMagnifierEnabled, setMagnifierEnabled } from "./MagnifierLens";

/** Bouton du dock : active ou coupe la loupe ronde de zoom à la roulette. */
export const MagnifierBubble = () => {
  const [on, setOn] = useState(isMagnifierEnabled);

  useEffect(() => {
    const handler = (e: Event) => setOn((e as CustomEvent<boolean>).detail !== false);
    window.addEventListener("magnifier-toggle", handler);
    return () => window.removeEventListener("magnifier-toggle", handler);
  }, []);

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={on ? "Désactiver la loupe de zoom" : "Activer la loupe de zoom"}
      aria-pressed={on}
      title={on ? "Loupe active : roulette pour zoomer" : "Activer la loupe"}
      onClick={() => setMagnifierEnabled(!on)}
      className={on ? "text-primary" : "opacity-70"}
    >
      <ZoomIn className="h-5 w-5" />
    </Button>
  );
};

export default MagnifierBubble;
