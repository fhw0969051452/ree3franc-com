#!/usr/bin/env python3
"""Offline import of Cinema films/series trailers + galleries from Cinemeta (free, keyless).

Run manually: python3 scripts/fetch-cinema-trailers.py
Merges into src/data/trailerDubs.json (original version under "en") and src/data/titleGalleries.json.
"""
import json, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DUBS, GAL = ROOT / "src/data/trailerDubs.json", ROOT / "src/data/titleGalleries.json"
norm = lambda s: re.sub(r"[^\w]", "", (s or "").lower())
BASE = "https://v3-cinemeta.strem.io"

def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Central20158/1.0"}), timeout=25))

def catalog(kind, cat, pages):
    out = []
    for p in range(pages):
        try:
            out += get(f"{BASE}/catalog/{kind}/{cat}/skip={p * 100}.json").get("metas", [])
        except Exception:
            pass
    return [(kind, m["id"]) for m in out if str(m.get("id", "")).startswith("tt")]

def meta(arg):
    kind, imdb = arg
    try:
        m = get(f"{BASE}/meta/{kind}/{imdb}.json")["meta"]
    except Exception:
        return None
    if any(g.lower() == "animation" for g in m.get("genres") or []) and kind == "series":
        pass
    imgs = [m.get("background"), m.get("poster"), f"https://images.metahub.space/background/large/{imdb}/img", f"https://images.metahub.space/poster/large/{imdb}/img"]
    imgs += [v.get("thumbnail") for v in (m.get("videos") or []) if v.get("thumbnail") and v.get("season", 1) > 0][:8]
    seen, uniq = set(), []
    for u in imgs:
        if u and u not in seen:
            seen.add(u); uniq.append(u)
    yt = next((t.get("source") for t in (m.get("trailers") or []) if t.get("source")), None) or next((s.get("ytId") for s in (m.get("trailerStreams") or []) if s.get("ytId")), None)
    return m.get("name"), uniq[:8], yt

ids = []
for kind in ("movie", "series"):
    for cat in ("top", "year", "imdbRating"):
        ids += catalog(kind, cat, 4)
ids = list(dict.fromkeys(ids))
dubs, gal = json.loads(DUBS.read_text()), json.loads(GAL.read_text())
added = trailers = 0
with ThreadPoolExecutor(12) as ex:
    for r in ex.map(meta, ids):
        if not r or not r[0]:
            continue
        key = norm(r[0])
        if r[1] and key not in gal:
            gal[key] = r[1]; added += 1
        if r[2]:
            entry = dubs.setdefault(key, {})
            if "en" not in entry:
                entry["en"] = r[2]; trailers += 1
DUBS.write_text(json.dumps(dubs, ensure_ascii=False, separators=(",", ":")))
GAL.write_text(json.dumps(gal, ensure_ascii=False, separators=(",", ":")))
print(f"ids={len(ids)} galleries+={added} trailers+={trailers} total_gal={len(gal)}")
