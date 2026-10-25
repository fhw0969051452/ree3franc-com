import { describe, expect, it } from "vitest";
import {
  DEFAULT_FLOATING_PLAYER_SIZE, DEFAULT_PLAYER_APPEARANCE, PLAYER_APPEARANCE_KEY, PLAYER_SKINS, readPlayerAppearance, savePlayerAppearance,
} from "@/lib/studioPlayerAppearance";

describe("apparence personnalisable du player Studio", () => {
  it("propose dix styles distincts et commence en nacre", () => {
    expect(PLAYER_SKINS).toHaveLength(10);
    expect(new Set(PLAYER_SKINS.map((skin) => skin.id)).size).toBe(10);
    expect(DEFAULT_PLAYER_APPEARANCE.skin).toBe("pearl");
    expect(DEFAULT_PLAYER_APPEARANCE.opacity).toBe(14);
    expect(DEFAULT_FLOATING_PLAYER_SIZE).toEqual({ width: 480, height: 640 });
  });

  it("restaure une disposition et des réglages de style valides", () => {
    const stored = JSON.stringify({ skin: "cyber", layout: "horizontal", base: "#123456", accent: "#abcdef", depth: 45, opacity: 60 });
    const appearance = readPlayerAppearance({ getItem: (key) => key === PLAYER_APPEARANCE_KEY ? stored : null });

    expect(appearance).toEqual({ skin: "cyber", layout: "horizontal", base: "#123456", accent: "#abcdef", depth: 45, opacity: 60 });
  });

  it("enregistre les préférences pour les prochaines visites", () => {
    const values = new Map<string, string>();
    const next = { ...DEFAULT_PLAYER_APPEARANCE, layout: "compact" as const, skin: "custom" as const, base: "#112233" };
    savePlayerAppearance(next, { setItem: (key, value) => values.set(key, value) });

    expect(JSON.parse(values.get(PLAYER_APPEARANCE_KEY) ?? "null")).toEqual(next);
  });

  it("borne les réglages invalides et retombe sur l’apparence par défaut si le stockage est corrompu", () => {
    const stored = JSON.stringify({ skin: "unknown", layout: "sideways", base: "red", accent: "#12", depth: 999, opacity: 0 });
    const appearance = readPlayerAppearance({ getItem: () => stored });

    expect(appearance.skin).toBe(DEFAULT_PLAYER_APPEARANCE.skin);
    expect(appearance.layout).toBe("vertical");
    expect(appearance.base).toBe(DEFAULT_PLAYER_APPEARANCE.base);
    expect(appearance.depth).toBe(60);
    expect(appearance.opacity).toBe(8);
    expect(readPlayerAppearance({ getItem: () => "{" })).toEqual(DEFAULT_PLAYER_APPEARANCE);
  });
});
