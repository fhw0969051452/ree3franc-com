import { beforeEach, describe, expect, it } from "vitest";
import { applyButtonGlass, applyGlassFinish, GLASS_FINISH_KEY, readButtonGlass, readGlassFinish, saveButtonGlass, saveGlassFinish } from "@/lib/glassFinish";

describe("independent ambience finish preference", () => {
  beforeEach(() => localStorage.clear());
  it("restores the old aspect after reloading the preference", () => {
    saveGlassFinish("legacy");
    document.documentElement.removeAttribute("data-glass-finish");
    applyGlassFinish();
    expect(readGlassFinish()).toBe("legacy");
    expect(document.documentElement.dataset.glassFinish).toBe("legacy");
  });
  it("can disable the old aspect without changing the palette or media choice", () => {
    localStorage.setItem("lovanet.theme", "aurora");
    localStorage.setItem("site_disable_videos", "false");
    saveGlassFinish("legacy");
    saveGlassFinish("glossy");
    expect(localStorage.getItem(GLASS_FINISH_KEY)).toBe("glossy");
    expect(document.documentElement.dataset.glassFinish).toBe("glossy");
    expect(localStorage.getItem("lovanet.theme")).toBe("aurora");
    expect(localStorage.getItem("site_disable_videos")).toBe("false");
  });
  it("keeps the coloured capsule by default and remembers the optional glass bulb", () => {
    expect(readButtonGlass()).toBe("colored");
    saveButtonGlass("bulb");
    document.documentElement.removeAttribute("data-button-glass");
    applyButtonGlass();
    expect(document.documentElement.dataset.buttonGlass).toBe("bulb");
    expect(readGlassFinish()).toBe("glossy");
  });
});
