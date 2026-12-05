"""Сообщить Яндексу и Bing (IndexNow) о страницах auramedia.uz после выкладки. Google берёт карту сайта из Search Console.
Запуск: python3 -I tools/indexnow.py — весь sitemap. Срабатывает, только если auramedia.uz уже открывается."""
import json, re, subprocess, pathlib, urllib.request, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
key = re.search(r"INDEXNOW_KEY = '([0-9a-f]+)'", (ROOT / "src/lib/analytics.js").read_text()).group(1)
ok = subprocess.run(["curl", "-sf", "-m", "20", f"https://auramedia.uz/{key}.txt"], capture_output=True).returncode == 0
if not ok:
    sys.exit("auramedia.uz пока не открывается — IndexNow пропущен")
urls = re.findall(r"<loc>([^<]+)</loc>", (ROOT / "dist/sitemap-0.xml").read_text())
body = json.dumps({"host": "auramedia.uz", "key": key, "keyLocation": f"https://auramedia.uz/{key}.txt", "urlList": urls[:10000]}).encode()
r = urllib.request.urlopen(urllib.request.Request("https://api.indexnow.org/indexnow", data=body, headers={"Content-Type": "application/json; charset=utf-8"}), timeout=30)
print("IndexNow:", r.status, len(urls), "адресов")
