import { describe, expect, it } from "vitest";
import { videoMetadataFromHtml, videoRecord } from "../../scripts/trailer-discovery.mjs";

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
    expect(videoRecord({ ...video, uploadDate: "2022-01-01" }, "/trailer/films/film.html")?.uploadDate).toBeNull();
    expect(videoRecord({ ...video, uploadDate: "2022-01-01T10:15:30Z" }, "/trailer/films/film.html")?.uploadDate)
      .toBe("2022-01-01T10:15:30Z");
  });
  it("keeps static-page video discovery sourced from actual Open Graph watch metadata", () => {
    const metadata = videoMetadataFromHtml('<meta property="og:title" content="Some &amp; Film"><meta property="og:description" content="An actual trailer"><meta property="og:image" content="https://images.example/poster.jpg"><meta property="og:video:secure_url" content="https://www.youtube.com/embed/abcdefghijk?rel=0">');
    expect(videoRecord(metadata, "/trailer/films/some-film.html")).toMatchObject({
      name: "Some & Film",
      description: "An actual trailer",
      thumbnail: "https://images.example/poster.jpg",
      embed: "https://www.youtube.com/embed/abcdefghijk?rel=0",
      uploadDate: null,
    });
  });
  it("rejects unsafe or non-playable embed addresses", () => {
    expect(videoRecord({ ...video, embedUrl: "https://malicious.example/embed/abcdefghijk" }, "/trailer/films/film.html")).toBeNull();
    expect(videoRecord({ ...video, thumbnailUrl: "javascript:alert(1)" }, "/trailer/films/film.html")).toBeNull();
  });
});