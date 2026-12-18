import { useEffect, useRef, useState } from "react";
import { ImagePlus, Check, X } from "lucide-react";
import { IMAGE_THEME_EVENT, allImageThemes, importImageTheme, readImageThemeCode, removeCustomTheme, saveImageTheme } from "@/lib/imageMenuTheme";

/** Image themes in the colour panel: built-in pictures, free mode from an imported picture, and a code field. */
export function ImageThemePicker() {
  const [themes, setThemes] = useState(allImageThemes);
  const [active, setActive] = useState(readImageThemeCode);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const sync = () => { setThemes(allImageThemes()); setActive(readImageThemeCode()); };
    window.addEventListener(IMAGE_THEME_EVENT, sync);
    return () => window.removeEventListener(IMAGE_THEME_EVENT, sync);
  }, []);
  const apply = (c: string) => { setError(""); saveImageTheme(active === c ? "" : c); };
  return (
    <div className="mb-2 rounded-lg border border-border p-2" data-testid="image-theme-picker">
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground">Thèmes image</p>
      <div className="grid grid-cols-3 gap-1.5">
        {themes.map((t) => (
          <div key={t.code} className="relative">
            <button type="button" data-no-glass aria-pressed={active === t.code} title={t.code} onClick={() => apply(t.code)}
              className="block w-full overflow-hidden rounded-md border border-border text-left">
              <img src={t.url} alt="" className="h-10 w-full object-cover" loading="lazy" />
              <span className="flex items-center justify-between px-1 text-[10px] font-semibold text-foreground">{t.code}{active === t.code && <Check className="h-3 w-3" />}</span>
            </button>
            {t.code.startsWith("LIBRE") && (
              <button type="button" data-no-glass aria-label={`Supprimer ${t.code}`} onClick={() => removeCustomTheme(t.code)}
                className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"><X className="h-3 w-3" /></button>
            )}
          </div>
        ))}
      </div>
      <button type="button" data-no-glass aria-label="Mode libre : importer une image" title="Mode libre : importer une image" onClick={() => input.current?.click()}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-border px-2 py-1.5 text-xs font-semibold text-foreground">
        <ImagePlus className="h-4 w-4" />
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        try { await importImageTheme(f); setError(""); } catch { setError("Image illisible."); }
      }} />
      <form className="mt-2 flex gap-1" onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase();
        if (allImageThemes().some((t) => t.code === c)) { saveImageTheme(c); setCode(""); setError(""); } else setError("Code inconnu sur cet appareil."); }}>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (ex. IMG-02)" aria-label="Code du thème image"
          className="min-w-0 flex-1 rounded-md border border-border bg-transparent px-2 py-1 text-xs text-foreground" />
        <button type="submit" data-no-glass className="rounded-md border border-border px-2 text-xs font-semibold text-foreground">OK</button>
      </form>
      {error && <p className="mt-1 text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
