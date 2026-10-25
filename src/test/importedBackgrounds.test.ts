import { describe, expect, it } from "vitest";
import { importedBackgroundVideos } from "@/lib/importedBackgroundVideos";
import { BACKGROUND_VIDEOS, DEFAULT_BACKGROUND_VIDEO_ID, getBackgroundVideoSequence } from "@/lib/backgroundVideos";

describe("imported animated background", () => {
  it("restores the previously used default background and exposes it in the picker", () => {
    expect(DEFAULT_BACKGROUND_VIDEO_ID).toBe("bg-latest");
    expect(BACKGROUND_VIDEOS.find(item => item.id === DEFAULT_BACKGROUND_VIDEO_ID)?.label).toContain("par défaut");
    expect(BACKGROUND_VIDEOS.some(item => item.id === "bg-pix-15")).toBe(true);
  });

  it("plays all nineteen hosted clips in upload order without duplicates", () => {
    expect(importedBackgroundVideos).toHaveLength(19);
    expect(new Set(importedBackgroundVideos.map(item => item.url)).size).toBe(19);
    expect(importedBackgroundVideos[0].url).toContain("53275752678554756.webm");
    expect(importedBackgroundVideos[18].url).toContain("54445326534535.webm");
    const sequence = getBackgroundVideoSequence(DEFAULT_BACKGROUND_VIDEO_ID, "ja");
    expect(sequence.every(item => item.mediaType === "image" || /^bg-(mix|var|import|drive)-/.test(item.id) || ["bg-latest", "bg-new-default", "bg-1", "bg-2", "bg-3", "bg-4", "bg-5", "bg-legacy"].includes(item.id))).toBe(true);
  });
  it("puts every generated, imported and Drive clip in the main background slideshow", () => {
    const sequence = getBackgroundVideoSequence(DEFAULT_BACKGROUND_VIDEO_ID, "fr").map(item => item.id);
    for (const id of ["bg-latest", "bg-new-default", "bg-1", "bg-2", "bg-3", "bg-4", "bg-5"]) expect(sequence).toContain(id);
    expect(sequence.filter(id => id.startsWith("bg-var-"))).toHaveLength(13);
    expect(sequence.filter(id => id.startsWith("bg-import-"))).toHaveLength(19);
    expect(sequence.filter(id => id.startsWith("bg-drive-"))).toHaveLength(30);
    expect(sequence.filter(id => id.startsWith("bg-mix-")).length).toBeGreaterThan(20);
    expect(new Set(sequence).size).toBe(sequence.length);
  });
  it("retains the previous background choices", () => {
    expect(BACKGROUND_VIDEOS.some(item => item.id === "bg-pix-11")).toBe(true);
    expect(BACKGROUND_VIDEOS.some(item => item.id === "bg-legacy")).toBe(true);
    expect(getBackgroundVideoSequence("bg-legacy")).toHaveLength(1);
  });
});