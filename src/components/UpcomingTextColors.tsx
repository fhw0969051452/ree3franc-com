import { useEffect, useRef, useState, type ReactNode } from "react";
import { Palette, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLocale } from "@/contexts/LocaleContext";

const STORAGE_KEY = "central20158.upcoming.text-color";
const LABELS: Record<string, [string, string]> = {
  fr: ["Couleur du texte", "Blanc par défaut"], en: ["Text colour", "Default white"],
  es: ["Color del texto", "Blanco predeterminado"], de: ["Textfarbe", "Standardweiß"],
  it: ["Colore del testo", "Bianco predefinito"], pt: ["Cor do texto", "Branco padrão"],
  ja: ["文字色", "標準の白"], zh: ["文字颜色", "默认白色"], ko: ["글자 색상", "기본 흰색"],
  ar: ["لون النص", "الأبيض الافتراضي"], hi: ["पाठ का रंग", "डिफ़ॉल्ट सफ़ेद"],
  ru: ["Цвет текста", "Белый по умолчанию"], tr: ["Metin rengi", "Varsayılan beyaz"],
  nl: ["Tekstkleur", "Standaard wit"], pl: ["Kolor tekstu", "Domyślny biały"],
  id: ["Warna teks", "Putih bawaan"], th: ["สีข้อความ", "สีขาวเริ่มต้น"],
  vi: ["Màu chữ", "Trắng mặc định"],
};

const SEEN_KEY = "central20158.upcoming.text-color-intro";
const INTRO_DELAY_MS = 900;

export default function UpcomingTextColors({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  const [colour, setColour] = useState(() => {
    try {
      const stored = Number(localStorage.getItem(STORAGE_KEY));
      return Number.isInteger(stored) && stored >= 0 && stored < 20 ? stored : 0;
    } catch { return 0; }
  });
  const [open, setOpen] = useState(false);
  const introShown = useRef(false);
  const [title, defaultLabel] = LABELS[locale] ?? LABELS.fr;

  // Propose the palette automatically once per page visit, so visitors notice the option.
  useEffect(() => {
    if (introShown.current) return;
    introShown.current = true;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch { /* Offer the palette even if storage is blocked. */ }
    if (seen) return;
    const timer = window.setTimeout(() => setOpen(true), INTRO_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const select = (next: number) => {
    setColour(next);
    try { localStorage.setItem(STORAGE_KEY, String(next)); } catch { /* Keep session choice. */ }
  };
  return (
    <div className="upcoming-text-preferences" data-text-colour={colour}>
      <div className="mb-3 flex items-center justify-end gap-2">
        <span className="rgb-color-exclusion text-xs font-medium text-white/70" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.6)" }}>
          {title}
        </span>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="chrome-rgb-pill rgb-color-exclusion" aria-label={title} title={title} data-testid="upcoming-text-colours">
              <Palette className="h-5 w-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="upcoming-colour-picker z-[100] w-64" aria-label={title}>
            <h2 className="mb-3 text-sm font-semibold">{title}</h2>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 20 }, (_, index) => (
                <Button key={index} variant="ghost" size="icon" className="upcoming-colour-swatch rgb-color-exclusion h-8 w-8 rounded-full" data-text-colour={index} aria-label={index === 0 ? defaultLabel : `${title} ${index + 1}`} title={index === 0 ? defaultLabel : `${title} ${index + 1}`} aria-pressed={colour === index} onClick={() => select(index)}>
                  {colour === index && <Check className="h-4 w-4" />}
                </Button>
              ))}
            </div>
            <Button variant="ghost" size="sm" className="rgb-color-exclusion mt-3 w-full" onClick={() => select(0)}>{defaultLabel}</Button>
          </PopoverContent>
        </Popover>
      </div>
      {children}
    </div>
  );
}