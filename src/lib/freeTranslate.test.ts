import { describe, expect, it } from "vitest";
import { splitText } from "./freeTranslate";

describe("complete article translation", () => {
  it("keeps a long paragraph without punctuation in bounded chunks", () => {
    const text = "Texte complet de l’article ".repeat(400).trim();
    const chunks = splitText(text);
    expect(chunks.every((chunk) => chunk.length <= 450)).toBe(true);
    expect(chunks.join("")).toBe(text);
  });
});