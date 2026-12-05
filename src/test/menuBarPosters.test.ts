import { beforeEach, describe, expect, it } from "vitest";
import {
  applyMenuBarPosters,
  MENU_BAR_POSTERS_KEY,
  readMenuBarPosters,
  saveMenuBarPosters,
} from "@/lib/menuBarPosters";

describe("menu bar poster layout preference", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-menu-bar-posters");
  });

  it("keeps the usual pill buttons by default", () => {
    expect(readMenuBarPosters()).toBe("off");
    applyMenuBarPosters();
    expect(document.documentElement.dataset.menuBarPosters).toBe("off");
  });

  it("remembers the poster bar after reloading the preference", () => {
    saveMenuBarPosters("on");
    document.documentElement.removeAttribute("data-menu-bar-posters");
    applyMenuBarPosters();
    expect(localStorage.getItem(MENU_BAR_POSTERS_KEY)).toBe("on");
    expect(readMenuBarPosters()).toBe("on");
    expect(document.documentElement.dataset.menuBarPosters).toBe("on");
  });

  it("switches back without touching the palette, media or finish choices", () => {
    localStorage.setItem("lovanet.theme", "aurora");
    localStorage.setItem("site_disable_videos", "false");
    localStorage.setItem("central20158.glass-finish.v1", "legacy");
    saveMenuBarPosters("on");
    saveMenuBarPosters("off");
    expect(document.documentElement.dataset.menuBarPosters).toBe("off");
    expect(localStorage.getItem("lovanet.theme")).toBe("aurora");
    expect(localStorage.getItem("site_disable_videos")).toBe("false");
    expect(localStorage.getItem("central20158.glass-finish.v1")).toBe("legacy");
  });

  it("ignores an unknown stored value", () => {
    localStorage.setItem(MENU_BAR_POSTERS_KEY, "sideways");
    expect(readMenuBarPosters()).toBe("off");
  });
});
