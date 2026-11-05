// Offline palette recovered from the former navigation colour panel.
export type ThemeMood = "all" | "neon" | "glass" | "cyber" | "glacier" | "pearl" | "prism" | "mono";

export type ThemeOption = {
  id: string;
  label: string;
  family: string;
  finish: string;
  variant: string;
  mood: Exclude<ThemeMood, "all">;
  tags: string[];
  swatch: string;
  backgroundHex: string;
  backgroundHsl: string;
  cardHex: string;
  cardHsl: string;
  card2Hex: string;
  card2Hsl: string;
  borderHex: string;
  borderHsl: string;
  primaryHex: string;
  primaryHsl: string;
  accentHex: string;
  accentHsl: string;
  tertiaryHex: string;
  tertiaryHsl: string;
  foregroundHex: string;
  foregroundHsl: string;
  cardForegroundHex: string;
  cardForegroundHsl: string;
  overlayForegroundHex: string;
  overlayForegroundHsl: string;
  mutedHex: string;
  mutedHsl: string;
  primaryForegroundHex: string;
  primaryForegroundHsl: string;
  pageTint: string;
  heroGradient: string;
  overlay: string;
  overlayStrong: string;
  glow: string;
  glowSoft: string;
  borderSoft: string;
  borderStrong: string;
  noiseOpacity: string;
  ringHex: string;
  ringHsl: string;
  pillHsl: string;
};

type FamilyDef = {
  key: string;
  label: string;
  hue: number;
  tags: string[];
};

type VariantDef = {
  key: string;
  label: string;
  saturationShift: number;
  lightnessShift: number;
  neonShift: number;
  backgroundLift: number;
  tags: string[];
};

type FinishDef = {
  key: string;
  label: string;
  mood: Exclude<ThemeMood, "all">;
  hueShift: number;
  saturationBoost: number;
  backgroundOffset: number;
  cardLift: number;
  brightness: number;
  tags: string[];
};

const BRIGHT_TEXT = "#f7faff";
const DARK_TEXT = "#0b1020";
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const toHslToken = (h: number, s: number, l: number) => `${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%`;

const hslToRgb = (h: number, s: number, l: number) => {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 100) / 100;
  const light = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
};

const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b]
    .map((channel) => clamp(channel, 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;

const hslToHex = (h: number, s: number, l: number) => {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
};

const hexToRgb = (hex: string) => {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3
    ? normalized.split("").map((part) => `${part}${part}`).join("")
    : normalized;

  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
};

const rgbToHslToken = (r: number, g: number, b: number) => {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case red:
        h = 60 * (((green - blue) / delta) % 6);
        break;
      case green:
        h = 60 * ((blue - red) / delta + 2);
        break;
      default:
        h = 60 * ((red - green) / delta + 4);
        break;
    }
  }

  return toHslToken((h + 360) % 360, s * 100, l * 100);
};

const hexToHslToken = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHslToken(r, g, b);
};

const srgbToLinear = (value: number) => {
  const normalized = value / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
};

const relativeLuminance = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
};

const contrastRatio = (first: string, second: string) => {
  const luminanceA = relativeLuminance(first);
  const luminanceB = relativeLuminance(second);
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
};

const mixHex = (first: string, second: string, amount: number) => {
  const ratio = clamp(amount, 0, 1);
  const left = hexToRgb(first);
  const right = hexToRgb(second);
  return rgbToHex(
    Math.round(left.r + (right.r - left.r) * ratio),
    Math.round(left.g + (right.g - left.g) * ratio),
    Math.round(left.b + (right.b - left.b) * ratio),
  );
};

