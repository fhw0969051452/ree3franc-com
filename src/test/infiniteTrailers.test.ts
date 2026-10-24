import { describe, it, expect } from "vitest";
import { normalizeStaticTrailers, wrapTrailerIndex } from "@/lib/infiniteTrailers";

describe("rotation sans extrémités", () => {
  it("passe de la dernière carte à la première", () => expect(wrapTrailerIndex(140, 140)).toBe(0));
  it("passe de la première carte à la dernière", () => expect(wrapTrailerIndex(-1, 140)).toBe(139));
  it("conserve tous les trailers sans limite de douze ou vingt", () => {
    const rows = Array.from({ length: 150 }, (_, i) => ({ s: `film-${i}`, t: `Film ${i}`, tr: `https://www.youtube.com/watch?v=${String(i).padStart(11, "0")}` }));
    expect(normalizeStaticTrailers(rows)).toHaveLength(150);
  });
  it("retire les doublons de vidéo et les titres sans trailer", () => {
    expect(normalizeStaticTrailers([
      { s: "a", t: "A", tr: "https://youtu.be/abcdefghijk" },
      { s: "b", t: "B", tr: "https://www.youtube.com/watch?v=abcdefghijk" },
      { s: "c", t: "Faux domaine", tr: "https://notyoutube.com/watch?v=zyxwvutsrqp" },
      { s: "c", t: "C" },
    ])).toHaveLength(1);
  });
});