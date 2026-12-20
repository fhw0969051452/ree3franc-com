import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const repoRoot = process.cwd();
const generator = resolve(repoRoot, "scripts/generate-repertoire.ts");
const tsxCli = resolve(repoRoot, "node_modules/tsx/dist/cli.mjs");
let fixtureRoot = "";

afterEach(() => {
  if (fixtureRoot) rmSync(fixtureRoot, { recursive: true, force: true });
  fixtureRoot = "";
});

describe("repertoire generation safety", () => {
  it("keeps historical pages and sitemap shards reachable after a smaller catalogue build", () => {
    fixtureRoot = mkdtempSync(join(tmpdir(), "repertoire-preserve-"));
    const dataDir = join(fixtureRoot, "scripts", "data");
    const publicDir = join(fixtureRoot, "public");
    const retiredTrailer = join(publicDir, "trailer", "retired", "retained.html");
    const retiredRepertoire = join(publicDir, "repertoire-films-anime-999.html");
    const oldRepertoireMap = "sitemap-repertoire-legacy.xml";
    const oldTrailerMap = "sitemap-trailer-99.xml";
    mkdirSync(dataDir, { recursive: true });
    mkdirSync(dirname(retiredTrailer), { recursive: true });
    writeFileSync(
      join(dataDir, "repertoire-anime.json"),
      JSON.stringify([
        {
          title: "Retained film",
          year: "2024",
          summary: "An offline catalogue entry.",
          image: "https://example.com/poster.jpg",
          genre: "Drama",
          trailer: "https://www.youtube.com/watch?v=abcdefghijk",
          kind: "film-anime",
        },
      ]),
    );
    for (const source of ["films", "series", "series-trailers"]) {
      writeFileSync(join(dataDir, `repertoire-${source}.json`), "[]");
    }
    writeFileSync(
      join(dataDir, "trailer-index-state.json"),
      JSON.stringify({ v: 1, urls: { "/trailer/retired/retained.html": ["old-signature", 1, 1] } }),
    );

    writeFileSync(retiredRepertoire, "KEEP_RETIRED_REPERTOIRE_PAGE");
    writeFileSync(retiredTrailer, "KEEP_RETIRED_TRAILER_PAGE");
    writeFileSync(join(publicDir, oldRepertoireMap), "<urlset><url>old repertoire URL</url></urlset>");
    writeFileSync(join(publicDir, oldTrailerMap), "<urlset><url>old trailer URL</url></urlset>");
    writeFileSync(
      join(publicDir, "sitemap-index.xml"),
      `<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>https://gtgwhte.com/sitemap.xml</loc></sitemap><sitemap><loc>https://gtgwhte.com/sitemap-repertoire.xml</loc></sitemap><sitemap><loc>https://gtgwhte.com/${oldRepertoireMap}</loc></sitemap><sitemap><loc>https://gtgwhte.com/${oldTrailerMap}</loc></sitemap></sitemapindex>`,
    );

    execFileSync(process.execPath, [tsxCli, generator], {
      cwd: fixtureRoot,
      env: {
        ...process.env,
        REPERTOIRE_DATA: dataDir,
        REPERTOIRE_PUBLIC: publicDir,
        MAX_TRAILER_PAGES: "1",
      },
      timeout: 30_000,
      stdio: "pipe",
    });

    const mainIndex = readFileSync(join(publicDir, "sitemap-index.xml"), "utf8");
    const repertoireIndex = readFileSync(join(publicDir, "sitemap-repertoire.xml"), "utf8");
    expect(readFileSync(retiredRepertoire, "utf8")).toBe("KEEP_RETIRED_REPERTOIRE_PAGE");
    expect(readFileSync(retiredTrailer, "utf8")).toBe("KEEP_RETIRED_TRAILER_PAGE");
    expect(readFileSync(join(publicDir, oldRepertoireMap), "utf8")).toContain("old repertoire URL");
    expect(readFileSync(join(publicDir, oldTrailerMap), "utf8")).toContain("old trailer URL");
    const state = JSON.parse(readFileSync(join(dataDir, "trailer-index-state.json"), "utf8"));
    expect(state.urls["/trailer/retired/retained.html"]).toEqual(["old-signature", 1, 1]);
    expect(mainIndex).toContain(oldRepertoireMap);
    expect(mainIndex).toContain(oldTrailerMap);
    expect(mainIndex).not.toContain("sitemap-repertoire.xml</loc>");
    expect(repertoireIndex).toContain(oldRepertoireMap);
    expect(repertoireIndex).toContain(oldTrailerMap);
    expect(mainIndex).toMatch(/sitemap-repertoire-current-films-anime-[a-f0-9]+\.xml/);
    expect(mainIndex).toMatch(/sitemap-trailer-current-[a-f0-9]+\.xml/);
  });
});
