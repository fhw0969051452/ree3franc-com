import { describe, expect, it } from "vitest";
import { DEFAULT_BANNER_MEDIA, PLAYER_CLIPS, PLAYER_IMAGES, reconcileBuiltIns, setBannerPlaying, getBannerMediaState } from "@/lib/footerBannerMedia";

describe("permanent banner removal and playback", () => {
  it("does not restore removed built-in video or image when reconciling saved content", () => {
    const video = PLAYER_CLIPS[0];
    const image = PLAYER_IMAGES[0];
    const state = reconcileBuiltIns({ items: [video, image, DEFAULT_BANNER_MEDIA], auto: true, deleted: [video.id, image.id] });
    expect(state.items.some(item => item.id === video.id)).toBe(false);
    expect(state.items.some(item => item.id === image.id)).toBe(false);
    expect(reconcileBuiltIns({ items: [{ id: "admin-image", kind: "image", name: "ancienne", url: "/old.jpg" }], auto: true }).items.some(item => item.kind === "image")).toBe(false);
    expect(state.items.some(item => item.id === DEFAULT_BANNER_MEDIA.id)).toBe(false);
  });
  it("persists actual pause independently from automatic ordering", () => {
    setBannerPlaying(false);
    expect(getBannerMediaState().playing).toBe(false);
    setBannerPlaying(true);
    expect(getBannerMediaState().playing).toBe(true);
  });
});