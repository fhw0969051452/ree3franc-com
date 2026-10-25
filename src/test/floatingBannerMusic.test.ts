import { describe, expect, it } from "vitest";
import { parseOfficialMusicEmbed } from "@/lib/floatingBannerEmbed";
import { isSupportedAudioFile } from "@/lib/floatingBannerAudio";

describe("floating banner music imports", () => {
  it("accepts official Spotify, Amazon Music, and SoundCloud embed players", () => {
    expect(parseOfficialMusicEmbed("https://open.spotify.com/embed/playlist/abc123")).toBe("https://open.spotify.com/embed/playlist/abc123");
    expect(parseOfficialMusicEmbed("https://music.amazon.com/embed/album/abc123")).toBe("https://music.amazon.com/embed/album/abc123");
    expect(parseOfficialMusicEmbed('<iframe src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F123"></iframe><script src="https://w.soundcloud.com/player/api.js"></script>')).toContain("https://w.soundcloud.com/player/");
  });

  it("does not execute scripts or load unapproved iframe origins", () => {
    expect(parseOfficialMusicEmbed('<script src="https://w.soundcloud.com/player/api.js"></script>')).toBeNull();
    expect(parseOfficialMusicEmbed('<iframe src="https://attacker.example/player"></iframe>')).toBeNull();
  });

  it("allows recognizable audio files and rejects unrelated files", () => {
    expect(isSupportedAudioFile(new File(["audio"], "sample.mp3", { type: "audio/mpeg" }))).toBe(true);
    expect(isSupportedAudioFile(new File(["data"], "notes.txt", { type: "text/plain" }))).toBe(false);
  });
});
