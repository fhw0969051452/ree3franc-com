#!/usr/bin/env python3
"""Offline import of localized trailer versions + 8-image galleries.

Run manually (no runtime search, no credits): python3 scripts/fetch-trailer-dubs.py
Writes src/data/trailerDubs.json and src/data/titleGalleries.json.
"""
import json, re, subprocess, sys, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DUBS = ROOT / "src/data/trailerDubs.json"
GAL = ROOT / "src/data/titleGalleries.json"
TERMS = {"fr": "bande annonce VF", "en": "official trailer English dub", "es": "tráiler doblado español", "de": "Trailer deutsch", "it": "trailer italiano doppiato", "pt": "trailer dublado", "ja": "予告 PV", "zh": "预告片 中文", "ko": "예고편 한국어", "ar": "إعلان مدبلج عربي", "hi": "trailer hindi dub", "ru": "трейлер русский дубляж", "tr": "fragman türkçe dublaj", "nl": "trailer nederlands", "pl": "zwiastun dubbing pl", "id": "trailer sub indo", "th": "ตัวอย่าง พากย์ไทย", "vi": "trailer vietsub"}
norm = lambda s: re.sub(r"[^\w]", "", (s or "").lower())

def post(url, body):
    req = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json", "Accept": "application/json", "User-Agent": "Mozilla/5.0 Central20158"})
    return json.load(urllib.request.urlopen(req, timeout=30))

def get(url, t=20):
    req = urllib.request.Request(url, headers={"User-Agent": "Central20158/1.0"})
    return json.load(urllib.request.urlopen(req, timeout=t))

Q = """query($p:Int,$s:[MediaStatus],$sort:[MediaSort]){Page(page:$p,perPage:50){media(type:ANIME,status_in:$s,sort:$sort,isAdult:false){id idMal title{english romaji} bannerImage coverImage{extraLarge}}}}"""

def titles():
    out = {}
    for status, sort, pages in ((["NOT_YET_RELEASED"], ["POPULARITY_DESC"], 2), (["RELEASING"], ["POPULARITY_DESC"], 2), (["FINISHED"], ["POPULARITY_DESC"], 2)):
        for p in range(1, pages + 1):
            for m in post("https://graphql.anilist.co", {"query": Q, "variables": {"p": p, "s": status, "sort": sort}})["data"]["Page"]["media"]:
                name = m["title"]["english"] or m["title"]["romaji"]
                out[norm(name)] = {"name": name, "idMal": m.get("idMal"), "extra": [m.get("bannerImage"), (m.get("coverImage") or {}).get("extraLarge")]}
            time.sleep(1)
    return out

def search(name, lang):
    try:
        r = subprocess.run([sys.executable, "-m", "yt_dlp", "--flat-playlist", "--print", "%(id)s|%(title)s", f"ytsearch5:{name} {TERMS[lang]}"], capture_output=True, text=True, timeout=60)
    except Exception:
        return None
    key = norm(name)[:12]
    for line in r.stdout.splitlines():
        vid, _, title = line.partition("|")
        if key and key in norm(title) and re.search(r"trailer|teaser|pv|bande|tráiler|fragman|zwiastun|трейлер|予告|预告|예고|إعلان|ตัวอย่าง", title, re.I):
            return vid
    return None

def gallery(info):
    imgs = []
    if info.get("idMal"):
        try:
            imgs += [p["jpg"].get("large_image_url") or p["jpg"].get("image_url") for p in get(f"https://api.jikan.moe/v4/anime/{info['idMal']}/pictures", 5)["data"]]
            time.sleep(0.5)
        except Exception:
            pass
    try:
        res = get("https://kitsu.io/api/edge/anime?" + urllib.parse.urlencode({"filter[text]": info["name"], "page[limit]": 1}), 8)["data"]
        if res:
            eps = get(f"https://kitsu.io/api/edge/anime/{res[0]['id']}/episodes?page[limit]=20", 8)["data"]
            imgs += [(e["attributes"].get("thumbnail") or {}).get("original") for e in eps]
            a = res[0]["attributes"]
            imgs += [(a.get("coverImage") or {}).get("original"), (a.get("posterImage") or {}).get("original")]
    except Exception:
        pass
    seen = []
    for u in imgs + info["extra"]:
        if u and u not in seen:
            seen.append(u)
    return seen[:8]

def main():
    all_titles = titles()
    dubs = json.loads(DUBS.read_text()) if DUBS.exists() else {}
    gals = json.loads(GAL.read_text()) if GAL.exists() else {}
    print("titles fetched", len(all_titles), flush=True)
    todo = [k for k in all_titles if k not in gals or len(gals[k]) < 8]
    with ThreadPoolExecutor(6) as ex:
        for n, (k, g) in enumerate(zip(todo, ex.map(lambda k: gallery(all_titles[k]), todo))):
            gals[k] = g
            if n % 20 == 0: GAL.write_text(json.dumps(gals, ensure_ascii=False)); print("gal", n, flush=True)
    GAL.write_text(json.dumps(gals, ensure_ascii=False))
    jobs = [(k, info["name"], lang) for k, info in all_titles.items() for lang in TERMS if lang not in dubs.get(k, {})]
    print("titles", len(all_titles), "searches", len(jobs), flush=True)
    with ThreadPoolExecutor(8) as ex:
        for i, ((k, _, lang), vid) in enumerate(zip(jobs, ex.map(lambda j: search(j[1], j[2]), jobs))):
            if vid:
                dubs.setdefault(k, {})[lang] = vid
            if i % 100 == 0:
                DUBS.write_text(json.dumps(dubs, ensure_ascii=False)); print(i, flush=True)
    DUBS.write_text(json.dumps(dubs, ensure_ascii=False))
    print("done", sum(len(v) for v in dubs.values()))

main()
