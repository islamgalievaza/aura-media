"""Сообщить Яндексу и Bing (IndexNow) ТОЛЬКО о новых и изменённых страницах auramedia.uz. Google берёт карту сайта из Search Console.
С 28.12.2026: раньше при каждой выкладке уходили все ~3800 адресов — поисковики такие сигналы перестают учитывать.
  python3 -I tools/indexnow.py plan — до выкладки: сравнить новую карту сайта с выложенной, список → .indexnow.json
  python3 -I tools/indexnow.py      — после выкладки: отправить список"""
import json, re, pathlib, urllib.request, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
PLAN = ROOT / ".indexnow.json"
LIVE = "https://raw.githubusercontent.com/islamgalievaza/aura-media/gh-pages/sitemap-0.xml"
def parse(x):
    out = {}
    for u in re.findall(r"<url>.*?</url>", x, re.S):
        d = re.search(r"<lastmod>([^<]{10})", u)
        out[re.search(r"<loc>([^<]+)</loc>", u).group(1)] = d.group(1) if d else ""
    return out
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "aura-media-bot"}), timeout=30).read().decode()
if sys.argv[1:] == ["plan"]:
    new, old = parse((ROOT / "dist/sitemap-0.xml").read_text()), parse(get(LIVE))
    urls = [u for u, d in new.items() if u not in old or (d and old[u] and d > old[u])]
    PLAN.write_text(json.dumps(urls)); print(f"IndexNow: новых и изменённых {len(urls)} из {len(new)}"); sys.exit()
urls = json.loads(PLAN.read_text()) if PLAN.exists() else []
if not urls: sys.exit("IndexNow: новых страниц нет, ничего не отправляю")
key = re.search(r"INDEXNOW_KEY = '([0-9a-f]+)'", (ROOT / "src/lib/analytics.js").read_text()).group(1)
body = json.dumps({"host": "auramedia.uz", "key": key, "keyLocation": f"https://auramedia.uz/{key}.txt", "urlList": urls[:10000]}).encode()
r = urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={"Content-Type": "application/json; charset=utf-8"}), timeout=30)
print("IndexNow:", r.status, len(urls), "адресов")
