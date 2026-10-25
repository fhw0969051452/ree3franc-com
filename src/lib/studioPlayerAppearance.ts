export const PLAYER_SKINS = [
  { id: "pearl", label: "Nacre", base: "#f4f0ff", accent: "#d6c4ff" },
  { id: "obsidian", label: "Obsidienne", base: "#171923", accent: "#aeb6ce" },
  { id: "aurora", label: "Aurore", base: "#123b3b", accent: "#67f0ce" },
  { id: "sakura", label: "Sakura", base: "#4c263b", accent: "#ff9fc9" },
  { id: "ocean", label: "Océan", base: "#102f54", accent: "#65d9ff" },
  { id: "amber", label: "Ambre", base: "#4b2c12", accent: "#ffc66d" },
  { id: "forest", label: "Forêt", base: "#173b2d", accent: "#8ee6a3" },
  { id: "cosmos", label: "Cosmos", base: "#30204f", accent: "#d4a5ff" },
  { id: "eclipse", label: "Éclipse", base: "#38353d", accent: "#f4f0e8" },
  { id: "cyber", label: "Cyber", base: "#063b51", accent: "#00f0ff" },
] as const;

export type PlayerSkin = (typeof PLAYER_SKINS)[number]["id"] | "custom";
export type PlayerLayout = "vertical" | "horizontal" | "compact";

export type PlayerAppearance = {
  skin: PlayerSkin;
  layout: PlayerLayout;
  base: string;
  accent: string;
  depth: number;
  opacity: number;
};

export const PLAYER_APPEARANCE_KEY = "lovanet:studio-player-appearance:v1";

export const DEFAULT_PLAYER_APPEARANCE: PlayerAppearance = {
  skin: "pearl",
  layout: "vertical",
  base: PLAYER_SKINS[0].base,
  accent: PLAYER_SKINS[0].accent,
  depth: 28,
  opacity: 14,
};

export const DEFAULT_FLOATING_PLAYER_SIZE = { width: 480, height: 640 } as const;

const isHexColor = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function readPlayerAppearance(storage: Pick<Storage, "getItem"> | null = browserStorage()): PlayerAppearance {
  if (!storage) return DEFAULT_PLAYER_APPEARANCE;

  try {
    const value: unknown = JSON.parse(storage.getItem(PLAYER_APPEARANCE_KEY) ?? "null");
    if (!value || typeof value !== "object") return DEFAULT_PLAYER_APPEARANCE;

    const candidate = value as Partial<PlayerAppearance>;
    const skin = PLAYER_SKINS.find((item) => item.id === candidate.skin);
    const customSkin = candidate.skin === "custom";
    const layout = candidate.layout === "horizontal" || candidate.layout === "compact" ? candidate.layout : "vertical";
    return {
      skin: customSkin ? "custom" : skin?.id ?? DEFAULT_PLAYER_APPEARANCE.skin,
      layout,
      base: isHexColor(candidate.base) ? candidate.base : skin?.base ?? DEFAULT_PLAYER_APPEARANCE.base,
      accent: isHexColor(candidate.accent) ? candidate.accent : skin?.accent ?? DEFAULT_PLAYER_APPEARANCE.accent,
      depth: typeof candidate.depth === "number" && Number.isFinite(candidate.depth) ? Math.max(0, Math.min(60, candidate.depth)) : DEFAULT_PLAYER_APPEARANCE.depth,
      opacity: typeof candidate.opacity === "number" && Number.isFinite(candidate.opacity) ? Math.max(8, Math.min(70, candidate.opacity)) : DEFAULT_PLAYER_APPEARANCE.opacity,
    };
  } catch {
    return DEFAULT_PLAYER_APPEARANCE;
  }
}

export function savePlayerAppearance(appearance: PlayerAppearance, storage: Pick<Storage, "setItem"> | null = browserStorage()) {
  storage?.setItem(PLAYER_APPEARANCE_KEY, JSON.stringify(appearance));
}
