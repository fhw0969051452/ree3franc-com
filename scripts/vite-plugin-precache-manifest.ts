import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

// Liste les JS/CSS/polices construits pour que le worker les précharge (lecture hors ligne).
export function precacheManifestPlugin(): Plugin {
  return {
    name: "precache-manifest",
    apply: "build",
    closeBundle() {
      const dir = path.resolve("dist/assets");
      if (!fs.existsSync(dir)) return;
      const urls = fs.readdirSync(dir)
        .filter((f) => /\.(js|css|woff2)$/.test(f) && fs.statSync(path.join(dir, f)).size < 1_500_000)
        .map((f) => `/assets/${f}`);
      fs.writeFileSync(path.resolve("dist/precache-manifest.json"), JSON.stringify({ urls }));
    },
  };
}
