#!/usr/bin/env python3
"""Offline poster check + repair for the catalogue caches (never at runtime).

  python3 scripts/repair-anime-posters.py          # check every poster, repair AniList ones
  python3 scripts/repair-anime-posters.py --sample # only report broken rates on a sample

AniList renames cover files over time, so old /cover/large/<id>-<hash>.jpg links
turn 404. The current extraLarge cover is fetched from the public AniList GraphQL
API (50 ids per request). Other hosts are only reported.
"""
import json, random, re, sys, time, urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "scripts/data"
UA = {"User-Agent": "Mozilla/5.0 Central20158"}


def alive(url):
    for method in ("HEAD", "GET"):
        try:
            req = urllib.request.Request(url, method=method, headers={**UA, "Range": "bytes=0-0"} if method == "GET" else UA)
            with urllib.request.urlopen(req, timeout=20) as r:
                if r.status < 400 and "image" in (r.headers.get("content-type") or "image"):
                    return True
        except urllib.error.HTTPError as e:
            if e.code in (404, 410, 403):
                return False
        except Exception:
            pass
    return False


def anilist_id(url):
    m = re.search(r"/cover/(?:large|medium|extraLarge)/(?:bx|b|nx|n)?(\d+)", url or "")
    return int(m.group(1)) if m else None


def covers(ids):
    q = "query($ids:[Int]){Page(perPage:50){media(id_in:$ids,type:ANIME){id coverImage{extraLarge large}}}}"
    body = json.dumps({"query": q, "variables": {"ids": ids}}).encode()
    for attempt in range(5):
        try:
            req = urllib.request.Request("https://graphql.anilist.co", body, {**UA, "Content-Type": "application/json", "Accept": "application/json"})
            media = json.load(urllib.request.urlopen(req, timeout=30))["data"]["Page"]["media"]
            return {m["id"]: m["coverImage"]["extraLarge"] or m["coverImage"]["large"] for m in media}
        except Exception:
            time.sleep(5 * (attempt + 1))
    return {}


def main():
    sample = "--sample" in sys.argv
    files = {f: json.loads(f.read_text()) for f in sorted(DATA.glob("repertoire-*.json"))}
    items = [(f, it) for f, l in files.items() for it in l if it.get("image")]
    if sample:
        items = random.sample(items, 600)
    elif "--all" not in sys.argv:  # samples show only AniList links decay
        items = [p for p in items if "anilist" in p[1]["image"]]
    with ThreadPoolExecutor(48) as ex:
        ok = list(ex.map(lambda p: alive(p[1]["image"]), items))
    broken = [p for p, good in zip(items, ok) if not good]
    host = lambda u: re.sub(r"^https?://([^/]+).*", r"\1", u)
    print("checked", len(items), "broken", len(broken), Counter(host(it["image"]) for _, it in broken).most_common())
    if sample:
        return
    todo = [(f, it, anilist_id(it["image"])) for f, it in broken if "anilist" in it["image"]]
    todo = [t for t in todo if t[2]]
    fixed = 0
    for n in range(0, len(todo), 50):
        found = covers([t[2] for t in todo[n:n + 50]])
        for f, it, i in todo[n:n + 50]:
            if found.get(i) and found[i] != it["image"]:
                it["image"] = found[i]
                fixed += 1
        time.sleep(0.8)
    for f, l in files.items():
        f.write_text(json.dumps(l, ensure_ascii=False, separators=(",", ":")))
    print("AniList covers repaired:", fixed, "of", len(todo))


if __name__ == "__main__":
    main()
