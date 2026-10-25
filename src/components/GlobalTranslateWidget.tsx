import { useState } from "react";
import { Globe, X } from "lucide-react";
import { useGamification } from "@/contexts/GamificationContext";
import { cn } from "@/lib/utils";
import { useLocale } from "@/contexts/LocaleContext";
import { UI_LANGUAGES } from "@/lib/uiI18n";
import type { Locale } from "@/lib/seoI18n";

export function GlobalTranslateWidget() {
  const [open, setOpen] = useState(false);
  const { locale, setLocale, t } = useLocale();
  const { incrementQuest, unlockAchievement } = useGamification();

  const handleSwitch = (code: Locale) => {
    setLocale(code);
    incrementQuest("translate_item");
    unlockAchievement("translate_item");
    setOpen(false);
  };

  return (
    <div className="fixed bottom-[150px] right-3 z-[100] flex flex-col items-end sm:right-4 md:bottom-[165px] md:right-6 lg:bottom-[96px] lg:right-6">
      {open ? (
        <div
          className="dock-popup global-language-panel glass3d-panel glass3d-surface mb-3 flex flex-col gap-2 rounded-2xl p-4 animate-in fade-in slide-in-from-bottom-5"
          data-panel-key="traduire-le-site"
          data-testid="global-language-panel"
        >
          <div className="flex cursor-move items-center justify-between mb-2 gap-8" data-panel-drag-handle>
             <span className="text-xs font-bold uppercase tracking-wider text-white/70 drop-shadow-md">{t("chooseLanguage")}</span>
            <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex flex-col gap-1 max-h-[60vh] overflow-y-auto">
            {UI_LANGUAGES.map(lang => {
              const code = lang.code;
              return (
                <button
                  key={code}
                  onClick={() => handleSwitch(code)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-2 text-sm text-left transition-colors",
                    locale === code ? "bg-fuchsia-500/30 text-fuchsia-100 border border-fuchsia-500/50 shadow-[0_0_15px_rgba(217,70,239,0.3)]" : "text-white/80 hover:bg-white/10"
                  )}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="group flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-[0_0_30px_rgba(255,255,255,0.05)] backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-white/10 hover:shadow-[0_0_30px_rgba(56,189,248,0.2)]"
          title={t("chooseLanguage")}
          data-testid="global-translate-fab"
        >
          <div className="relative flex h-8 w-8 items-center justify-center [transform-style:preserve-3d] animate-[spin_8s_linear_infinite]">
            <div className="absolute inset-0 rounded-full border-[1.5px] border-sky-400/70 shadow-[0_0_10px_rgba(56,189,248,0.5)] [transform:rotateX(60deg)] group-hover:border-sky-300 transition-colors" />
            <div className="absolute inset-0 rounded-full border-[1.5px] border-fuchsia-400/70 shadow-[0_0_10px_rgba(232,121,249,0.5)] [transform:rotateY(60deg)] group-hover:border-fuchsia-300 transition-colors" />
            <Globe className="absolute inset-0 m-auto h-5 w-5 text-white/80 animate-pulse drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]" strokeWidth={1.5} />
          </div>
        </button>
      )}
    </div>
  );
}
