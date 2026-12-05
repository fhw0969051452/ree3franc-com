import { beforeEach, describe, expect, it } from "vitest";
import {
  applyMenuMirror,
  advanceMirrorTap,
  MENU_MIRROR_KEY,
  readMenuMirror,
  saveMenuMirror,
  toggleMenuMirror,
} from "@/lib/menuMirror";

describe("flipped menu bar preference", () => {
  it("recognizes a rapid second tap but not a slow pair", () => {
    expect(advanceMirrorTap(100, 300)).toEqual({ double: true, lastTap: null });
    expect(advanceMirrorTap(100, 800)).toEqual({ double: false, lastTap: 800 });
  });
  it("consumes the pair so a third tap cannot flip back immediately", () => {
    const pair = advanceMirrorTap(100, 200);
    expect(advanceMirrorTap(pair.lastTap, 300)).toEqual({ double: false, lastTap: 300 });
  });
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-menu-mirror");
  });

  it("keeps the bar in its normal direction by default", () => {
    expect(readMenuMirror()).toBe("off");
    applyMenuMirror();
    expect(document.documentElement.dataset.menuMirror).toBe("off");
  });

  it("remembers the flipped bar after reloading the preference", () => {
    saveMenuMirror("on");
    document.documentElement.removeAttribute("data-menu-mirror");
    applyMenuMirror();
    expect(localStorage.getItem(MENU_MIRROR_KEY)).toBe("on");
    expect(readMenuMirror()).toBe("on");
    expect(document.documentElement.dataset.menuMirror).toBe("on");
  });

  it("flips back to the normal direction without touching the palette or media choice", () => {
    localStorage.setItem("lovanet.theme", "aurora");
    localStorage.setItem("site_disable_videos", "false");
    saveMenuMirror("on");
    expect(toggleMenuMirror()).toBe("off");
    expect(document.documentElement.dataset.menuMirror).toBe("off");
    expect(localStorage.getItem("lovanet.theme")).toBe("aurora");
    expect(localStorage.getItem("site_disable_videos")).toBe("false");
  });

  it("ignores an unknown stored value", () => {
    localStorage.setItem(MENU_MIRROR_KEY, "sideways");
    expect(readMenuMirror()).toBe("off");
  });
});
