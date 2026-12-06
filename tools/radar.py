#!/usr/bin/env python3
"""Радар рекламы Центральной Азии: свежие видео с YouTube-каналов брендов и агентств, просмотры и рост.

Запускается автовыкладкой каждые 2 часа (GitHub Actions) перед сборкой сайта и вручную: python3 -I tools/radar.py
Источники: social/auto/radar-sources.json (+ radar-sources-extra.json). Ключи не нужны: публичные RSS YouTube.
Результат: content/radar/latest.json → страница /radar/ и /radar.json. Рост просмотров считается
от прошлой выкладки (берётся с https://auramedia.uz/radar.json)."""
import concurrent.futures as cf, datetime, glob, json, pathlib, urllib.request, xml.etree.ElementTree as ET
ROOT = pathlib.Path(__file__).resolve().parents[1]
DAYS = 45
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
UA = {"User-Agent": "Mozilla/5.0 (AuraMedia radar)"}
get = lambda u, t=25: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=t).read()

src = []
for f in ("social/auto/radar-sources.json", "social/auto/radar-sources-extra.json"):
    p = ROOT / f
    if p.exists(): src += json.loads(p.read_text(encoding="utf-8"))
seen_ids = set(); src = [s for s in src if not (s["id"] in seen_ids or seen_ids.add(s["id"]))]
base = {}
for f in glob.glob(str(ROOT / "content/video/*.json")):
    v = json.load(open(f, encoding="utf-8")); base[v["yt"]] = pathlib.Path(f).stem
try: prev = {v["yt"]: v for v in json.loads(get("https://auramedia.uz/radar.json"))["videos"]}
except Exception: prev = {}
now = datetime.datetime.now(datetime.timezone.utc); since = now - datetime.timedelta(days=DAYS)

def feed(s):
    try: root = ET.fromstring(get(f"https://www.youtube.com/feeds/videos.xml?channel_id={s['id']}"))
    except Exception: return []
    out = []
    for e in root.findall("a:entry", NS):
        pub = datetime.datetime.fromisoformat(e.find("a:published", NS).text)
        if pub < since: continue
        vid = e.find("yt:videoId", NS).text
        st = e.find("m:group/m:community/m:statistics", NS); rt = e.find("m:group/m:community/m:starRating", NS)
        views = int(st.get("views", 0)) if st is not None else 0
        likes = int(rt.get("count", 0)) if rt is not None else 0
        p = prev.get(vid, {})
        out.append({"yt": vid, "title": e.find("a:title", NS).text, "channel": s["name"], "kind": s["kind"], "brand": s.get("brand"),
                    "country": s["country"], "published": pub.isoformat()[:16], "views": views, "likes": likes,
                    "delta": max(0, views - p.get("views", views)) if p else 0, "first_seen": p.get("first_seen") or now.isoformat()[:16],
                    "slug": base.get(vid)})
    return out

with cf.ThreadPoolExecutor(12) as ex: videos = [v for vs in ex.map(feed, src) for v in vs]
videos.sort(key=lambda v: v["published"], reverse=True)
data = {"updated": now.isoformat()[:16], "channels": len(src), "videos": videos}
(ROOT / "content/radar/latest.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
print(f"радар: каналов {len(src)}, видео за {DAYS} дней: {len(videos)}, новых с прошлого раза: {sum(1 for v in videos if v['yt'] not in prev)}")
