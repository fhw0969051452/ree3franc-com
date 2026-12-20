// Suivi des pages de bande-annonce (/trailer/… et /lecture/…) par date de modification.
// Chaque URL garde [signature du contenu, modifiée le, notifiée le] (secondes epoch).
// Seules les pages nouvelles ou modifiées depuis leur dernière notification sont renvoyées
// aux moteurs ; les ~29 000 autres ne sont jamais renvoyées.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

export const STATE_PATH = resolve("scripts/data/trailer-index-state.json");
const VERSION = 1;

export const nowSec = () => Math.floor(Date.now() / 1000);
export const signature = (parts) => createHash("sha1").update(parts.map((p) => String(p ?? "")).join("\u241f")).digest("hex").slice(0, 8);
export const lastmodDate = (sec) => new Date(sec * 1000).toISOString().slice(0, 10);

export function loadState(path = STATE_PATH) {
  if (!existsSync(path)) return null;
  try {
    const j = JSON.parse(readFileSync(path, "utf8"));
    return j?.v === VERSION && j.urls ? j : null;
  } catch {
    return null;
  }
}

export function saveState(state, path = STATE_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(state));
}

// entries: [{ path, sig }] — état courant du catalogue. Sans état précédent, tout est
// considéré déjà notifié (référence de départ) : aucun envoi massif à la première exécution.
export function syncState(previous, entries, now = nowSec()) {
  const baseline = !previous;
  const urls = {};
  let added = 0;
  let changed = 0;
  for (const { path, sig } of entries) {
    const old = previous?.urls[path];
    if (!old) {
      urls[path] = baseline ? [sig, now, now] : [sig, now, 0];
      if (!baseline) added++;
    } else if (old[0] !== sig) {
      urls[path] = [sig, now, old[2]];
      changed++;
    } else {
      urls[path] = old;
    }
  }
  const retained = previous ? Object.keys(previous.urls).filter((p) => !(p in urls)).length : 0;
  for (const [path, entry] of Object.entries(previous?.urls ?? {})) {
    if (!(path in urls)) urls[path] = entry;
  }
  return { state: { v: VERSION, urls }, added, changed, retained, baseline };
}

export const pendingPaths = (state) => Object.entries(state?.urls ?? {}).filter(([, [, m, n]]) => !n || n < m).map(([p]) => p);

export function markNotified(state, paths, now = nowSec()) {
  for (const p of paths) {
    const e = state.urls[p];
    if (e) e[2] = Math.max(now, e[1]);
  }
}
