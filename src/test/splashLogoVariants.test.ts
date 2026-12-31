import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Launch splash logo", () => {
  it("uses the current GTGWHTE logo without rotating older logos", () => {
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain('<link rel="preload" as="image" href="/launch-glass-logo-v46.webp"');
    expect(html).toContain('<img src="/launch-glass-logo-v46.webp"');
    expect(html).not.toContain("var logoVariants=");
    expect(existsSync("public/launch-glass-logo-v46.webp")).toBe(true);
  });

  it("keeps all 650 existing splash variants and adds 200 distinct iOS combinations", () => {
    const html = readFileSync("index.html", "utf8");
    const stylesMatch = html.match(/var iosStyles=\[([^\]]+)\]/);
    const motionsMatch = html.match(/var iosMotions=\[([^\]]+)\]/);

    expect(html).toContain('var N=850,dk="ls-deck-850"');
    expect(html).toContain("d={o:previous.o.concat(added),p:previous.p}");
    expect(html).toContain("var extra=n-650,iosFamily=extra%20,iosPalette=Math.floor(extra/20)");
    expect(html).toContain("value.p<0||value.p>=size");
    expect(html).toContain('localStorage.removeItem("ls-deck-650")');
    expect(stylesMatch).not.toBeNull();
    expect(motionsMatch).not.toBeNull();

    const styles = [...stylesMatch![1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
    const motions = [...motionsMatch![1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
    const combinations = new Set(
      Array.from({ length: 200 }, (_, index) => `${index % styles.length}:${Math.floor(index / styles.length)}`),
    );

    expect(styles).toHaveLength(20);
    expect(new Set(styles).size).toBe(20);
    expect(motions).toEqual(["bloom", "drift", "orbit", "sheen", "ripple"]);
    expect(combinations.size).toBe(200);
    expect(html).toContain("@keyframes ls-ios-bloom");
    expect(html).toContain("@keyframes ls-ios-ripple");
    expect(html).toContain('#launch-splash[data-ios-style]::before{animation:none!important}');
  });
});
