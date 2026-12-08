import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { translateFree } from "@/lib/freeTranslate";
import NewsPageTranslation from "./NewsPageTranslation";
import { Button } from "@/components/ui/button";

export const NEWS_LANGUAGES = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "ja", label: "日本語" },
  { code: "zh", label: "中文" },
  { code: "ar", label: "العربية" },
  { code: "ko", label: "한국어" },
  { code: "ru", label: "Русский" },
  { code: "nl", label: "Nederlands" },
  { code: "pl", label: "Polski" },
  { code: "tr", label: "Türkçe" },
  { code: "hi", label: "हिन्दी" },
  { code: "sv", label: "Svenska" },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "vi", label: "Tiếng Việt" },
];

type Ctx = {
  lang: string;
  setLang: (lang: string) => void;
  translating: boolean;
  t: (text?: string) => string;
};

const NewsTranslationContext = createContext<Ctx>({
  lang: "fr",
  setLang: () => {},
  translating: false,
  t: (text) => text || "",
});

export function useNewsTranslation() {
  return useContext(NewsTranslationContext);
}

function detectDefaultLang() {
  const stored = typeof window !== "undefined" ? localStorage.getItem("lovanet.news.lang") : null;
  if (stored) return stored;
  const nav = typeof navigator !== "undefined" ? (navigator.language || "fr").slice(0, 2).toLowerCase() : "fr";
  return NEWS_LANGUAGES.some((l) => l.code === nav) ? nav : "fr";
}

export function NewsTranslationProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<string>(detectDefaultLang);
  const [dict, setDict] = useState<Record<string, string>>({});
  const [translating, setTranslating] = useState(false);
  const queue = useRef<Set<string>>(new Set());
  const requested = useRef<Set<string>>(new Set());
  const timer = useRef<number | undefined>(undefined);

  const setLang = useCallback((next: string) => {
    setLangState(next);
    localStorage.setItem("lovanet.news.lang", next);
  }, []);

  useEffect(() => {
    queue.current.clear();
    requested.current.clear();
  }, [lang]);

  const flush = useCallback(async () => {
    const texts = Array.from(queue.current).slice(0, 60);
    if (!texts.length) return;
    texts.forEach((text) => queue.current.delete(text));
    setTranslating(true);
    try {
      const map = await translateFree(texts, lang, { browserOnly: true });
      const next: Record<string, string> = {};
      Object.entries(map).forEach(([original, translated]) => {
        next[`${lang}::${original}`] = translated;
      });
      setDict((prev) => ({ ...prev, ...next }));
    } catch (error) {
      console.error("news translation failed", error);
    } finally {
      setTranslating(false);
      if (queue.current.size) window.setTimeout(flush, 200);
    }
  }, [lang]);

  const schedule = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 320);
  }, [flush]);

  const t = useCallback(
    (text?: string) => {
      const value = (text || "").trim();
      if (!value) return text || "";
      const key = `${lang}::${value}`;
      const cached = dict[key];
      if (cached) return cached;
      if (!requested.current.has(key)) {
        requested.current.add(key);
        queue.current.add(value);
        schedule();
      }
      return text || "";
    },
    [dict, lang, schedule],
  );

  const value = useMemo(() => ({ lang, setLang, translating, t }), [lang, setLang, translating, t]);

  return <NewsTranslationContext.Provider value={value}><NewsPageTranslation>{children}</NewsPageTranslation></NewsTranslationContext.Provider>;
}

export function NewsLanguageBar({ className = "" }: { className?: string }) {
  const { lang, setLang, translating } = useNewsTranslation();
  return (
    <div
      className={`flex flex-wrap items-center gap-2 rounded-[1.4rem] border border-[var(--theme-border-soft)] bg-[rgba(255,255,255,0.04)] px-4 py-3 ${className}`}
      data-testid="news-language-bar"
    >
      <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.26em] text-white/60">
        {translating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Languages className="h-3.5 w-3.5" />}
        Lire dans une autre langue
      </span>
      <div className="flex flex-wrap gap-2">
        {NEWS_LANGUAGES.map((option) => (
           <Button variant="glass"
            key={option.code}
            type="button"
            onClick={() => setLang(option.code)}
            className={`site-rgb-control h-auto px-3 py-1 text-[11px] ${lang === option.code ? "ring-2 ring-primary" : ""}`}
            aria-pressed={lang === option.code}
            data-testid={`news-language-${option.code}`}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
