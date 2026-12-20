#!/usr/bin/env python3
"""Offline import of official platform trailers (Prime Video, ADN, Crunchyroll, Netflix…).

Run manually, never at runtime (no paid search, no credits):
  pip install --target /tmp/pylib yt-dlp
  PYTHONPATH=/tmp/pylib python3 scripts/fetch-platform-trailers.py list    # cache channel uploads in /tmp/plat
  python3 scripts/fetch-platform-trailers.py match                         # fill catalogue + version shards

Sources are the platforms' own public YouTube channels (the only embeddable copy of
their trailers: Prime Video, Netflix, ADN… serve DRM players on their sites) plus the
public ADN catalogue, which tells whether each show is available dubbed (VF) or
subtitled (VOSTFR). Matching is by normalised title; an empty catalogue trailer is
filled only when that name maps to a single work, so homonyms are never mixed up.
Outputs: scripts/data/repertoire-*.json (missing trailers, new ADN shows) and
public/trailer-versions/<letter>.json (all versions per title, loaded on demand).
"""
import json, re, subprocess, sys, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "scripts/data"
OUT = ROOT / "public/trailer-versions"
CACHE = Path("/tmp/plat")

# handle → (platform label, channel language, default version when the title has no tag)
CHANNELS = {
    "animationdigitalnetwork": ("ADN", "fr", "vostfr"),
    "CrunchyrollFR": ("Crunchyroll", "fr", "vostfr"),
    "Crunchyroll": ("Crunchyroll", "en", "sub"),
    "WakanimFR": ("Crunchyroll", "fr", "vostfr"),
    "KanaHomeVideo": ("Kana", "fr", "vf"),
    "PrimeVideoFR": ("Prime Video", "fr", "vf"),
    "PrimeVideo": ("Prime Video", "en", "vo"),
    "NetflixFrance": ("Netflix", "fr", "vf"),
    "Netflix": ("Netflix", "en", "vo"),
    "NetflixAnime": ("Netflix", "en", "sub"),
    "DisneyPlusFR": ("Disney+", "fr", "vf"),
    "DisneyFR": ("Disney+", "fr", "vf"),
    "CANALPLUS": ("Canal+", "fr", "vf"),
    "AppleTV": ("Apple TV+", "en", "vo"),
    "HBOMaxFR": ("HBO Max", "fr", "vf"),
    "HBOMax": ("HBO Max", "en", "vo"),
    "ParamountPlusFR": ("Paramount+", "fr", "vf"),
    "UniversalPicturesFR": ("Universal", "fr", "vf"),
    "WarnerBrosFR": ("Warner Bros", "fr", "vf"),
    "SonyPicturesFR": ("Sony Pictures", "fr", "vf"),
    "Gaumont": ("Gaumont", "fr", "vf"),
    "MuseAsia": ("Muse Asia", "en", "sub"),
    "AniplexUSA": ("Aniplex", "en", "sub"),
    "TOHOanimation": ("TOHO animation", "ja", "vo"),
}

STREAMING = {"ADN", "Crunchyroll", "Prime Video", "Netflix", "Disney+", "Canal+", "Apple TV+", "HBO Max", "Paramount+"}

TRAILER = re.compile(r"bande[- ]?annonce|trailer|teaser|\bPV\b|予告|ティザー|official clip", re.I)
REJECT = re.compile(r"#shorts|\bshorts?\b|recap|récap|making[- ]of|interview|behind the scenes|coulisses|reaction|réaction|episode \d|épisode \d|\bep\.? ?\d|full episode|opening|ending|\bOST\b|music video|clip musical|playlist|live stream|en direct|podcast|compilation|best of|top \d", re.I)
TAGS = [
    ("vostfr", re.compile(r"\bVOSTF?R?\b|sous[- ]titr", re.I)),
    ("vf", re.compile(r"\bVF\b|version fran[cç]aise|\bdoubl[ée]|en fran[cç]ais", re.I)),
    ("dub", re.compile(r"english dub|\bdub(bed)?\b", re.I)),
    ("sub", re.compile(r"english sub|\bsub(titled)?\b", re.I)),
    ("vo", re.compile(r"\bVO\b|version originale|japanese audio|\bjp\b", re.I)),
]
# Everything after these words is not part of the work's name.
CUT = re.compile(r"\s*(?:[|│–—:\-•(\[]|\s)\s*(?:bande[- ]?annonce|official|officiel|trailer|teaser|\bPV\b|saison|season|partie|part|vf\b|vostfr|vo\b|\d{4}\b|nouvelle|new|final|main|le film|the movie|netflix|prime video|disney\+|apple tv|hbo|crunchyroll|adn\b)", re.I)
NOISE = re.compile(r"[\"«»“”]")


