/**
 * Apparence globale du site (fond, couleur des textes, jour/nuit),
 * partagée avec tous les visiteurs via la table site_appearance (ligne "theme").
 */
import { supabase } from "@/integrations/supabase/client";

export type SiteTheme = { mode: "night" | "day"; background: string | null; text: string | null };
export const SITE_THEME_EVENT = "central20158:site-theme";
const CACHE_KEY = "central20158.site-theme.v1";
const ROW = "theme";
const DEFAULT: SiteTheme = { mode: "night", background: null, text: null };

let theme: SiteTheme = (() => {
  try { const r = localStorage.getItem(CACHE_KEY); if (r) return { ...DEFAULT, ...JSON.parse(r) }; } catch { /* ignore */ }
  return DEFAULT;
})();

const hexToHsl = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

export const applySiteTheme = (t: SiteTheme = theme) => {
  const root = document.documentElement;
  const day = t.mode === "day";
  const bg = t.background ?? (day ? "#eef2f0" : null);
  const fg = t.text ?? (day ? "#0f1a14" : null);
  root.dataset.siteTheme = t.mode;
  if (bg) { root.style.setProperty("--background", hexToHsl(bg)); document.body.style.backgroundColor = bg; }
  else { root.style.removeProperty("--background"); document.body.style.backgroundColor = ""; }
  if (fg) { root.style.setProperty("--foreground", hexToHsl(fg)); document.body.style.color = fg; }
  else { root.style.removeProperty("--foreground"); document.body.style.color = ""; }
};

export const getSiteTheme = () => theme;

const set = (t: SiteTheme) => {
  theme = t;
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(t)); } catch { /* ignore */ }
  applySiteTheme(t);
  window.dispatchEvent(new Event(SITE_THEME_EVENT));
};

export const loadSiteTheme = async () => {
  applySiteTheme();
  const { data } = await supabase.from("site_appearance").select("value").eq("id", ROW).maybeSingle();
  if (data?.value) set({ ...DEFAULT, ...(data.value as Partial<SiteTheme>) });
};

export const saveSiteTheme = async (patch: Partial<SiteTheme>): Promise<string | null> => {
  const next = { ...theme, ...patch };
  const { error } = await supabase.from("site_appearance").upsert({ id: ROW, value: next as never, updated_at: new Date().toISOString() });
  if (error) return "Enregistrement refusé : connectez-vous avec un compte administrateur.";
  set(next);
  return null;
};
