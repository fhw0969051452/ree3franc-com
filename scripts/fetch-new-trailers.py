#!/usr/bin/env python3
"""Offline refresh of the newest official trailers (films, séries, anime/manga).

Run manually, never at runtime (no paid search, no credits):
  pip install --target /tmp/pylib yt-dlp
  PYTHONPATH=/tmp/pylib python3 scripts/fetch-new-trailers.py list   # newest uploads of official channels → /tmp/newtr
  python3 scripts/fetch-new-trailers.py match                        # catalogue + version shards + public/trailer-feed

Sources, all public and keyless:
- the platforms' and distributors' own YouTube channels (Prime Video, Amazon MGM, Netflix, Disney+,
  Apple TV+, HBO Max, Paramount+, Crunchyroll, ADN, A24, Lionsgate, AlloCiné…), newest uploads only;
- AniList (current and next anime seasons with their official trailer);
- Cinemeta (new films/series of the year, used to identify trailers of titles not yet in the catalogue).
Version shards in public/trailer-versions/ are merged, never replaced, so older versions stay.
public/trailer-feed/latest.json lists the newest trailers for the Cinéma, Sélection and Répertoire rails.
"""
import importlib.util, json, re, subprocess, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("plat", ROOT / "scripts/fetch-platform-trailers.py")
plat = importlib.util.module_from_spec(spec)
spec.loader.exec_module(plat)
norm, candidates, version_of, shard_of = plat.norm, plat.candidates, plat.version_of, plat.shard_of
set_upload_date = plat.set_upload_date
TRAILER, REJECT = plat.TRAILER, plat.REJECT

DATA = ROOT / "scripts/data"
VERSIONS = ROOT / "public/trailer-versions"
FEED = ROOT / "public/trailer-feed"
CACHE = Path("/tmp/newtr")
RECENT = 220  # newest uploads read per channel

# handle → (label, language, default version, what the channel publishes)
CHANNELS = {h: (*v, "anime" if h in {"animationdigitalnetwork", "CrunchyrollFR", "Crunchyroll", "WakanimFR", "KanaHomeVideo", "NetflixAnime", "MuseAsia", "AniplexUSA", "TOHOanimation"} else "live")
            for h, v in plat.CHANNELS.items()}
CHANNELS.update({
    "AmazonMGMStudios": ("Amazon MGM Studios", "en", "vo", "live"),
    "PrimeVideoUK": ("Prime Video", "en", "vo", "live"),
    "allocine": ("AlloCiné", "fr", "vf", "live"),
    "A24": ("A24", "en", "vo", "live"),
    "Lionsgate": ("Lionsgate", "en", "vo", "live"),
    "ParamountPictures": ("Paramount", "en", "vo", "live"),
    "ParamountPlus": ("Paramount+", "en", "vo", "live"),
    "WarnerBrosPictures": ("Warner Bros", "en", "vo", "live"),
    "UniversalPictures": ("Universal", "en", "vo", "live"),
    "SonyPictures": ("Sony Pictures", "en", "vo", "live"),
    "20thCenturyStudios": ("20th Century Studios", "en", "vo", "live"),
    "MarvelEntertainment": ("Marvel", "en", "vo", "live"),
    "Pixar": ("Pixar", "en", "vo", "live"),
    "DreamWorksAnimation": ("DreamWorks", "en", "vo", "live"),
    "Peacock": ("Peacock", "en", "vo", "live"),
    "hulu": ("Hulu", "en", "vo", "live"),
    "AppleTVFrance": ("Apple TV+", "fr", "vf", "live"),
    "PrimeVideoIN": ("Prime Video", "en", "vo", "live"),
    "NetflixAsia": ("Netflix", "en", "sub", "live"),
    "toeianimation": ("Toei Animation", "ja", "vo", "anime"),
    "kadokawaanime": ("KADOKAWA", "ja", "vo", "anime"),
    "AnimeLimitedFR": ("Anime Limited", "fr", "vostfr", "anime"),
    "CrunchyrollCollection": ("Crunchyroll", "en", "sub", "anime"),
    "GKIDSfilms": ("GKIDS", "en", "sub", "anime"),
})
STREAMING = plat.STREAMING | {"Peacock", "Hulu"}
STATUS = re.compile(r"\bjust added\b|disponible|now streaming|available now|coming soon|prochainement", re.I)


def get(url, body=None, t=30):
    head = {"User-Agent": "Mozilla/5.0 Central20158", "Accept": "application/json"}
    if body is not None:
        head["Content-Type"] = "application/json"
        body = json.dumps(body).encode()
    return json.load(urllib.request.urlopen(urllib.request.Request(url, body, head), timeout=t))


