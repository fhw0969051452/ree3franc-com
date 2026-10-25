import { describe, expect, it } from "vitest";
import { DEFAULT_VOICE_MODULATION, LEVELS_PER_FAMILY, STUDIO_SOUND_EFFECTS, VOICE_FAMILIES, VOICE_PRESETS, modulateVoiceParams, voiceParams } from "@/lib/studioMixer";

describe("studio mixer", () => {
  it("offers 40 distinct effect families and 1,000 distinct timbre treatments", () => {
    expect(VOICE_FAMILIES).toHaveLength(40);
    expect(LEVELS_PER_FAMILY).toBe(25);
    expect(VOICE_PRESETS).toHaveLength(1000);
    expect(new Set(VOICE_PRESETS.map(p => p.id)).size).toBe(1000);
    expect(VOICE_FAMILIES.every(family => VOICE_PRESETS.some(preset => preset.family === family.id))).toBe(true);
    expect(VOICE_FAMILIES.every(({ id }) => {
      const params = voiceParams(id, 25);
      return params.low !== 0 || params.high !== 0 || params.presence !== 0 || params.band !== null
        || params.ring !== 0 || params.drive !== 0 || params.delay !== 0 || params.reverb !== 0
        || params.chorus !== 0 || params.lowpass !== 20000;
    })).toBe(true);
  });
  it("grave lowers highs and boosts lows, aigu does the opposite", () => {
    expect(voiceParams("grave", 25).low).toBeGreaterThan(0);
    expect(voiceParams("grave", 25).high).toBeLessThan(0);
    expect(voiceParams("aigu", 25).high).toBeGreaterThan(0);
  });
  it("robot uses ring modulation", () => {
    expect(voiceParams("robot", 10).ring).toBeGreaterThan(0);
  });
  it("provides expressive sound-effect triggers for animation and crowd sounds", () => {
    expect(STUDIO_SOUND_EFFECTS).toHaveLength(40);
    expect(new Set(STUDIO_SOUND_EFFECTS.map(effect => effect.id)).size).toBe(40);
    expect(STUDIO_SOUND_EFFECTS.map(effect => effect.id)).toEqual(expect.arrayContaining(["laugh", "cry", "surprise", "applause"]));
  });
  it("modulates the intensity and tonal balance without exceeding mixer limits", () => {
    const base = voiceParams("robot", 25);
    expect(modulateVoiceParams(base, { ...DEFAULT_VOICE_MODULATION, amount: 0, low: 4, high: -2 })).toMatchObject({
      low: 4,
      high: -2,
      ring: 0,
      drive: 0,
      reverb: 0,
      lowpass: 20000,
      band: null,
    });
    expect(modulateVoiceParams(base, { ...DEFAULT_VOICE_MODULATION, amount: 250, low: 30 }).low).toBe(18);
  });
  it("allows manual control of reverb, echo, distortion and chorus", () => {
    const result = modulateVoiceParams(voiceParams("robot", 25), {
      ...DEFAULT_VOICE_MODULATION, reverb: 25, delay: 30, drive: 15, chorus: 20,
    });
    expect(result).toMatchObject({ reverb: 0.25, delay: 0.3, drive: 0.15, chorus: 0.2 });
    expect(modulateVoiceParams(voiceParams("robot", 25), {
      ...DEFAULT_VOICE_MODULATION, reverb: -50, delay: -50, drive: -50, chorus: -50,
    })).toMatchObject({ reverb: 0, delay: 0, drive: 0, chorus: 0 });
  });
});
