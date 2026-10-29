// Ambiances multicolores du site : chaque style combine trois couleurs fortes
// distinctes (dégradé fluo) sur un fond teinté. Aucune paire de styles ne partage
// la même couleur principale ni le même trio.
export type Ambience = {
  id: string;
  label: string;
  bg: string;
  colors: [string, string, string];
};

const RAW: Array<[string, string, string, string, string, string]> = [
  // id, label, bg, c1, c2, c3
  ["fluo-ciel", "Ciel Fluo", "#03121c", "#5ce1ff", "#b8f7ff", "#ff4fd8"],
  ["glace-electrique", "Glace Électrique", "#041019", "#7df9ff", "#00b3ff", "#f9ff6b"],
  ["lagon-bonbon", "Lagon Bonbon", "#04161a", "#00f5d4", "#ff8fab", "#fff36b"],
  ["rubis-laser", "Rubis Laser", "#1a0308", "#ff1744", "#ff9100", "#ffe0e6"],
  ["magma-violet", "Magma Violet", "#140516", "#ff3d00", "#d500f9", "#ffd740"],
  ["pomme-electro", "Pomme Électro", "#0c1403", "#b2ff59", "#00e5ff", "#ff4081"],
  ["citron-plasma", "Citron Plasma", "#141403", "#eeff41", "#ff6d00", "#7c4dff"],
  ["orchidee-neon", "Orchidée Néon", "#170419", "#ea80fc", "#18ffff", "#ffab40"],
  ["fuchsia-turbo", "Fuchsia Turbo", "#1a0213", "#ff00a8", "#00ffa3", "#fffb00"],
  ["mangue-tropic", "Mangue Tropic", "#1a0e02", "#ffb300", "#ff2d6f", "#2bffc6"],
  ["corail-sunset", "Corail Sunset", "#1a0805", "#ff6f61", "#ffc857", "#6a4cff"],
  ["lavande-cosmique", "Lavande Cosmique", "#0d0820", "#b39dff", "#ff80ab", "#80ffea"],
  ["acide-toxique", "Acide Toxique", "#081205", "#76ff03", "#c6ff00", "#ff00e5"],
  ["peche-pastel", "Pêche Holo", "#1a0f0c", "#ffab91", "#a7ffeb", "#ea80fc"],
  ["cerise-givre", "Cerise Givrée", "#18040c", "#ff4d8d", "#c4f1ff", "#ffffff"],
  ["ambre-cyber", "Ambre Cyber", "#140b02", "#ffab00", "#00e5ff", "#ff1744"],
  ["menthe-glacee", "Menthe Glacée", "#04140f", "#00ff9d", "#22d3ee", "#ffe066"],
  ["arc-en-ciel", "Arc-en-ciel", "#0d0a14", "#ff3b3b", "#ffe14d", "#3bff9e"],
  ["synthwave", "Synthwave", "#120420", "#ff2a6d", "#05d9e8", "#f5d300"],
  ["vaporwave", "Vaporwave", "#140b1e", "#ff71ce", "#01cdfe", "#b967ff"],
  ["aurore-boreale", "Aurore Boréale", "#030f14", "#4dffdf", "#a24dff", "#ff9a4d"],
  ["dragon-feu", "Dragon de Feu", "#160402", "#ff5722", "#ffeb3b", "#e91e63"],
  ["galaxie-rose", "Galaxie Rose", "#0f0418", "#ff4fa3", "#9d4dff", "#4dfff3"],
  ["opale", "Opale", "#0e1216", "#a0ffe6", "#ffd6f5", "#fff5a0"],
  ["sorbet", "Sorbet", "#170a12", "#ff9ecd", "#ffd36e", "#9effa0"],
  ["piment-lime", "Piment Lime", "#120a03", "#ff3d3d", "#d4ff3d", "#ff9e3d"],
  ["electro-lilas", "Électro Lilas", "#0e061a", "#c77dff", "#e0aaff", "#72efdd"],
  ["sable-dore", "Sable Doré", "#141006", "#ffd166", "#ef476f", "#06d6a0"],
  ["neon-tokyo", "Néon Tokyo", "#0a0614", "#ff0080", "#00ffee", "#ffa600"],
  ["jade-imperial", "Jade Impérial", "#03130b", "#00c97b", "#ffcc00", "#ff3366"],
  ["cuivre-turquoise", "Cuivre Turquoise", "#120a06", "#ff8a3d", "#1de9b6", "#ffe3c2"],
  ["prisme", "Prisme", "#0c0c12", "#ff4d4d", "#4dff88", "#d94dff"],
  ["kiwi-framboise", "Kiwi Framboise", "#0f1205", "#9cff2e", "#ff2e7a", "#fff0a8"],
  ["perle-iris", "Perle Iris", "#101018", "#e0e7ff", "#ffb5e8", "#b5fffc"],
  ["volcan-glace", "Volcan & Glace", "#110608", "#ff4500", "#9ef0ff", "#ffffff"],
  ["bubblegum", "Bubblegum", "#180a16", "#ff6ad5", "#ffe66d", "#6dffe6"],
  ["foudre-jaune", "Foudre Jaune", "#121103", "#ffee00", "#ffffff", "#ff3dd4"],
  ["tangerine-mauve", "Tangerine Mauve", "#140906", "#ff7b00", "#b388ff", "#ffe0b2"],
  ["coquelicot", "Coquelicot", "#16040a", "#e8003d", "#ffb703", "#a7f3d0"],
  ["pistache-rose", "Pistache Rose", "#0e1209", "#c5f277", "#ff8cc6", "#77f2e8"],
  ["papaye-cyan", "Papaye Cyan", "#130b05", "#ff9b54", "#54f0ff", "#ff5470"],
  ["holographe", "Holographe", "#0b0d14", "#ff9ff3", "#a0fff9", "#feff9f"],
  ["laser-vert-rose", "Laser Vert-Rose", "#06120a", "#39ff14", "#ff10f0", "#ffffff"],
  ["nuit-electrique", "Nuit Électrique", "#060914", "#5dfdcb", "#ff5d8f", "#c5a3ff"],
];

