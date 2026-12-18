import { describe, expect, it } from "vitest";
import {
  getHubVoiceProfiles,
  getRandomHubAnnouncement,
  getVoiceProfileOptionLabel,
} from "@/data/trainAnnouncements";

describe("hub voice profiles", () => {
  it("adds 50 distinct profiles to each major hub without mixing their pools", () => {
    const trainProfiles = getHubVoiceProfiles("train").filter((profile) => profile.hubType === "train");
    const ferryProfiles = getHubVoiceProfiles("ferry").filter((profile) => profile.hubType === "ferry");

    expect(trainProfiles).toHaveLength(50);
    expect(ferryProfiles).toHaveLength(50);
    expect(new Set(trainProfiles.map((profile) => profile.id)).size).toBe(50);
    expect(new Set(ferryProfiles.map((profile) => profile.id)).size).toBe(50);
    expect(trainProfiles.every((profile) => !profile.id.startsWith("ferry-"))).toBe(true);
    expect(ferryProfiles.every((profile) => !profile.id.startsWith("train-"))).toBe(true);
  });

  it("provides varied personas with anonymous option labels", () => {
    const profiles = getHubVoiceProfiles("train").filter((profile) => profile.hubType === "train");
    const label = getVoiceProfileOptionLabel(profiles[0], 0);

    expect(new Set(profiles.map((profile) => profile.gender)).size).toBeGreaterThan(1);
    expect(new Set(profiles.map((profile) => profile.age)).size).toBeGreaterThan(1);
    expect(label).toContain("Voix 01");
    expect(label).not.toContain(profiles[0].label);
  });

  it("does not speak generated profile labels in announcements", () => {
    const announcement = getRandomHubAnnouncement("fun", "train", { language: "fr-FR", voiceId: "train-voice-01" });
    const staleHubPreference = getRandomHubAnnouncement("info", "train", { language: "fr-FR", voiceId: "ferry-voice-07" });

    expect(announcement.voiceProfile.id).toBe("train-voice-01");
    expect(announcement.text).not.toContain("Profil 01");
    expect(staleHubPreference.lang).toBe("fr-FR");
    expect(staleHubPreference.voiceProfile.id).not.toBe("ferry-voice-07");
  });
});
