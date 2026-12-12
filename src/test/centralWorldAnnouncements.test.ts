import { describe, expect, it } from "vitest";
import { getCentralWorldAnnouncements } from "@/data/centralWorldAnnouncements";

const zones = ["gaming", "cinema", "music", "sport", "pets", "exploration", "racing", "anime", "nature", "creation"];

describe("Central World announcements", () => {
  it("provides several distinct static announcements for every zone and supported copy language", () => {
    for (const zone of zones) {
      for (const locale of ["fr-FR", "en-US"]) {
        const messages = getCentralWorldAnnouncements(zone, locale);
        expect(messages.length).toBeGreaterThanOrEqual(3);
        expect(new Set(messages).size).toBe(messages.length);
      }
    }
  });

  it("falls back to the exploration zone for unknown modes", () => {
    expect(getCentralWorldAnnouncements("unknown", "fr")).toEqual(getCentralWorldAnnouncements("exploration", "fr"));
  });
});
