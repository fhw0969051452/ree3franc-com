import { beforeEach, describe, expect, it } from "vitest";
import {
  ANIMATED_BACKGROUNDS,
  ANIMATED_BACKGROUND_STORAGE_KEY,
  getAnimatedBackgroundId,
  restoreAnimatedBackground,
  setAnimatedBackground,
} from "@/lib/animatedBackgrounds";

describe("animated background presets", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-animated-background");
    document.documentElement.removeAttribute("data-animated-background-style");
    for (const token of [
      "--animated-backdrop-base",
      "--animated-backdrop-primary",
      "--animated-backdrop-accent",
      "--animated-backdrop-tertiary",
    ]) {
      document.documentElement.style.removeProperty(token);
    }
  });

  it("provides 50 unique palettes across five animated styles", () => {
    expect(ANIMATED_BACKGROUNDS).toHaveLength(50);
    expect(new Set(ANIMATED_BACKGROUNDS.map((preset) => preset.id)).size).toBe(50);
    expect(new Set(ANIMATED_BACKGROUNDS.map((preset) => preset.style))).toEqual(
      new Set(["aurora", "liquid", "prism", "halo", "silk"]),
    );
  });

  it("persists its selection independently from the video background", () => {
    localStorage.setItem("lovanet:background-video", "bg-existing");
    const preset = ANIMATED_BACKGROUNDS[0];
    expect(setAnimatedBackground(preset.id)).toBe(true);
    expect(getAnimatedBackgroundId()).toBe(preset.id);
    expect(document.documentElement.dataset.animatedBackground).toBe(preset.id);
    expect(document.documentElement.dataset.animatedBackgroundStyle).toBe(preset.style);
    expect(document.documentElement.style.getPropertyValue("--animated-backdrop-primary")).toBe(preset.theme.primaryHex);
    expect(localStorage.getItem("lovanet:background-video")).toBe("bg-existing");
    expect(localStorage.getItem(ANIMATED_BACKGROUND_STORAGE_KEY)).toBe(preset.id);
  });

  it("restores and clears the local animated style without changing media preferences", () => {
    const preset = ANIMATED_BACKGROUNDS[1];
    localStorage.setItem(ANIMATED_BACKGROUND_STORAGE_KEY, preset.id);
    localStorage.setItem("lovanet:background-video", "bg-existing");
    restoreAnimatedBackground();
    expect(document.documentElement.dataset.animatedBackground).toBe(preset.id);

    expect(setAnimatedBackground(null)).toBe(true);
    expect(getAnimatedBackgroundId()).toBeNull();
    expect(document.documentElement.hasAttribute("data-animated-background")).toBe(false);
    expect(localStorage.getItem("lovanet:background-video")).toBe("bg-existing");
  });
});