const seenPrimary = new Set<string>();
const seenTrio = new Set<string>();

export const SITE_AMBIENCES: Ambience[] = RAW.filter(([, , , a, b, c]) => {
  const trio = [a, b, c].map((v) => v.toLowerCase()).sort().join("|");
  const primary = a.toLowerCase();
  if (seenPrimary.has(primary) || seenTrio.has(trio)) return false;
  seenPrimary.add(primary);
  seenTrio.add(trio);
  return true;
}).map(([id, label, bg, a, b, c]) => ({ id: `amb-${id}`, label, bg, colors: [a, b, c] }));

const rgba = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

const mix = (hex: string, other: string, t: number) => {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(other.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
};

const hslToken = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

export function ambienceVars(amb: Ambience): Record<string, string> {
  const [a, b, c] = amb.colors;
  const card = mix(amb.bg, a, 0.12);
  const card2 = mix(amb.bg, b, 0.18);
  return {
    "--theme-bg": amb.bg,
    "--theme-card": card,
    "--theme-card-2": card2,
    "--theme-border": rgba(a, 0.45),
    "--theme-border-soft": rgba(a, 0.22),
    "--theme-border-strong": rgba(b, 0.65),
    "--theme-overlay": rgba(amb.bg, 0.85),
    "--theme-overlay-strong": rgba(amb.bg, 0.95),
    "--theme-fg-on-bg": "#f8fafc",
    "--theme-fg-on-card": "#f8fafc",
    "--theme-fg-on-overlay": "#f8fafc",
    "--theme-muted": rgba(mix(a, "#ffffff", 0.6), 0.78),
    "--theme-link": a,
    "--theme-link-hover": b,
    "--theme-glow": `0 0 18px ${rgba(a, 0.5)}, 0 0 44px ${rgba(b, 0.35)}`,
    "--theme-glow-2": `0 0 12px ${rgba(b, 0.3)}, 0 0 28px ${rgba(c, 0.3)}`,
    "--theme-ring": a,
    "--theme-neon-a": a,
    "--theme-neon-b": b,
    "--theme-neon-c": c,
    "--site-tint": `radial-gradient(circle at 16% 18%, ${rgba(a, 0.32)} 0%, transparent 30%), radial-gradient(circle at 84% 20%, ${rgba(b, 0.28)} 0%, transparent 28%), radial-gradient(circle at 50% 100%, ${rgba(c, 0.26)} 0%, transparent 34%), linear-gradient(160deg, ${amb.bg} 0%, ${card} 55%, ${mix(amb.bg, "#000000", 0.4)} 100%)`,
    "--bubble-a": a,
    "--bubble-b": b,
    "--bubble-c": c,
    "--nav-theme-bg": rgba(amb.bg, 0.75),
    "--nav-theme-surface": rgba(amb.bg, 0.9),
    "--nav-theme-border": rgba(a, 0.4),
    "--nav-theme-accent": a,
    "--nav-theme-accent-2": b,
    "--nav-theme-accent-3": c,
    "--nav-theme-text": "#f8fafc",
    "--primary": hslToken(a),
    "--accent": hslToken(b),
    "--ring": hslToken(a),
  };
}

export const AMBIENCE_VAR_NAMES = Object.keys(
  ambienceVars({ id: "x", label: "x", bg: "#000000", colors: ["#000000", "#000000", "#000000"] }),
);
