import { beforeEach, describe, expect, it } from "vitest";
import {
  GTGWHTE_IMAGES, getImageSlideshowPlaying, getSelectedGtgwhteImages,
  setGtgwhteImageSelection, setImageSlideshowPlaying, toggleGtgwhteImage,
} from "@/lib/gtgwhteBackgrounds";
import { isBackgroundVideoPlaying, setBackgroundVideoPlaying } from "@/lib/backgroundVideos";
import { getSlideshowIds } from "@/lib/backgroundVideos";
import { getSelectedVideoIds, setSelectedVideoIds } from "@/lib/backgroundVideoSelection";

describe("GTGWHTE image slideshow preferences", () => {
  beforeEach(() => localStorage.clear());

  it("starts images and pauses videos independently", () => {
    expect(getImageSlideshowPlaying()).toBe(true);
    expect(isBackgroundVideoPlaying("/")).toBe(false);
    setBackgroundVideoPlaying(true, "/");
    setImageSlideshowPlaying(false);
    expect(isBackgroundVideoPlaying("/")).toBe(true);
    expect(getImageSlideshowPlaying()).toBe(false);
  });

  it("stores image selections separately for each locale", () => {
    const first = GTGWHTE_IMAGES[0];
    expect(getSelectedGtgwhteImages("fr")).toHaveLength(15);
    toggleGtgwhteImage(first.id, "fr");
    expect(getSelectedGtgwhteImages("fr")).not.toContainEqual(first);
    expect(getSelectedGtgwhteImages("en")).toContainEqual(first);
    toggleGtgwhteImage(first.id, "fr");
    expect(getSelectedGtgwhteImages("fr")).toContainEqual(first);
    setGtgwhteImageSelection([first.id], "fr");
    expect(getSelectedGtgwhteImages("fr")).toEqual([first]);
  });

  it("keeps video selection independent by locale", () => {
    expect(getSelectedVideoIds("fr")).toBeNull();
    setSelectedVideoIds("fr", ["clip-a", "clip-b"]);
    expect(getSelectedVideoIds("fr")).toEqual(["clip-a", "clip-b"]);
    expect(getSelectedVideoIds("en")).toBeNull();
  });

  it("replaces saved legacy background sequences with the recent images by default", () => {
    localStorage.setItem("central:background-slideshow:v2:v1:fr", JSON.stringify(["bg-pix-15", "bg-latest"]));
    localStorage.setItem("central:foreground-slides-after-removal-v7:v1:fr", "true");
    expect(getSlideshowIds("fr")).toEqual(GTGWHTE_IMAGES.map((image) => image.id));
    expect(getSlideshowIds("en")).toEqual(GTGWHTE_IMAGES.map((image) => image.id));
  });
});
