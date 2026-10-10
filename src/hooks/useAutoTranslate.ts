import { useEffect, useState } from "react";
import { useLocale } from "@/contexts/LocaleContext";
import { translateFree } from "@/lib/freeTranslate";

/** Translate a catalogue text into the menu language with the free browser-side translator. */
export function useAutoTranslate(text: string): string {
  const { locale } = useLocale();
  const [out, setOut] = useState(text);
  useEffect(() => {
    setOut(text);
    if (!text || locale === "en") return;
    let alive = true;
    translateFree([text], locale).then(map => { if (alive) setOut(map[text.trim()] || text); }).catch(() => undefined);
    return () => { alive = false; };
  }, [text, locale]);
  return out;
}
