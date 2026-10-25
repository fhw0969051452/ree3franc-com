import { describe, expect, it } from "vitest";
import { parseYouTubePlaylistId } from "@/lib/youtubePlaylist";

describe("YouTube playlist URLs", () => {
  it("accepts regular and Music playlist URLs", () => {
    expect(parseYouTubePlaylistId("https://www.youtube.com/playlist?list=PL1234567890")).toBe("PL1234567890");
    expect(parseYouTubePlaylistId("https://music.youtube.com/playlist?list=PL_1234567890")).toBe("PL_1234567890");
  });

  it("rejects non-playlist, non-YouTube, and malformed URLs", () => {
    expect(parseYouTubePlaylistId("https://youtube.com/watch?v=abc&list=PL1234567890")).toBeNull();
    expect(parseYouTubePlaylistId("https://example.com/playlist?list=PL1234567890")).toBeNull();
    expect(parseYouTubePlaylistId("not a URL")).toBeNull();
  });
});
