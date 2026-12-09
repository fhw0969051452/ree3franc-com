import { describe, expect, it } from "vitest";
import { filterDirectory } from "@/lib/repertoire";
import { normalizeTitle } from "@/lib/animeCache";
const items = [{ id: "1", title: "進撃の巨人", genre: "Action", description: "Тест", cover: "" }, { id: "2", title: "Naruto", genre: "Action", cover: "" }] as never[];
describe("foreign keyboard search", () => {
  it("finds Japanese and Cyrillic text in the Répertoire", () => {
    expect(filterDirectory(items, "巨人", "", false)).toHaveLength(1);
    expect(filterDirectory(items, "тест", "", false)).toHaveLength(1);
  });
  it("keeps non-Latin catalogue search keys", () => {
    expect(normalizeTitle("進撃の巨人")).toBe("進撃の巨人");
  });
});
