#!/usr/bin/env node
// npm run catalog:update — import → régénération → notification.
//   --skip-import   ne pas réimporter (régénère depuis le cache scripts/data)
//   --no-ping       ne pas notifier (à faire après publication : npm run seo:ping)
//   --dry-run       n'envoie rien, affiche seulement les pages à notifier
//   anime series films seriesTrailers   limiter l'import à certaines sources
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ALL = ["anime", "series", "films", "seriesTrailers"];
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const sources = args.filter((a) => ALL.includes(a));
const DATA = "scripts/data";

function run(label, cmd, a) {
  console.log(`\n▶ ${label}`);
  const r = spawnSync(cmd, a, { stdio: "inherit", shell: process.platform === "win32" });
  return r.status === 0;
}

const shardCounts = () => {
  const out = {};
  if (!existsSync(DATA)) return out;
  for (const f of readdirSync(DATA)) {
    const m = f.match(/^repertoire-(.+)-\d+\.json$/);
    if (!m) continue;
    try { out[m[1]] = (out[m[1]] || 0) + JSON.parse(readFileSync(join(DATA, f), "utf8")).length; } catch { out[m[1]] = out[m[1]] || 0; }
  }
  return out;
};

if (!flag("--skip-import")) {
  const backup = mkdtempSync(join(tmpdir(), "catalog-data-"));
  if (existsSync(DATA)) cpSync(DATA, backup, { recursive: true });
  const before = shardCounts();
  const restore = () => {
    for (const f of readdirSync(DATA)) if (/^repertoire-.*\.json$/.test(f)) rmSync(join(DATA, f));
    cpSync(backup, DATA, { recursive: true });
    console.error("Cache restauré, catalogue inchangé.");
  };
  for (const src of sources.length ? sources : ALL) {
    if (!run(`Import ${src}`, "npx", ["tsx", "scripts/fetch-repertoire-data.ts", src])) {
      restore();
      console.error(`Import « ${src} » échoué : arrêt avant régénération.`);
      process.exit(1);
    }
  }
  // Garde-fou : un import interrompu laisse un cache tronqué.
  const after = shardCounts();
  for (const [k, n] of Object.entries(before)) {
    if (n > 0 && (after[k] || 0) < n * 0.8) {
      restore();
      console.error(`Source « ${k} » : ${n} → ${after[k] || 0} éléments (baisse > 20 %), import rejeté.`);
      process.exit(1);
    }
  }
  rmSync(backup, { recursive: true, force: true });
}

if (!run("Régénération (répertoire, pages et sitemaps de bandes-annonces)", "npx", ["tsx", "scripts/generate-repertoire.ts"])) process.exit(1);

if (flag("--no-ping")) {
  console.log("\nNotification ignorée (--no-ping). Après publication : npm run seo:ping, puis commiter scripts/data/trailer-index-state.json.");
} else if (!run("Notification (nouvelles pages de bande-annonce uniquement)", "node", ["scripts/ping-search-engines.mjs", ...(flag("--dry-run") ? ["--dry-run"] : [])])) {
  console.error("Notification en échec : relancer npm run seo:ping (les pages non notifiées restent en attente).");
}
console.log("\nTerminé. IndexNow est quasi instantané pour Bing/Yandex ; Google relit à son propre rythme.");
