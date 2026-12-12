import { describe, expect, it } from "vitest";
import { getCentralWorldAnnouncements } from "@/data/centralWorldAnnouncements";

const zones = ["gaming", "cinema", "music", "sport", "pets", "exploration", "racing", "anime", "nature", "creation"];

describe("Central World announcements", () => {
  it("builds a large, non-repeating local announcement cycle for every zone and language", () => {
    for (const zone of zones) {
      for (const locale of ["fr-FR", "en-US"]) {
        const messages = getCentralWorldAnnouncements(zone, locale);
        expect(messages).toHaveLength(1000);
        expect(new Set(messages).size).toBe(messages.length);
      }
    }
  });

  it("falls back to the exploration zone for unknown modes", () => {
    expect(getCentralWorldAnnouncements("unknown", "fr")).toEqual(getCentralWorldAnnouncements("exploration", "fr"));
  });

  it("starts from a different local-time segment without repeating inside the cycle", () => {
    const morning = getCentralWorldAnnouncements("gaming", "fr", 8);
    const evening = getCentralWorldAnnouncements("gaming", "fr", 19);
    expect(morning[0]).not.toBe(evening[0]);
    expect(new Set(evening).size).toBe(evening.length);
  });
});
