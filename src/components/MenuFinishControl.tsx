import { useEffect, useState } from "react";
import { Gem, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/contexts/LocaleContext";
import { menuText } from "@/lib/menuI18n";

import { MENU_FINISH_KEY, readMenuFinishes, type MenuFinish } from "@/lib/menuDefaults";
type Finish = MenuFinish;
const KEY = MENU_FINISH_KEY;

export function MenuFinishControl() {
  const { locale } = useLocale();
  const m = (k: Parameters<typeof menuText>[1]) => menuText(locale, k);
  const [open, setOpen] = useState(false);
  const [finishes, setFinishes] = useState<{ buttons: Finish; carousel: Finish }>(() => {
    try {
      return readMenuFinishes(localStorage.getItem(KEY));
    } catch { return readMenuFinishes(null); }
  });

  useEffect(() => {
    document.documentElement.dataset.buttonFinish = finishes.buttons;
    document.documentElement.dataset.carouselFinish = finishes.carousel;
    try { localStorage.setItem(KEY, JSON.stringify(finishes)); } catch { /* browser storage unavailable */ }
  }, [finishes]);

  return <>
    <Button type="button" variant="ghost" size="icon" className="capture-pill shrink-0" aria-label={m("finish")} title={m("finish")} aria-expanded={open} onClick={() => setOpen((value) => !value)} data-testid="menu-finish-trigger">
      <Gem className="h-5 w-5" />
    </Button>
    {open && <div className="menu-finish-options basis-full space-y-3 pt-3" role="group" aria-label={m("finish")}>
      {(["buttons", "carousel"] as const).map((target) => <div key={target} className="flex flex-wrap items-center gap-2">
        <span className="w-full text-xs font-semibold">{m(target)}</span>
        {(["dark", "pearl"] as const).map((finish) => <Button key={finish} type="button" variant="ghost" size="icon" className="capture-pill" aria-label={m(finish)} title={m(finish)} aria-pressed={finishes[target] === finish} data-testid={`finish-${target}-${finish}`} onClick={() => setFinishes((previous) => ({ ...previous, [target]: finish }))}>
          {finish === "pearl" ? <Gem className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>)}
      </div>)}
    </div>}
  </>;
}
