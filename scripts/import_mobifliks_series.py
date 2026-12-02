"""Offline importer for Mobifliks Luganda series.

Scans the public listing + series pages, guesses stream files for each season with two
naming conventions, validates each guess (HEAD 200, mp4/octet-stream, >10 MiB, `ftyp`
at bytes 4-8) and merges only validated seasons into luganda-series.json.
Cache: .import-cache/series-v1.json (bump version when acceptance rules change).
"""
import json, re, os, sys, urllib.parse, concurrent.futures as cf, threading
import requests
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "src/data/freshflix/luganda-series.json")
POSTERS = os.path.join(ROOT, "public/local-media/series")
CACHE = os.path.join(ROOT, ".import-cache/series-v1.json")
SITE = "https://www.mobifliks.com/"
STREAM = "https://mobifliks.info/downloadserie.php?file="
UA = {"User-Agent": "Mozilla/5.0"}
lock = threading.Lock()

def get(url, **kw):
    for _ in range(3):
        try: return requests.get(url, headers=UA, timeout=30, **kw)
        except requests.RequestException: pass
    return None

def valid(url):
    try:
        h = requests.head(url, headers=UA, timeout=25, allow_redirects=True)
        ct = h.headers.get("content-type", "").split(";")[0].strip()
        if h.status_code != 200 or ct not in ("video/mp4", "application/octet-stream"): return False
        if int(h.headers.get("content-length", 0)) <= 10 * 1024 * 1024: return False
        r = requests.get(url, headers={**UA, "Range": "bytes=0-15"}, timeout=25, stream=True)
        head = r.raw.read(16); r.close()
        return head[4:8] == b"ftyp"
    except Exception:
        return False

def slugify(s): return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def listing():
    out, page = {}, 1
    while True:
        r = get(f"{SITE}displayseriesluganda1.php?page={page}")
        if not r: break
        s = BeautifulSoup(r.text, "lxml"); new = 0
        for a in s.select("a.image-hover-zoom[href*=series_id]"):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(a["href"]).query)
            sid = q["series_id"][0]
            if sid in out: continue
            img = a.find("img"); src = ""
            if img: src = urllib.parse.parse_qs(urllib.parse.urlparse(img["src"]).query).get("src", [""])[0]
            out[sid] = {"id": sid, "name": q.get("series_name", [""])[0], "thumb": src}; new += 1
        if not new: break
        page += 1
    return list(out.values())

NAME = re.compile(r"^(.*?)\s*\((\d{4})?\s*-?\s*(VJ[^-)]*?)\s*-\s*Luganda\)\s*$", re.I)

def process(item):
    m = NAME.match(item["name"])
    if m:
        title, vj = m.group(1).strip(), "VJ " + re.sub(r"\s+", " ", m.group(3)).strip()[2:].strip()
    else:  # looser layouts: "Tehran (VJ Junior - Luganda Translated)", "Money Heist - Luganda Translated VJ Junior"
        v = re.search(r"\bVJ\s*-?\s*([A-Za-z][A-Za-z0-9]*(?: [A-Z][A-Za-z0-9]?)?)", item["name"], re.I)
        if not v: return {"skip": "name"}
        title = re.split(r"\s+\(|\s+-\s+", item["name"])[0].strip()
        vj = "VJ " + v.group(1).strip()
    r = get(f"{SITE}downloadseries1.php?series_id={item['id']}")
    if not r: return {"skip": "page"}
    counts = {}
    seen = set()  # the page numbers episodes cumulatively, so count distinct ones per season
    for sn, ep in re.findall(r"\(Season\s*(\d+),\s*Episode\s*(\d+)", r.text):
        if (sn, ep) in seen: continue
        seen.add((sn, ep)); counts[int(sn)] = counts.get(int(sn), 0) + 1
    if not counts: return {"skip": "no episodes"}
    folder = urllib.parse.quote(title); vjf = urllib.parse.quote("Vj " + vj[3:])
    cumulative = f"{STREAM}luganda/{folder}/{folder}%20{{n}}%20by%20{vjf}.mp4"
    seasons, offset = [], 0
    for sn in sorted(counts):
        n = counts[sn]
        per = f"{STREAM}luganda/{folder}/{folder}%20Season%20{sn}-%20Episode%20{{n}}%20by%20{vjf}.mp4"
        if valid(cumulative.replace("{n}", str(offset + 1))) and valid(cumulative.replace("{n}", str(offset + n))):
            seasons.append({"season": sn, "episodes": n})
        elif valid(per.replace("{n}", "1")) and valid(per.replace("{n}", str(n))):
            seasons.append({"season": sn, "episodes": n, "template": per})
        else:
            break  # later seasons depend on cumulative numbering; stop at the first unverified one
        offset += n
    if not seasons: return {"skip": "unverified"}
    return {"title": title, "vj": vj, "template": cumulative, "seasons": seasons,
            "slug": slugify(f"{title} {vj}"), "thumb": item["thumb"]}

def main():
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    items = listing(); print("listed", len(items), flush=True)
    todo = [i for i in items if i["id"] not in cache]
    def run(i):
        res = process(i)
        with lock:
            cache[i["id"]] = res
            if len(cache) % 25 == 0:
                json.dump(cache, open(CACHE + ".tmp", "w")); os.replace(CACHE + ".tmp", CACHE)
                print("done", len(cache), flush=True)
    with cf.ThreadPoolExecutor(16) as ex: list(ex.map(run, todo))
    json.dump(cache, open(CACHE + ".tmp", "w")); os.replace(CACHE + ".tmp", CACHE)

    data = json.load(open(DATA)); have = {s["slug"] for s in data}
    have_titles = {(s["title"].lower(), s["vj"].lower()) for s in data}
    added = 0; skipped = {}
    for sid, res in cache.items():
        if "skip" in res: skipped[res["skip"]] = skipped.get(res["skip"], 0) + 1; continue
        if res["slug"] in have or (res["title"].lower(), res["vj"].lower()) in have_titles: continue
        thumb = None
        if res["thumb"]:
            p = os.path.join(POSTERS, res["slug"] + ".jpg")
            if not os.path.exists(p):
                img = get(SITE + "admin/thumbs/" + urllib.parse.quote(res["thumb"].replace("../admin/thumbs/", "")))
                if img and img.status_code == 200 and img.content[:2] == b"\xff\xd8": open(p, "wb").write(img.content)
            if os.path.exists(p): thumb = f"/local-media/series/{res['slug']}.jpg"
        data.append({"title": res["title"], "vj": res["vj"], "template": res["template"],
                     "seasons": res["seasons"], "slug": res["slug"], "thumbnail": thumb})
        have.add(res["slug"]); added += 1
    data.sort(key=lambda s: s["title"].lower())
    json.dump(data, open(DATA + ".tmp", "w"), ensure_ascii=False, separators=(",", ":")); os.replace(DATA + ".tmp", DATA)
    json.dump({"listed": len(items), "added": added, "total": len(data), "skipped": skipped},
              open(os.path.join(ROOT, ".import-cache/series-report.json"), "w"), indent=1)
    print("added", added, "total", len(data), "skipped", skipped)

if __name__ == "__main__": main()