def list_channel(handle):
    dest = CACHE / f"{handle}.tsv"
    if dest.exists() and dest.stat().st_size:
        cached = [line for line in dest.read_text().splitlines() if line]
        if cached and all(len(line.split("\t", 2)) == 3 for line in cached):
            return handle, len(cached)
    r = subprocess.run([sys.executable, "-m", "yt_dlp", "--flat-playlist", "--ignore-errors", "--playlist-end", str(RECENT),
                        "--print", "%(id)s\t%(title)s\t%(timestamp)s", f"https://www.youtube.com/@{handle}/videos"],
                       capture_output=True, text=True, timeout=900)
    dest.write_text(r.stdout)
    return handle, r.stdout.count("\n")


def list_anilist():
    y, m = date.today().year, date.today().month
    seasons = ["WINTER", "SPRING", "SUMMER", "FALL"]
    cur = (m - 1) // 3 if m != 12 else 0
    cy = y + 1 if m == 12 else y
    wanted = [(seasons[cur], cy), (seasons[(cur + 1) % 4], cy + (cur == 3)), (seasons[(cur - 1) % 4], cy - (cur == 0))]
    q = """query($p:Int,$s:MediaSeason,$y:Int){Page(page:$p,perPage:50){pageInfo{hasNextPage}
      media(season:$s,seasonYear:$y,type:ANIME,isAdult:false,sort:POPULARITY_DESC){id format seasonYear startDate{year}
      title{romaji english native} synonyms description(asHtml:false) genres coverImage{extraLarge large} trailer{id site}}}}"""
    out = []
    for s, yr in wanted:
        for p in range(1, 7):
            for attempt in range(4):
                try:
                    page = get("https://graphql.anilist.co", {"query": q, "variables": {"p": p, "s": s, "y": yr}})["data"]["Page"]
                    break
                except Exception:
                    time.sleep(8 * (attempt + 1))
            else:
                break
            out += page["media"]
            time.sleep(1)
            if not page["pageInfo"]["hasNextPage"]:
                break
    (CACHE / "anilist.json").write_text(json.dumps(out))
    return len(out)


def list_cinemeta():
    base = "https://v3-cinemeta.strem.io"
    metas = []
    for kind in ("movie", "series"):
        for cat in ("year", "top"):
            for skip in range(0, 500, 100):
                try:
                    page = get(f"{base}/catalog/{kind}/{cat}/skip={skip}.json").get("metas", [])
                except Exception:
                    break
                metas += [{**m, "_kind": kind} for m in page]
    (CACHE / "cinemeta.json").write_text(json.dumps(metas))
    return len(metas)


def do_list():
    CACHE.mkdir(exist_ok=True)
    print("AniList seasons:", list_anilist(), flush=True)
    print("Cinemeta:", list_cinemeta(), flush=True)
    with ThreadPoolExecutor(8) as ex:
        for h, n in ex.map(list_channel, CHANNELS):
            print(f"@{h}: {n} videos", flush=True)



def clean_html(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\(Source:[^)]*\)|\[Written by[^\]]*\]", "", text, flags=re.I)
    return re.sub(r"\s+", " ", text).strip()[:600]


def thumb(vid):
    return f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg"


def guess_kind(title, channel_kind):
    if channel_kind == "anime":
        return "film-anime" if re.search(r"\bfilm\b|\bmovie\b|劇場版", title, re.I) else "serie-anime"
    return "serie" if re.search(r"saison|season|s[ée]rie|series|episode|\bS\d\b", title, re.I) else "film"


def feed_kind(kind):
    return kind if kind in ("film", "serie", "serie-anime", "film-anime") else ("serie-anime" if "anime" in (kind or "") else "film")


def load_versions():
    out = {}
    for f in VERSIONS.glob("*.json"):
        for k, e in json.loads(f.read_text()).items():
            e["p"] = {p: set(v) for p, v in (e.get("p") or {}).items()}
            out[k] = e
    return out


