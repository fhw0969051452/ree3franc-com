import { describe, expect, it } from "vitest";
import { channelSourceUrl, isAllowedGifUrl, mediaKind, reactionTotals, youtubeId } from "@/lib/channelMedia";

describe("channelMedia", () => {
  it("detects players", () => {
    expect(youtubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(mediaKind("https://x.com/a.mp3")).toBe("audio");
    expect(mediaKind("https://x.com/a.mp4")).toBe("video");
  });
  it("keeps YouTube Music in the official YouTube video player", () => {
    expect(mediaKind("https://music.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("youtube");
    expect(youtubeId("https://evil.example/youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeId("https://www.youtube.com/watch?feature=share&v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });
  it("sends likes and comments to the original video or music platform, not a site login", () => {
    expect(channelSourceUrl("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(channelSourceUrl("https://youtu.be/dQw4w9WgXcQ", true)).toBe("https://music.youtube.com/watch?v=dQw4w9WgXcQ");
  });
  it("only accepts GIFs from public GIF banks", () => {
    expect(isAllowedGifUrl("https://media.giphy.com/media/abc/giphy.gif")).toBe(true);
    expect(isAllowedGifUrl("https://media.tenor.com/x.gif")).toBe(true);
    expect(isAllowedGifUrl("https://evil.example/x.gif")).toBe(false);
  });
  it("counts likes and dislikes", () => {
    expect(reactionTotals([{ value: 1 }, { value: 1 }, { value: -1 }])).toEqual({ likes: 2, dislikes: 1 });
  });
});
