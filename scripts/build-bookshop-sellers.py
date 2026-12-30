"""Adds seller data to the Bookshop catalog: python3 scripts/build-bookshop-sellers.py (safe to rerun).

Reads `sources` in the book detail files and writes `sellers` onto every browse/search row,
`similar` (same title, different seller) and `shelf` onto details, browse/seller/<id>/<page>.json,
and shelf/<id>/<n>.json: each seller's items grouped so that alike ones share a small file.
"""
import glob, json, math, os, re, shutil
from collections import Counter, defaultdict

ROOT = os.path.join(os.path.dirname(__file__), "../public/bookshop/catalogue-data")
load = lambda p: json.load(open(p, encoding="utf-8"))
def save(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f: json.dump(value, f, ensure_ascii=False, separators=(",", ":"))
norm = lambda s: re.sub(r"[^a-z0-9]+", " ", s.lower().replace("’", "").replace("'", "")).strip()

files = {p: load(p) for p in glob.glob(f"{ROOT}/books/*.json")}
books = {b["id"]: b for data in files.values() for b in data.values()}
sellers = {i: list(dict.fromkeys(s["seller"] for s in b["sources"])) for i, b in books.items()}
titles = defaultdict(list)
for b in books.values():
    if len(norm(b["title"])) > 3: titles[norm(b["title"])].append(b)
for path, data in files.items():
    for b in data.values():
        b.pop("similar", None)
        found = [o for o in titles[norm(b["title"])] if o["id"] != b["id"] and sellers[o["id"]][0] not in sellers[b["id"]]]
        found.sort(key=lambda o: (o["price"] is None, o["price"] or 0, o["id"]))
        if found:
            b["similar"] = [{"id": o["slug"] if o["legacy"] else o["id"], "seller": sellers[o["id"]][0], "title": o["title"], "author": o["author"], "price": o["price"]} for o in found[:8]]

rows = {}
for path in glob.glob(f"{ROOT}/search/*.json"):
    data = load(path)
    for r in data: r["sellers"] = sellers[r["id"]]; rows[r["id"]] = r
    save(path, data)
shutil.rmtree(f"{ROOT}/browse/seller", ignore_errors=True)
order = []
pages = sorted(glob.glob(f"{ROOT}/browse/all/*.json"), key=lambda p: int(os.path.basename(p)[:-5]))
for path in pages + glob.glob(f"{ROOT}/browse/department/*/*.json"):
    data = load(path)
    for r in data["items"]: r["sellers"] = sellers[r["id"]]
    if path in pages: order += data["items"]
    save(path, data)
shutil.rmtree(f"{ROOT}/shelf", ignore_errors=True)
for b in books.values(): b.pop("shelf", None)
counts = Counter(s for v in sellers.values() for s in v)
for seller, total in counts.items():
    # A shared listing holds its first seller's price only; the others' price must be asked for.
    items = [r if r["sellers"][0] == seller else {**r, "price": None, "priceStatus": "ask"} for r in order if seller in r["sellers"]]
    assert len(items) == total
    alike = sorted(items, key=lambda r: (r["departments"][0], (r["classIds"] or [""])[0], r["subject"], norm(r["title"]), r["id"]))
    for shelf in range(max(1, round(total / 24))):
        group = alike[shelf * 24:(shelf + 1) * 24 if shelf + 1 < max(1, round(total / 24)) else None]
        for r in group: books[r["id"]].setdefault("shelf", {})[seller] = shelf
        save(f"{ROOT}/shelf/{seller}/{shelf}.json", group)
    n = math.ceil(total / 24)
    for page in range(1, n + 1):
        save(f"{ROOT}/browse/seller/{seller}/{page}.json", {"items": items[(page - 1) * 24:page * 24], "total": total, "page": page, "totalPages": n})
for path, data in files.items(): save(path, data)
save(f"{ROOT}/sellers.json", dict(counts.most_common()))
print(len(books), dict(counts), sum("similar" in b for b in books.values()), "with similar offers")
