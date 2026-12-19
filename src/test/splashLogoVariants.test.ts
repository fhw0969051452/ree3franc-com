import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Launch splash logos", () => {
  it("preloads the current logo and rotates through all compact legacy variants without repeats", () => {
    const html = readFileSync("index.html", "utf8");
    const variants = [
      ...Array.from({ length: 7 }, (_, index) => `/launch-glass-logo-v${index + 1}.webp`),
      "/launch-glass-logo-v44.webp",
    ];

    expect(html).toContain('<link rel="preload" as="image" href="/launch-glass-logo-v44.webp"');
    expect(html).toContain('<img src="/launch-glass-logo-v44.webp"');
    for (const variant of variants) {
      expect(html).toContain(`"${variant}"`);
      expect(existsSync(`public/${variant.slice(1)}`)).toBe(true);
    }
    expect(html).toContain('logoKey="ls-logo-variant"');
    expect(html).toContain("(lastLogo+1+Math.floor(Math.random()*(logoVariants.length-1)))%logoVariants.length");
    expect(html).toContain('i.src=logoVariants[logoIndex]');

    const start = html.indexOf("var logoVariants=");
    const end = html.indexOf("var splashLocales=", start);
    const selectLogo = new Function("i", "localStorage", "Math", html.slice(start, end)) as (
      image: { src: string },
      storage: { getItem: () => string; setItem: (key: string, value: string) => void },
      math: Math,
    ) => void;
    const deterministicMath = Object.assign(Object.create(Math), { random: () => 0.5 }) as Math;
    for (let previous = 0; previous < variants.length; previous += 1) {
      const image = { src: "" };
      selectLogo(image, {
        getItem: () => String(previous),
        setItem: () => undefined,
      }, deterministicMath);
      expect(variants).toContain(image.src);
      expect(image.src).not.toBe(variants[previous]);
    }
  });
});
