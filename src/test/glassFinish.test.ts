import { beforeEach, describe, expect, it } from "vitest";
import { applyButtonGlass, applyGlassFinish, GLASS_FINISH_KEY, newestAppearanceFirst, readButtonGlass, readGlassFinish, saveButtonGlass, saveGlassFinish, savePolishedMenu } from "@/lib/glassFinish";

describe("independent ambience finish preference", () => {
  beforeEach(() => localStorage.clear());
  it("uses the polished coloured menu by default", () => {
    expect(readGlassFinish()).toBe("glossy");
    expect(readButtonGlass()).toBe("colored");
  });
  it("restores and persists the polished menu without changing palette or media", () => {
    localStorage.setItem("lovanet.theme", "aurora");
    localStorage.setItem("site_disable_videos", "false");
    saveGlassFinish("legacy");
    saveButtonGlass("bulb");
    savePolishedMenu();
    document.documentElement.removeAttribute("data-glass-finish");
    document.documentElement.removeAttribute("data-button-glass");
    applyGlassFinish();
    applyButtonGlass();
    expect(document.documentElement.dataset.glassFinish).toBe("glossy");
    expect(document.documentElement.dataset.buttonGlass).toBe("colored");
    expect(localStorage.getItem("lovanet.theme")).toBe("aurora");
    expect(localStorage.getItem("site_disable_videos")).toBe("false");
  });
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

describe("appearance catalogue ordering", () => {
  it("shows the latest saved style before older styles without changing the catalogue", () => {
    const styles = ["oldest", "previous", "#8C9298"];
    expect(newestAppearanceFirst(styles)).toEqual(["#8C9298", "previous", "oldest"]);
    expect(styles).toEqual(["oldest", "previous", "#8C9298"]);
  });
});
