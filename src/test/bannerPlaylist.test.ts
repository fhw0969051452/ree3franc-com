import { describe, expect, it } from "vitest";
import bannerMedia from "../../supabase/functions/_shared/bannerMedia.json";
import { pickNextWithoutRepeats } from "../lib/bannerPlaylist";

describe("banner playlist", () => {
  it("plays each item once per cycle and avoids repeating at the cycle boundary", () => {
    const items = ["a", "b", "c"];
    const played = new Set<string>();
    const selections = items.map((_, index) =>
      pickNextWithoutRepeats(items, played, index ? items[index - 1] : undefined, () => 0),
    );

    expect(new Set(selections).size).toBe(items.length);
    const last = selections[selections.length - 1];
    const next = pickNextWithoutRepeats(items, played, last, () => 0);
    expect(next).not.toBe(last);
  });

  it("returns no item for an empty playlist", () => {
    expect(pickNextWithoutRepeats([], new Set())).toBeUndefined();
  });

  it("contains no MP3 entries with identical file size and duration", () => {
    const audioSignatures = bannerMedia.audio.map(
      ({ sizeBytes, durationSeconds }) => `${sizeBytes}:${durationSeconds}`,
    );

    expect(new Set(audioSignatures).size).toBe(audioSignatures.length);
  });
});
