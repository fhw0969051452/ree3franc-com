import { describe, expect, it } from "vitest";
import { isSupportedAudioFile } from "@/lib/floatingBannerAudio";

describe("floating banner music imports", () => {
  it("allows recognizable audio files and rejects unrelated files", () => {
    expect(isSupportedAudioFile(new File(["audio"], "sample.mp3", { type: "audio/mpeg" }))).toBe(true);
    expect(isSupportedAudioFile(new File(["data"], "notes.txt", { type: "text/plain" }))).toBe(false);
  });
});
