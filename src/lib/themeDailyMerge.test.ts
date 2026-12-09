import { describe, expect, it } from "vitest";
import { mergeThemeArticles } from "@/components/NewsThemes";
const a = (link: string) => ({ title: link, link, source_name: "s", description: "", image: null, keyword: "k" });
describe("daily theme articles", () => {
  it("adds new articles without removing or duplicating archived ones", () => {
    const merged = mergeThemeArticles([a("x"), a("y")], [a("y"), a("z")]);
    expect(merged.map((m) => m.link)).toEqual(["z", "x", "y"]);
  });
});