def norm(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]", "", s)

def video_id(url):
    match = re.search(r"(?:[?&]v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})", url or "")
    return match.group(1) if match else None

def parse_upload_timestamp(value):
    try:
        timestamp = int(value)
        if timestamp <= 0:
            return None
        return datetime.fromtimestamp(timestamp, timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    except (TypeError, ValueError, OverflowError, OSError):
        return None

def set_upload_date(item, vid, timestamp):
    upload_date = parse_upload_timestamp(timestamp)
    if upload_date and video_id(item.get("trailer")) == vid:
        item["uploadDate"] = upload_date

def fetch(url, headers=None, t=30):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 Central20158", **(headers or {})})
    return json.load(urllib.request.urlopen(req, timeout=t))


def list_channel(handle):
    dest = CACHE / f"{handle}.tsv"
    if dest.exists() and dest.stat().st_size:
        cached = [line for line in dest.read_text().splitlines() if line]
        if cached and all(len(line.split("\t", 2)) == 3 for line in cached):
            return handle, len(cached)
    r = subprocess.run([sys.executable, "-m", "yt_dlp", "--flat-playlist", "--ignore-errors", "--print", "%(id)s\t%(title)s\t%(timestamp)s",
                        f"https://www.youtube.com/@{handle}/videos"], capture_output=True, text=True, timeout=3000)
    dest.write_text(r.stdout)
    return handle, r.stdout.count("\n")


def list_adn():
    shows, off = [], 0
    while True:
        page = fetch(f"https://gw.api.animationdigitalnetwork.com/show/catalog?maxAgeCategory=18&limit=100&offset={off}", {"x-target-distribution": "fr"})["shows"]
        shows += page
        if len(page) < 100:
            break
        off += 100
        time.sleep(0.3)
    (CACHE / "adn.json").write_text(json.dumps(shows))
    return len(shows)


def do_list():
    CACHE.mkdir(exist_ok=True)
    print("ADN catalogue:", list_adn(), "shows")
    with ThreadPoolExecutor(6) as ex:
        for h, n in ex.map(list_channel, CHANNELS):
            print(f"@{h}: {n} videos", flush=True)


def version_of(title, default):
    for tag, rx in TAGS:
        if rx.search(title):
            return tag
    return default


def candidates(title):
    """Possible work names inside a video title, longest first."""
    t = NOISE.sub("", title)
    out = []
    head = CUT.split(t, 1)[0].strip(" -|:–—")
    if head:
        out.append(head)
    for part in re.split(r"\s*[|│–—]\s*|\s+-\s+|:\s+", t):
        part = CUT.split(part, 1)[0].strip(" -|:–—")
        if part and part not in out:
            out.append(part)
    return [c for c in out if len(norm(c)) >= 3]


def load_caches():
    files = sorted(DATA.glob("repertoire-*.json"))
    return {f: json.loads(f.read_text()) for f in files}


ALIASES = CACHE / "anilist-aliases.json"
_aliases = None


def anilist_aliases(title):
    """English/romaji/native names and synonyms of the closest AniList entry (cached)."""
    global _aliases
    if _aliases is None:
        _aliases = json.loads(ALIASES.read_text()) if ALIASES.exists() else {}
    if title not in _aliases:
        q = "query($s:String){Media(search:$s,type:ANIME){title{romaji english native} synonyms}}"
        names = []
        for attempt in range(4):
            try:
                body = json.dumps({"query": q, "variables": {"s": title}}).encode()
                req = urllib.request.Request("https://graphql.anilist.co", body, {"User-Agent": "Mozilla/5.0 Central20158", "Content-Type": "application/json", "Accept": "application/json"})
                m = json.load(urllib.request.urlopen(req, timeout=30))["data"]["Media"]
                names = [n for n in [*(m["title"] or {}).values(), *(m.get("synonyms") or [])] if n]
                break
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    break
                time.sleep(10 * (attempt + 1))
            except Exception:
                time.sleep(5)
        _aliases[title] = names
        ALIASES.write_text(json.dumps(_aliases))
        time.sleep(0.8)
    return _aliases[title]


def shard_of(key):
    c = key[:1]
    return c if c.isalnum() else "_"


def do_match():
    caches = load_caches()
    index = {}  # normalised title → list of (file, item)
    for f, items in caches.items():
        for it in items:
            for name in {it.get("title"), it.get("titleFr"), it.get("original")} - {None, ""}:
                k = norm(name)
                if len(k) >= 3:
                    index.setdefault(k, []).append((f, it))
    versions = {}  # key → {"versions": [...], "platforms": {platform: set(langs)}}
    found = matched = filled = 0
    for handle, (platform, lang, default) in CHANNELS.items():
        path = CACHE / f"{handle}.tsv"
        if not path.exists():
            continue
        for line in path.read_text().splitlines():
            fields = line.split("\t", 2)
            vid = fields[0]
            title = fields[1] if len(fields) > 1 else ""
            timestamp = fields[2] if len(fields) > 2 else ""
            if not vid or len(vid) != 11 or not TRAILER.search(title) or REJECT.search(title):
                continue
            found += 1
            hit = next((norm(c) for c in candidates(title) if norm(c) in index), None)
            if not hit:
                continue
            matched += 1
            ver = version_of(title, default)
            entry = versions.setdefault(hit, {"t": index[hit][0][1]["title"], "v": [], "p": {}})
            if not any(v["id"] == vid for v in entry["v"]):
                entry["v"].append({"id": vid, "ver": ver, "lang": lang, "p": platform, "title": title[:120]})
            if platform in STREAMING:  # distributors' channels say nothing about availability
                entry["p"].setdefault(platform, set()).add(ver)
            works = {(it.get("year") or "")[:4] for _, it in index[hit]}
            if len(works) == 1:
                for _, it in index[hit]:
                    if not it.get("trailer"):
                        it["trailer"] = f"https://www.youtube.com/watch?v={vid}"
                        filled += 1
            for _, it in index[hit]:
                set_upload_date(it, vid, timestamp)
    # ADN catalogue: language availability, and shows missing from the anime rubric.
    adn = json.loads((CACHE / "adn.json").read_text()) if (CACHE / "adn.json").exists() else []
    anime_file = next((f for f in caches if f.name == "repertoire-anime.json"), None)
    added = 0
    for s in adn:
        langs = {"vostf": "vostfr", "vf": "vf"}
        tags = sorted({langs.get(l, l) for l in s.get("languages") or []})
        k = norm(s.get("title"))
        if "|" in (s.get("title") or ""):
            continue  # promotional entries, not a work
        if k not in index:
            # ADN often uses the French or romaji name: reuse the catalogue entry under any known alias.
            names = {norm(x) for x in anilist_aliases(s["title"])}
            own = {k, norm(s.get("originalTitle"))} - {""}
            confirmed = names if names & own else set()  # the AniList hit must be this very show
            alias = next((a for a in [norm(s.get("originalTitle")), *sorted(confirmed)] if a in index), None)
            if alias:
                k = alias
            elif not confirmed:
                continue  # French-only names AniList cannot confirm would duplicate existing works
        if k in index:
            entry = versions.setdefault(k, {"t": index[k][0][1]["title"], "v": [], "p": {}})
            entry["p"].setdefault("ADN", set()).update(tags)
            entry.setdefault("u", {})["ADN"] = s.get("url")
        elif anime_file and s.get("carouselPortrait") and s.get("type") in ("EPS", "MOV"):
            yt = versions.get(k, {}).get("v", [])
            item = {"title": s["title"], "year": (s.get("nextVideoReleaseDate") or "")[:4] if s.get("simulcast") else "",
                    "summary": s.get("summary") or "", "image": s.get("image2x") or s["carouselPortrait"],
                    "genre": next((g for g in s.get("genres") or [] if g not in ("Japanese Animation", "Shonen", "Seinen", "Shojo", "Isekai")), "Animation"),
                    "kind": "film-anime" if s.get("type") == "MOV" else "serie-anime"}
            if yt:
                item["trailer"] = f"https://www.youtube.com/watch?v={yt[0]['id']}"
            caches[anime_file].append(item)
            index[k] = [(anime_file, item)]
            versions.setdefault(k, {"t": s["title"], "v": [], "p": {}})["p"].setdefault("ADN", set()).update(tags)
            versions[k].setdefault("u", {})["ADN"] = s.get("url")
            added += 1
    for f, items in caches.items():
        f.write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")))
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.json"):
        old.unlink()
    shards = {}
    for k, e in versions.items():
        if not e["v"] and not e["p"]:
            continue
        e["p"] = {p: sorted(v) for p, v in e["p"].items()}
        e["v"] = e["v"][:12]
        shards.setdefault(shard_of(k), {})[k] = e
    for s, entries in shards.items():
        (OUT / f"{s}.json").write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")))
    print(f"{found} trailers on platform channels, {matched} matched, {filled} catalogue trailers filled, {added} ADN shows added, {sum(map(len, shards.values()))} titles with versions")


if __name__ == "__main__":
    {"list": do_list, "match": do_match}[sys.argv[1] if len(sys.argv) > 1 else "match"]()
