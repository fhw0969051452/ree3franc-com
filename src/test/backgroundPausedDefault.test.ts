import { beforeEach, describe, expect, it } from "vitest";
import {
  BACKGROUND_VIDEO_PLAYBACK_KEY,
  isBackgroundVideoPlaying,
  setBackgroundVideoPlaying,
} from "@/lib/backgroundVideos";
import { getBorderSettings } from "@/lib/borderBackgrounds";

/**
 * Le grand fond et le ruban d'avant-plan démarrent en pause : le visiteur doit
 * lui-même demander la lecture, et son choix reste mémorisé.
 */
describe("background playback starts paused", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("leaves the large background paused until the visitor asks for playback", () => {
    expect(isBackgroundVideoPlaying("/")).toBe(false);
    expect(localStorage.getItem(BACKGROUND_VIDEO_PLAYBACK_KEY)).toBeNull();
  });

  it("keeps the visitor's own choice once playback is requested", () => {
    setBackgroundVideoPlaying(true, "/");
    expect(isBackgroundVideoPlaying("/")).toBe(true);
    setBackgroundVideoPlaying(false, "/");
    expect(isBackgroundVideoPlaying("/")).toBe(false);
  });

  it("starts the border ribbon paused on every locale", () => {
    expect(getBorderSettings("fr").playing).toBe(false);
    expect(getBorderSettings("en").playing).toBe(false);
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