def do_match():
    caches = plat.load_caches()
    by_name = {f.name: f for f in caches}
    anime_file, film_file, serie_file = by_name["repertoire-anime.json"], by_name["repertoire-films-4.json"], by_name["repertoire-series-trailers-2.json"]
    index = {}
    for f, items in caches.items():
        for it in items:
            for name in {it.get("title"), it.get("titleFr"), it.get("original")} - {None, ""}:
                k = norm(name)
                if len(k) >= 3:
                    index.setdefault(k, []).append((f, it))
    versions = load_versions()
    stats = dict(trailers=0, matched=0, filled=0, added_film=0, added_serie=0, added_anime=0, versions_new=0)
    feed = []  # (rank, entry)

    def add(file, item, key):
        caches[file].append(item)
        index.setdefault(key, []).append((file, item))
        for extra in item.pop("_names", []):
            ek = norm(extra)
            if len(ek) >= 3 and ek not in index:
                index[ek] = [(file, item)]

    def fill(key, vid):
        works = {(it.get("year") or "")[:4] for _, it in index[key]}
        if len(works) == 1:
            for _, it in index[key]:
                if "youtu" not in (it.get("trailer") or ""):
                    it["trailer"] = f"https://www.youtube.com/watch?v={vid}"
                    stats["filled"] += 1

    def version(key, vid, ver, lang, label, title, streaming):
        entry = versions.setdefault(key, {"t": index[key][0][1]["title"], "v": [], "p": {}})
        if not any(v["id"] == vid for v in entry["v"]):
            entry["v"].insert(0, {"id": vid, "ver": ver, "lang": lang, "p": label, "title": title[:120]})
            stats["versions_new"] += 1
        if streaming:
            entry["p"].setdefault(label, set()).add(ver)

    # --- new films/series of the year (Cinemeta: poster, summary, official trailer) ---
    cinemeta = {}
    year = date.today().year
    for m in json.loads((CACHE / "cinemeta.json").read_text()) if (CACHE / "cinemeta.json").exists() else []:
        k = norm(m.get("name"))
        if len(k) >= 3 and k not in cinemeta and str(m.get("year") or m.get("releaseInfo") or "")[:4].isdigit():
            cinemeta[k] = m

    def from_cinemeta(m, vid=None):
        imdb = m.get("imdb_id") or m.get("id")
        kind = "serie" if m["_kind"] == "series" else "film"
        item = {"title": m["name"], "year": str(m.get("year") or m.get("releaseInfo") or "")[:4],
                "summary": (m.get("description") or "")[:600], "image": f"https://images.metahub.space/poster/large/{imdb}/img",
                "genre": (m.get("genres") or ["Drama"])[0], "kind": kind}
        tid = vid or next((t.get("source") for t in m.get("trailers") or [] if t.get("source")), None)
        if tid:
            item["trailer"] = f"https://www.youtube.com/watch?v={tid}"
        return item

    # --- anime of the current, next and previous seasons (AniList) ---
    anilist = {}
    season = json.loads((CACHE / "anilist.json").read_text()) if (CACHE / "anilist.json").exists() else []
    for a in season:
        for n in [*(a["title"] or {}).values(), *(a.get("synonyms") or [])]:
            k = norm(n)
            if len(k) >= 3:
                anilist.setdefault(k, a)

    def from_anilist(a, vid=None):
        t = a["title"]
        tr = a.get("trailer") or {}
        item = {"title": t.get("english") or t.get("romaji") or t.get("native"), "year": str(a.get("seasonYear") or (a.get("startDate") or {}).get("year") or ""),
                "summary": clean_html(a.get("description")), "image": (a.get("coverImage") or {}).get("extraLarge") or (a.get("coverImage") or {}).get("large"),
                "genre": next((g for g in a.get("genres") or []), "Animation"), "kind": "film-anime" if a.get("format") == "MOVIE" else "serie-anime",
                "_names": [n for n in [t.get("romaji"), t.get("native"), *(a.get("synonyms") or [])] if n]}
        vid = vid or (tr.get("id") if tr.get("site") == "youtube" else None)
        if vid:
            item["trailer"] = f"https://www.youtube.com/watch?v={vid}"
        return item

    # --- official channels, newest first ---
    for handle, (label, lang, default, ckind) in CHANNELS.items():
        path = CACHE / f"{handle}.tsv"
        if not path.exists():
            continue
        for rank, line in enumerate(path.read_text().splitlines()):
            fields = line.split("\t", 2)
            vid = fields[0]
            title = fields[1] if len(fields) > 1 else ""
            timestamp = fields[2] if len(fields) > 2 else ""
            if len(vid) != 11 or not TRAILER.search(title) or REJECT.search(title) or STATUS.search(title) and not re.search(r"trailer|bande", title, re.I):
                continue
            stats["trailers"] += 1
            names = candidates(title)
            hit = next((norm(c) for c in names if norm(c) in index), None)
            if not hit:
                key = next((norm(c) for c in names if norm(c) in (anilist if ckind == "anime" else cinemeta)), None)
                if key and ckind == "anime":
                    item = from_anilist(anilist[key], vid)
                    if item["image"]:
                        add(anime_file, item, key); hit = key; stats["added_anime"] += 1
                elif key:
                    item = from_cinemeta(cinemeta[key], vid)
                    add(film_file if item["kind"] == "film" else serie_file, item, key); hit = key
                    stats["added_film" if item["kind"] == "film" else "added_serie"] += 1
            ver = version_of(title, default)
            if hit:
                stats["matched"] += 1
                version(hit, vid, ver, lang, label, title, label in STREAMING)
                fill(hit, vid)
                it = index[hit][0][1]
                for _, matched_item in index[hit]:
                    set_upload_date(matched_item, vid, timestamp)
                feed.append((rank, {"id": vid, "title": it["title"], "video": title[:140], "kind": feed_kind(it.get("kind")),
                                    "cover": it.get("image") or thumb(vid), "year": it.get("year") or "", "p": label, "ver": ver, "key": hit}))
            else:
                name = names[0] if names else title
                feed.append((rank + 40, {"id": vid, "title": name[:90], "video": title[:140], "kind": guess_kind(title, ckind),
                                         "cover": thumb(vid), "year": "", "p": label, "ver": ver, "key": norm(name)}))

    # --- AniList and Cinemeta official trailers not yet seen on a channel ---
    for rank, a in enumerate(season):
        tr = a.get("trailer") or {}
        if tr.get("site") != "youtube" or not tr.get("id"):
            continue
        names = [norm(n) for n in [*(a["title"] or {}).values(), *(a.get("synonyms") or [])] if n]
        hit = next((k for k in names if k in index), None)
        if not hit:
            item = from_anilist(a)
            if not item["image"] or not item["title"]:
                continue
            hit = norm(item["title"]); add(anime_file, item, hit); stats["added_anime"] += 1
        version(hit, tr["id"], "vo", "ja", "Officiel", f"{index[hit][0][1]['title']} — PV officiel", False)
        fill(hit, tr["id"])
        it = index[hit][0][1]
        feed.append((rank // 2 + 5, {"id": tr["id"], "title": it["title"], "video": "PV officiel", "kind": feed_kind(it.get("kind")),
                                     "cover": it.get("image") or thumb(tr["id"]), "year": it.get("year") or "", "p": "Officiel", "ver": "vo", "key": hit}))
    for rank, m in enumerate(sorted(cinemeta.values(), key=lambda m: (-int(str(m.get("year") or m.get("releaseInfo"))[:4]), -(m.get("popularity") or 0)))):
        y = int(str(m.get("year") or m.get("releaseInfo"))[:4])
        tid = next((t.get("source") for t in m.get("trailers") or [] if t.get("source")), None)
        if y < year - 1 or not tid:
            continue
        k = norm(m["name"])
        if k not in index:
            item = from_cinemeta(m)
            add(film_file if item["kind"] == "film" else serie_file, item, k)
            stats["added_film" if item["kind"] == "film" else "added_serie"] += 1
        version(k, tid, "vo", "en", "Officiel", f"{m['name']} — Official Trailer", False)
        fill(k, tid)
        it = index[k][0][1]
        feed.append((rank // 2 + 5, {"id": tid, "title": it["title"], "video": "Bande-annonce officielle", "kind": feed_kind(it.get("kind")),
                                     "cover": it.get("image") or thumb(tid), "year": it.get("year") or "", "p": "Officiel", "ver": "vo", "key": k}))

    # --- write catalogue caches, merged version shards and the newest-trailer feed ---
    for f, items in caches.items():
        for it in items:
            it.pop("_names", None)
        f.write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")))
    shards = {}
    for k, e in versions.items():
        if not e["v"] and not e["p"]:
            continue
        e["p"] = {p: sorted(v) for p, v in e["p"].items()}
        e["v"] = e["v"][:12]
        shards.setdefault(shard_of(k), {})[k] = e
    for sh, entries in shards.items():
        (VERSIONS / f"{sh}.json").write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")))
    seen_id, seen_key, per_kind, out = set(), set(), {}, []
    for _, e in sorted(feed, key=lambda r: r[0]):
        if e["id"] in seen_id or e["key"] in seen_key or per_kind.get(e["kind"], 0) >= 160:
            continue
        seen_id.add(e["id"]); seen_key.add(e["key"]); per_kind[e["kind"]] = per_kind.get(e["kind"], 0) + 1
        e.pop("key")
        out.append(e)
    FEED.mkdir(parents=True, exist_ok=True)
    (FEED / "latest.json").write_text(json.dumps({"updated": date.today().isoformat(), "items": out}, ensure_ascii=False, separators=(",", ":")))
    print(stats, "feed:", per_kind)


if __name__ == "__main__":
    {"list": do_list, "match": do_match}[(sys.argv[1:2] or ["match"])[0]]()
