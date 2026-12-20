import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Launch splash logo", () => {
  it("uses the current GTGWHTE logo without rotating older logos", () => {
    const html = readFileSync("index.html", "utf8");
    expect(html).toContain('<link rel="preload" as="image" href="/launch-glass-logo-v45.webp"');
    expect(html).toContain('<img src="/launch-glass-logo-v45.webp"');
    expect(html).not.toContain("var logoVariants=");
    expect(existsSync("public/launch-glass-logo-v45.webp")).toBe(true);
  });
});
