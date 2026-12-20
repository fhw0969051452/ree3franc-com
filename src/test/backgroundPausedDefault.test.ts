import { beforeEach, describe, expect, it } from "vitest";
import {
  BACKGROUND_VIDEO_PLAYBACK_KEY,
  isBackgroundVideoPlaying,
  setBackgroundVideoPlaying,
} from "@/lib/backgroundVideos";
import { getBorderSettings } from "@/lib/borderBackgrounds";

describe("background video playback", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("starts paused on first visit", () => {
    expect(isBackgroundVideoPlaying("/")).toBe(false);
    expect(localStorage.getItem(BACKGROUND_VIDEO_PLAYBACK_KEY)).toBeNull();
  });

  it("keeps the visitor's own pause once requested", () => {
    setBackgroundVideoPlaying(false, "/");
    expect(isBackgroundVideoPlaying("/")).toBe(false);
    setBackgroundVideoPlaying(true, "/");
    expect(isBackgroundVideoPlaying("/")).toBe(true);
  });

  it("starts the border ribbon playing on every locale", () => {
    expect(getBorderSettings("fr").playing).toBe(true);
    expect(getBorderSettings("en").playing).toBe(true);
  });
});

describe("paused still background", () => {
  it("uses a fixed image different from the framed default", async () => {
    const { getPausedStillBackground, DEFAULT_BACKGROUND_VIDEO_ID } = await import("@/lib/backgroundVideos");
    const still = getPausedStillBackground();
    expect(still.mediaType).toBe("image");
    expect(still.id).not.toBe(DEFAULT_BACKGROUND_VIDEO_ID);
  });
});
