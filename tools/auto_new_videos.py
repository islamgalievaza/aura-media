#!/usr/bin/env python3
"""Новые ролики на YouTube-каналах брендов и агентств, которые уже есть в базе (задача aura-video-harvest).

  python3 -I tools/auto_new_videos.py [--days 21]   — список свежих видео, которых нет в базе (JSON)

Каналы: все каналы роликов базы + social/auto/channels-extra.txt (ссылки на каналы брендов, по одной в строке).
Кэш адресов каналов — social/auto/channels.json. Что из списка реклама, а что нет, решает задача, а не скрипт."""
import datetime, glob, json, pathlib, re, sys, urllib.request, xml.etree.ElementTree as ET
ROOT = pathlib.Path(__file__).resolve().parents[1]
CACHE = ROOT / "social/auto/channels.json"; EXTRA = ROOT / "social/auto/channels-extra.txt"
days = int(sys.argv[sys.argv.index("--days") + 1]) if "--days" in sys.argv else 21
UA = {"User-Agent": "Mozilla/5.0", "Accept-Language": "ru"}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25).read().decode("utf-8", "ignore")
cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
base = [json.load(open(f, encoding="utf-8")) for f in glob.glob(str(ROOT / "content/video/*.json"))]
have = {v["yt"] for v in base}
pages = {}
for v in base:
    if v["channel"] in cache: continue
    try: pages[v["channel"]] = json.loads(get(f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={v['yt']}&format=json"))["author_url"]
    except Exception: pass
if EXTRA.exists():
    for line in EXTRA.read_text().split("\n"):
        line = line.strip()
        if line.startswith("http") and line not in cache: pages[line] = line
for name, page in pages.items():
    try:
        m = re.search(r'"(?:channelId|externalId)":"(UC[\w-]{22})"', get(page)) or re.search(r'channel/(UC[\w-]{22})', get(page))
        if m: cache[name] = m.group(1)
    except Exception: pass
CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1))
since = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)
ns = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "m": "http://search.yahoo.com/mrss/"}
out = []
for name, cid in cache.items():
    try: root = ET.fromstring(get(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}"))
    except Exception: continue
    for e in root.findall("a:entry", ns):
        vid = e.find("yt:videoId", ns).text; pub = datetime.datetime.fromisoformat(e.find("a:published", ns).text)
        if vid in have or pub < since: continue
        desc = e.find("m:group/m:description", ns)
        out.append({"yt": vid, "url": f"https://www.youtube.com/watch?v={vid}", "title": e.find("a:title", ns).text, "channel": name,
                    "published": pub.date().isoformat(), "description": (desc.text or "")[:1200] if desc is not None else ""})
print(json.dumps(sorted(out, key=lambda x: x["published"], reverse=True), ensure_ascii=False, indent=1))
print(f"каналов: {len(cache)}, новых видео: {len(out)}", file=sys.stderr)
