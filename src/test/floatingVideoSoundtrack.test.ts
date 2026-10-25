import { describe, expect, it } from "vitest";
import { FLOATING_VIDEO_SOUNDTRACK, orderSoundtrackForVideo, startFloatingVideoTrack } from "@/lib/floatingVideoSoundtrack";

describe("floating video soundtrack", () => {
  it("contains 40 unique audio tracks with explicit CC BY attribution", () => {
    expect(FLOATING_VIDEO_SOUNDTRACK).toHaveLength(40);
    expect(new Set(FLOATING_VIDEO_SOUNDTRACK.map((track) => track.id)).size).toBe(40);
    expect(FLOATING_VIDEO_SOUNDTRACK.every((track) =>
      track.url.endsWith(".mp3")
      && track.sourceUrl.startsWith("https://archive.org/details/")
      && track.licenseUrl === "https://creativecommons.org/licenses/by/4.0/",
    )).toBe(true);
  });

  it("prioritizes dubstep for action and sport videos", () => {
    const tracks = orderSoundtrackForVideo("sport action", () => 0);
    expect(tracks.slice(0, 2).every((track) => track.style === "dubstep")).toBe(true);
    expect(new Set(tracks.map((track) => track.id)).size).toBe(40);
  });

  it("defaults to hip-hop instrumental beats and keeps the full playlist", () => {
    const tracks = orderSoundtrackForVideo("anime romance", () => 0);
    expect(tracks[0].style).toBe("hip-hop instrumental");
    expect(tracks).toHaveLength(40);
  });

  it("starts a selected track at a moderate volume", async () => {
    const audio = { src: "", volume: 1, play: vi.fn().mockResolvedValue(undefined) };
    const result = await startFloatingVideoTrack(audio, FLOATING_VIDEO_SOUNDTRACK[0]);
    expect(audio.src).toBe(FLOATING_VIDEO_SOUNDTRACK[0].url);
    expect(audio.volume).toBe(0.4);
    expect(audio.play).toHaveBeenCalledOnce();
    expect(result).toEqual({ playing: true });
  });

  it("reports a rejected autoplay so the banner can offer manual playback", async () => {
    const error = new DOMException("Playback was prevented", "NotAllowedError");
    const audio = { src: "", volume: 1, play: vi.fn().mockRejectedValue(error) };
    const result = await startFloatingVideoTrack(audio, FLOATING_VIDEO_SOUNDTRACK[0]);
    expect(result).toEqual({ playing: false, error });
  });
});
