import { describe, it, expect } from "vitest";
import { storyKey } from "./newsDedupe";
describe("storyKey", () => {
  it("matches the same story from two sources", () => {
    expect(storyKey("Anjo the Mischievous Gal Manga obtient un anime")).toBe(storyKey("Anjo the Mischievous Gal Manga a un anime télé"));
  });
  it("keeps different stories apart", () => {
    expect(storyKey("One Piece chapitre 1200 date de sortie")).not.toBe(storyKey("One Piece film live action annoncé officiellement"));
  });
});