const alphaHex = (hex: string, opacity: number) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(opacity, 0, 1).toFixed(3)})`;
};

const pickReadableTextColor = (background: string, minimum = 4.5) => {
  const candidates = [BRIGHT_TEXT, "#edf4ff", "#dbeafe", DARK_TEXT, "#111827"];
  const match = candidates.find((candidate) => contrastRatio(background, candidate) >= minimum);
  return match ?? (relativeLuminance(background) > 0.22 ? DARK_TEXT : BRIGHT_TEXT);
};

const FAMILY_DEFS: FamilyDef[] = [
  { key: "azure", label: "Azur", hue: 205, tags: ["bleu", "ocean", "electrique"] },
  { key: "sakura", label: "Sakura", hue: 334, tags: ["rose", "anime", "dream"] },
  { key: "emerald", label: "Émeraude", hue: 152, tags: ["vert", "nature", "luxe"] },
  { key: "violet", label: "Violet", hue: 272, tags: ["mystique", "electro", "nuit"] },
  { key: "ember", label: "Ember", hue: 16, tags: ["magma", "feu", "sunset"] },
  { key: "glacier", label: "Glacier", hue: 190, tags: ["ice", "froid", "cristal"] },
  { key: "gold", label: "Or", hue: 46, tags: ["gold", "royal", "collector"] },
  { key: "ruby", label: "Ruby", hue: 352, tags: ["ruby", "intense", "brillant"] },
  { key: "mint", label: "Menthe", hue: 168, tags: ["mint", "fresh", "clean"] },
  { key: "cobalt", label: "Cobalt", hue: 224, tags: ["cobalt", "deep", "tech"] },
  { key: "amethyst", label: "Améthyste", hue: 286, tags: ["gemme", "neon", "crystal"] },
  { key: "teal", label: "Lagune", hue: 182, tags: ["lagoon", "cyan", "glass"] },
  { key: "sunrise", label: "Aube", hue: 28, tags: ["orange", "golden", "warm"] },
  { key: "pearl", label: "Perle", hue: 214, tags: ["pearl", "lunaire", "frost"] },
  { key: "obsidian", label: "Obsidienne", hue: 248, tags: ["mono", "shadow", "dark"] },
  { key: "lime", label: "Lime", hue: 104, tags: ["lime", "arcade", "cyber"] },
];

const VARIANT_DEFS: VariantDef[] = [
  { key: "default", label: "Standard", saturationShift: 0, lightnessShift: 0, neonShift: 0, backgroundLift: 0, tags: ["standard", "base"] },
  { key: "vibrant", label: "Vibrant", saturationShift: 25, lightnessShift: 5, neonShift: 30, backgroundLift: 15, tags: ["vibrant", "color", "pop"] },
  { key: "deep", label: "Profond", saturationShift: 15, lightnessShift: -10, neonShift: 5, backgroundLift: -5, tags: ["deep", "dark", "intense"] },
  { key: "soft", label: "Doux", saturationShift: -15, lightnessShift: 15, neonShift: -10, backgroundLift: 30, tags: ["soft", "light", "pastel"] },
];

const FINISH_DEFS: FinishDef[] = [
  { key: "glasswave", label: "Glasswave", mood: "glass", hueShift: 0, saturationBoost: 6, backgroundOffset: 1, cardLift: 13, brightness: 5, tags: ["glass", "wave", "liquid"] },
  { key: "cyber", label: "Cyber", mood: "cyber", hueShift: 20, saturationBoost: 16, backgroundOffset: -3, cardLift: 7, brightness: 8, tags: ["cyber", "tech", "future"] },
  { key: "velvet", label: "Velvet", mood: "mono", hueShift: 0, saturationBoost: -18, backgroundOffset: -2, cardLift: 6, brightness: -1, tags: ["velvet", "mono", "shadow"] },
  { key: "holo", label: "Holo", mood: "neon", hueShift: 40, saturationBoost: 12, backgroundOffset: 0, cardLift: 10, brightness: 9, tags: ["holo", "hologram", "color-shift"] },
];

const buildThemeCatalog = () => {
  const themes: ThemeOption[] = [];

  FAMILY_DEFS.forEach((family) => {
    VARIANT_DEFS.forEach((variant) => {
      FINISH_DEFS.forEach((finish) => {
        const baseHue = (family.hue + finish.hueShift + 360) % 360;
        const saturation = clamp(72 + variant.saturationShift + finish.saturationBoost, 10, 100);
        
        // Ensure some backgrounds are truly vibrant or light when the variant calls for it
        let bgLiftBase = 10 + variant.backgroundLift + finish.backgroundOffset;
        if (variant.key === "soft") bgLiftBase = 60; // Light theme background
        if (variant.key === "vibrant") bgLiftBase = 35; // Colorful background
        if (variant.key === "deep") bgLiftBase = 4; // Very dark background

        const backgroundLightness = clamp(bgLiftBase, 2, 90);
        const cardLightness = clamp(backgroundLightness + finish.cardLift + (variant.key === "soft" ? 10 : 0), 10, 95);
        const card2Lightness = clamp(cardLightness + 3, 12, 98);
        const primaryLightness = clamp(58 + variant.lightnessShift + finish.brightness, 20, 85);
        const accentHue = (baseHue + 38) % 360;
        const tertiaryHue = (baseHue + 124) % 360;

        // Use more of the hue in the background for vibrant/soft variants
        const bgSaturation = variant.key === "vibrant" || variant.key === "soft" ? clamp(saturation - 10, 20, 80) : clamp(saturation - 32, 5, 40);
        
        const backgroundHex = hslToHex(baseHue, bgSaturation, backgroundLightness);
        const cardHex = hslToHex(baseHue, bgSaturation + 5, cardLightness);
        const card2Hex = hslToHex(accentHue, bgSaturation + 10, card2Lightness);
        const borderHex = mixHex(card2Hex, BRIGHT_TEXT, finish.mood === "glass" || finish.mood === "pearl" ? 0.24 : 0.12);
        const primaryHex = hslToHex(baseHue, clamp(saturation + 6, 36, 100), primaryLightness);
        const accentHex = hslToHex(accentHue, clamp(saturation + 2, 34, 100), clamp(primaryLightness + 2, 50, 78));
        const tertiaryHex = hslToHex(tertiaryHue, clamp(saturation + 4, 32, 100), clamp(primaryLightness + 1, 46, 80));

        const foregroundHex = pickReadableTextColor(backgroundHex);
        const cardForegroundHex = pickReadableTextColor(cardHex);
        const overlayForegroundHex = pickReadableTextColor(mixHex(backgroundHex, cardHex, 0.52));
        const primaryForegroundHex = pickReadableTextColor(primaryHex, 3.2);
        const mutedHex = mixHex(cardForegroundHex, cardHex, 0.42);
        const overlayAlpha = finish.mood === "glass" || finish.mood === "pearl" ? 0.76 : 0.82;
        const overlay = alphaHex(mixHex(backgroundHex, cardHex, 0.58), overlayAlpha);
        const overlayStrong = alphaHex(mixHex(backgroundHex, DARK_TEXT, 0.48), clamp(overlayAlpha + 0.09, 0.76, 0.92));
        const pageTint = `radial-gradient(circle at 14% 18%, ${alphaHex(primaryHex, 0.18)} 0%, transparent 26%), radial-gradient(circle at 84% 16%, ${alphaHex(accentHex, 0.16)} 0%, transparent 22%), radial-gradient(circle at 50% 100%, ${alphaHex(tertiaryHex, 0.14)} 0%, transparent 30%), linear-gradient(160deg, ${backgroundHex} 0%, ${mixHex(backgroundHex, cardHex, 0.58)} 52%, ${mixHex(backgroundHex, DARK_TEXT, 0.3)} 100%)`;
        const heroGradient = `linear-gradient(135deg, ${alphaHex(mixHex(backgroundHex, DARK_TEXT, 0.22), 0.96)} 0%, ${alphaHex(cardHex, 0.96)} 52%, ${alphaHex(card2Hex, 0.94)} 100%)`;
        const swatch = `linear-gradient(135deg, ${backgroundHex} 0%, ${cardHex} 50%, ${primaryHex} 100%)`;

        themes.push({
          id: `${family.key}-${variant.key}-${finish.key}`,
          label: `${family.label} ${variant.label} ${finish.label}`,
          family: family.label,
          finish: finish.label,
          variant: variant.label,
          mood: finish.mood,
          tags: [family.label, variant.label, finish.label, ...family.tags, ...variant.tags, ...finish.tags],
          swatch,
          backgroundHex,
          backgroundHsl: hexToHslToken(backgroundHex),
          cardHex,
          cardHsl: hexToHslToken(cardHex),
          card2Hex,
          card2Hsl: hexToHslToken(card2Hex),
          borderHex,
          borderHsl: hexToHslToken(borderHex),
          primaryHex,
          primaryHsl: hexToHslToken(primaryHex),
          accentHex,
          accentHsl: hexToHslToken(accentHex),
          tertiaryHex,
          tertiaryHsl: hexToHslToken(tertiaryHex),
          foregroundHex,
          foregroundHsl: hexToHslToken(foregroundHex),
          cardForegroundHex,
          cardForegroundHsl: hexToHslToken(cardForegroundHex),
          overlayForegroundHex,
          overlayForegroundHsl: hexToHslToken(overlayForegroundHex),
          mutedHex,
          mutedHsl: hexToHslToken(mutedHex),
          primaryForegroundHex,
          primaryForegroundHsl: hexToHslToken(primaryForegroundHex),
          pageTint,
          heroGradient,
          overlay,
          overlayStrong,
          glow: `0 0 18px ${alphaHex(primaryHex, 0.3)}, 0 0 44px ${alphaHex(accentHex, 0.2)}`,
          glowSoft: `0 0 12px ${alphaHex(primaryHex, 0.18)}, 0 0 28px ${alphaHex(tertiaryHex, 0.12)}`,
          borderSoft: alphaHex(BRIGHT_TEXT, 0.14),
          borderStrong: alphaHex(BRIGHT_TEXT, 0.24),
          noiseOpacity: finish.mood === "glass" || finish.mood === "pearl" ? "0.036" : "0.028",
          ringHex: mixHex(primaryHex, BRIGHT_TEXT, 0.22),
          ringHsl: hexToHslToken(mixHex(primaryHex, BRIGHT_TEXT, 0.22)),
          pillHsl: toHslToken(baseHue, clamp(saturation - 12, 18, 88), clamp(cardLightness + 4, 20, 36)),
        });
      });
    });
  });


  // Filter out similar themes
  const uniqueThemes = [];
  const seenSignatures = new Set();
  
  for (const t of themes) {
    // Generate a signature for uniqueness based on background, card, and primary color
    // We quantize the hex to catch very similar colors (e.g., #112233 and #122334)
    const getSig = (hex) => {
      if (!hex) return '';
      // take the first digit of each RGB component to group similar colors
      const r = hex[1] || '0';
      const g = hex[3] || '0';
      const b = hex[5] || '0';
      return r + g + b;
    };
    
    const sig = getSig(t.backgroundHex) + '-' + getSig(t.primaryHex) + '-' + t.mood;
    
    // Also ensuring no exact duplicates of background+primary combos
    const exactSig = t.backgroundHex + '-' + t.primaryHex;
    
    if (!seenSignatures.has(sig) && !seenSignatures.has(exactSig)) {
      seenSignatures.add(sig);
      seenSignatures.add(exactSig);
      uniqueThemes.push(t);
    }
  }

  // Sort them so they look organized
  uniqueThemes.sort((a, b) => {
    if (a.family !== b.family) return a.family.localeCompare(b.family);
    return a.variant.localeCompare(b.variant);
  });

  return uniqueThemes;
};

export const THEME_CATALOG = buildThemeCatalog();

