import { describe, expect, it } from "vitest";
import { DEFAULT_BANNER_MEDIA, PLAYER_CLIPS, PLAYER_IMAGES, reconcileBuiltIns, setBannerPlaying, getBannerMediaState } from "@/lib/footerBannerMedia";

describe("permanent banner removal and playback", () => {
  it("does not restore removed built-in video or image when reconciling saved content", () => {
    const video = PLAYER_CLIPS[0];
    const image = PLAYER_IMAGES[0];
    const state = reconcileBuiltIns({ items: [video, image, DEFAULT_BANNER_MEDIA], auto: true, deleted: [video.id, image.id] });
    expect(state.items.some(item => item.id === video.id)).toBe(false);
    expect(state.items.some(item => item.id === image.id)).toBe(false);
    expect(state.items.some(item => item.id === DEFAULT_BANNER_MEDIA.id)).toBe(true);
  });
  it("persists actual pause independently from automatic ordering", () => {
    localStorage.removeItem("central20158.banner-playing.v2");
    expect(getBannerMediaState()).toMatchObject({ playing: true, auto: true });
    setBannerPlaying(false);
    expect(getBannerMediaState()).toMatchObject({ playing: false, auto: true });
    setBannerPlaying(true);
    expect(getBannerMediaState()).toMatchObject({ playing: true, auto: true });
  });
});