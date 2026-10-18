import { describe, expect, it } from "vitest";
import { VOICE_PRESETS, voiceParams } from "@/lib/studioMixer";

describe("studio mixer", () => {
  it("offers 300 distinct voice tones", () => {
    expect(VOICE_PRESETS).toHaveLength(300);
    expect(new Set(VOICE_PRESETS.map(p => p.id)).size).toBe(300);
  });
  it("grave lowers highs and boosts lows, aigu does the opposite", () => {
    expect(voiceParams("grave", 25).low).toBeGreaterThan(0);
    expect(voiceParams("grave", 25).high).toBeLessThan(0);
    expect(voiceParams("aigu", 25).high).toBeGreaterThan(0);
  });
  it("robot uses ring modulation", () => {
    expect(voiceParams("robot", 10).ring).toBeGreaterThan(0);
  });
});
