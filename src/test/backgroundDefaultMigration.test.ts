import { beforeEach, describe, expect, it } from "vitest";
import {
  BACKGROUND_VIDEO_PAGES_KEY,
  BACKGROUND_VIDEO_STORAGE_KEY,
  DEFAULT_BACKGROUND_VIDEO_ID,
  getGlobalBackgroundVideoId,
} from "@/lib/backgroundVideos";

describe("default background restoration migration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("restores the previous default without removing page-specific choices", () => {
    localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, "bg-pix-15");
    localStorage.setItem(BACKGROUND_VIDEO_PAGES_KEY, JSON.stringify({ "/shop": "bg-legacy" }));

    expect(getGlobalBackgroundVideoId()).toBe("bg-latest");
    expect(localStorage.getItem(BACKGROUND_VIDEO_STORAGE_KEY)).toBe(DEFAULT_BACKGROUND_VIDEO_ID);
    expect(JSON.parse(localStorage.getItem(BACKGROUND_VIDEO_PAGES_KEY) ?? "{}")).toEqual({ "/shop": "bg-legacy" });
    expect(localStorage.getItem("lovanet:background-video-default:v11")).toBe("done");
  });

  it("preserves a visitor's explicitly selected global background", () => {
    localStorage.setItem(BACKGROUND_VIDEO_STORAGE_KEY, "bg-legacy");

    expect(getGlobalBackgroundVideoId()).toBe("bg-legacy");
  });
});
