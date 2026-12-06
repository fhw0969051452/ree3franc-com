import { beforeEach, describe, expect, it } from "vitest";
import { applyButtonGlass, applyGlassFinish, GLASS_FINISH_KEY, newestAppearanceFirst, readButtonGlass, readGlassFinish, readMenuPlate, saveButtonGlass, saveGlassFinish, savePolishedMenu } from "@/lib/glassFinish";
import { readSavedSiteStyle, restoreSiteStyle, saveCurrentSiteStyle } from "@/lib/glassFinish";

describe("independent ambience finish preference", () => {
  beforeEach(() => localStorage.clear());
  it("saves the current style and restores its finish without changing media", () => {
    localStorage.setItem("lovanet.theme", "kawaii");
    localStorage.setItem("site_disable_videos", "false");
    savePolishedMenu("silver");
    saveButtonGlass("bulb");
    saveCurrentSiteStyle();
    expect(readSavedSiteStyle()).toEqual({ theme: "kawaii", finish: "glossy", glass: "bulb", plate: "silver" });
    saveGlassFinish("legacy");
    saveButtonGlass("colored");
    const saved = readSavedSiteStyle();
    if (!saved) throw new Error("Saved style missing");
    restoreSiteStyle(saved);
    expect(readGlassFinish()).toBe("glossy");
    expect(readButtonGlass()).toBe("bulb");
    expect(localStorage.getItem("site_disable_videos")).toBe("false");
  });
  it("uses the polished coloured menu by default", () => {
    expect(readGlassFinish()).toBe("glossy");
    expect(readButtonGlass()).toBe("colored");
    expect(readMenuPlate()).toBe("silver");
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
  it("keeps both GIF finishes selectable and persists them independently", () => {
    localStorage.setItem("lovanet.theme", "aurora");
    localStorage.setItem("site_disable_videos", "false");
    savePolishedMenu("original");
    applyButtonGlass();
    expect(readMenuPlate()).toBe("original");
    expect(document.documentElement.dataset.menuPlate).toBe("original");
    savePolishedMenu("silver");
    document.documentElement.removeAttribute("data-menu-plate");
    applyButtonGlass();
    expect(readMenuPlate()).toBe("silver");
    expect(document.documentElement.dataset.menuPlate).toBe("silver");
    expect(localStorage.getItem("lovanet.theme")).toBe("aurora");
    expect(localStorage.getItem("site_disable_videos")).toBe("false");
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
