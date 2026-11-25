import { describe, expect, it } from "vitest";
import { videoRecord } from "../../scripts/trailer-discovery.mjs";

const video = { name: "Film — bande-annonce", description: "Bande-annonce du film", embedUrl: "https://www.youtube.com/embed/abcdefghijk", thumbnailUrl: "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg" };
describe("Truthful offline video discovery", () => {
  it("only lists actual dedicated watch pages", () => {
    expect(videoRecord(video, "/selection?anime=1")).toBeNull();
    expect(videoRecord(video, "/trailer/films/film.html")?.path).toBe("/trailer/films/film.html");
  });
  it("does not invent duration or publication dates for a normal trailer", () => {
    const record = videoRecord(video, "/trailer/films/film.html");
    expect(record?.duration).toBeNull();
    expect(record?.uploadDate).toBeNull();
  });
  it("rejects unsafe or non-playable embed addresses", () => {
    expect(videoRecord({ ...video, embedUrl: "https://malicious.example/embed/abcdefghijk" }, "/trailer/films/film.html")).toBeNull();
    expect(videoRecord({ ...video, thumbnailUrl: "javascript:alert(1)" }, "/trailer/films/film.html")).toBeNull();
  });
});